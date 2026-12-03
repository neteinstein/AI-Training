import { locales, type Locale } from "@/config/site";
import {
  blankToNull,
  moved,
  nextSortOrder,
  PG,
  type Bilingual,
  type Direction,
} from "@/lib/dal/mutations";
import { bySortOrder } from "@/lib/dal/order";
import type { Client } from "@/lib/dal/types";
import { parseEmbed, parseExternalLink } from "@/lib/embeds/parse";
import {
  checkUpload,
  cleanFileName,
  MAX_UPLOAD_BYTES,
  storageKey,
  uploadMimeType,
  type UploadProblem,
} from "@/lib/files/rules";
import { isUuid } from "@/lib/ids";

/**
 * Course content: modules, materials and uploaded files.
 *
 * Every function runs with the caller's own client, so Row Level Security decides whether
 * the change happens: for anyone but a trainer nothing is written and no file is touched.
 */

export const MATERIALS_BUCKET = "course-materials";

// ---------------------------------------------------------------------------------------------
// Stored files that are no longer needed
// ---------------------------------------------------------------------------------------------

/**
 * Removes stored files whose material is gone. A database trigger queues every orphaned
 * object in `storage_deletions` (also when a whole module or course is deleted); this sends
 * the queue to the Storage API and clears it. Safe to call often, and after any deletion.
 */
export async function drainStorageDeletions(client: Client): Promise<number> {
  const { data: queued, error } = await client
    .from("storage_deletions")
    .select("id, object_path")
    .eq("bucket_id", MATERIALS_BUCKET)
    .limit(500);
  if (error || !queued || queued.length === 0) return 0;

  const { error: removeError } = await client.storage
    .from(MATERIALS_BUCKET)
    .remove(queued.map((row) => row.object_path));
  if (removeError) return 0; // Keep the queue; the next call tries again.

  await client
    .from("storage_deletions")
    .delete()
    .in(
      "id",
      queued.map((row) => row.id),
    );
  return queued.length;
}

const ABANDONED_AFTER_MS = 24 * 60 * 60 * 1000;

/**
 * Removes uploads that never became a material: a trainer chose a file and then closed the
 * form. Only files older than a day are touched, so an upload still waiting for its form to
 * be saved is safe.
 */
export async function removeAbandonedUploads(
  client: Client,
  courseId: string,
  olderThanMs: number = ABANDONED_AFTER_MS,
): Promise<number> {
  if (!isUuid(courseId)) return 0;
  const bucket = client.storage.from(MATERIALS_BUCKET);

  const { data: objects, error } = await bucket.list(courseId, { limit: 1000 });
  if (error || !objects || objects.length === 0) return 0;

  const { data: modules } = await client.from("modules").select("id").eq("course_id", courseId);
  const moduleIds = (modules ?? []).map((row) => row.id);
  const used = new Set<string>();
  if (moduleIds.length > 0) {
    const { data: materials, error: materialsError } = await client
      .from("materials")
      .select("storage_path, storage_path_en")
      .in("module_id", moduleIds);
    if (materialsError) return 0; // Never delete on a guess.
    for (const row of materials ?? []) {
      if (row.storage_path) used.add(row.storage_path);
      if (row.storage_path_en) used.add(row.storage_path_en);
    }
  }

  const cutoff = Date.now() - olderThanMs;
  const abandoned: string[] = [];
  for (const object of objects) {
    if (object.id === null || !object.created_at) continue; // a folder, not a file
    const path = `${courseId}/${object.name}`;
    if (new Date(object.created_at).getTime() < cutoff && !used.has(path)) abandoned.push(path);
  }
  if (abandoned.length === 0) return 0;

  const { error: removeError } = await bucket.remove(abandoned);
  return removeError ? 0 : abandoned.length;
}

// ---------------------------------------------------------------------------------------------
// Modules
// ---------------------------------------------------------------------------------------------

export type ContentSaveResult =
  { ok: true; id: string } | { ok: false; reason: "invalid" | "not_found" | "failed" };

export type ContentDeleteResult = "deleted" | "not_found" | "failed";

export type ModuleInput = { title: Bilingual; description: Bilingual };

/** Modules and materials need a title in at least one language. */
function titleColumns(title: Bilingual) {
  const title_pt = blankToNull(title.pt);
  const title_en = blankToNull(title.en);
  return title_pt || title_en ? { title_pt, title_en } : null;
}

function describeColumns(description: Bilingual) {
  return {
    description_pt: blankToNull(description.pt),
    description_en: blankToNull(description.en),
  };
}

function contentFailure(error: { code?: string }): {
  ok: false;
  reason: "invalid" | "not_found" | "failed";
} {
  if (error.code === PG.foreignKey) return { ok: false, reason: "not_found" };
  if (error.code === PG.check || error.code === PG.notNull) return { ok: false, reason: "invalid" };
  return { ok: false, reason: "failed" };
}

export async function createModule(
  client: Client,
  courseId: string,
  input: ModuleInput,
): Promise<ContentSaveResult> {
  const title = titleColumns(input.title);
  if (!title) return { ok: false, reason: "invalid" };
  if (!isUuid(courseId)) return { ok: false, reason: "not_found" };

  const { data: last } = await client
    .from("modules")
    .select("sort_order")
    .eq("course_id", courseId)
    .order("sort_order", { ascending: false })
    .limit(1)
    .maybeSingle();

  const { data, error } = await client
    .from("modules")
    .insert({
      course_id: courseId,
      ...title,
      ...describeColumns(input.description),
      sort_order: nextSortOrder(last),
    })
    .select("id")
    .single();
  if (error || !data) return contentFailure(error ?? {});
  return { ok: true, id: data.id };
}

export async function updateModule(
  client: Client,
  id: string,
  input: ModuleInput,
): Promise<ContentSaveResult> {
  const title = titleColumns(input.title);
  if (!title) return { ok: false, reason: "invalid" };
  if (!isUuid(id)) return { ok: false, reason: "not_found" };

  const { data, error } = await client
    .from("modules")
    .update({ ...title, ...describeColumns(input.description) })
    .eq("id", id)
    .select("id")
    .maybeSingle();
  if (error) return contentFailure(error);
  return data ? { ok: true, id: data.id } : { ok: false, reason: "not_found" };
}

/** Deletes a module with its materials and their stored files. */
export async function deleteModule(client: Client, id: string): Promise<ContentDeleteResult> {
  if (!isUuid(id)) return "not_found";
  const { data, error } = await client.from("modules").delete().eq("id", id).select("id");
  if (error) return "failed";
  if (data.length === 0) return "not_found";
  await drainStorageDeletions(client);
  return "deleted";
}

export async function moveModule(
  client: Client,
  id: string,
  direction: Direction,
): Promise<boolean> {
  if (!isUuid(id)) return false;
  const { data: module } = await client
    .from("modules")
    .select("course_id")
    .eq("id", id)
    .maybeSingle();
  if (!module) return false;

  const { data: siblings } = await client
    .from("modules")
    .select("id, sort_order, created_at")
    .eq("course_id", module.course_id);
  const order = moved(
    [...(siblings ?? [])].sort(bySortOrder).map((row) => row.id),
    id,
    direction,
  );
  if (!order) return false;

  const { error } = await client.rpc("reorder_modules", {
    target_course_id: module.course_id,
    ordered_ids: order,
  });
  return !error;
}

// ---------------------------------------------------------------------------------------------
// Materials: videos, Google documents, links and text pages
// ---------------------------------------------------------------------------------------------

export type MaterialDetails = {
  title: Bilingual;
  description: Bilingual;
  /** Learners only see published materials. */
  isPublished: boolean;
  /** Only trainers see it: learners never do, published or not. Left out, it stays as it is. */
  trainerOnly?: boolean;
  /**
   * The one edition that shows the material; null when every edition of the course does.
   * Left out, a new material is for every edition and an existing one stays as it is.
   */
  editionId?: string | null;
};

export type MaterialInput =
  /** The address in each language; at least one is needed. */
  | (MaterialDetails & { kind: "video" | "embed" | "link"; url: Bilingual })
  | (MaterialDetails & { kind: "page"; body: Bilingual })
  /** Its questions are saved apart, by `saveQuiz`. */
  | (MaterialDetails & { kind: "quiz" });

/**
 * "url": the address is not one the platform can show for this kind of material; `languages`
 * says which of the two it was.
 */
export type MaterialSaveResult =
  | { ok: true; id: string }
  | { ok: false; reason: "url"; languages: Locale[] }
  | { ok: false; reason: "invalid" | "not_found" | "failed" };

function detailColumns(details: MaterialDetails) {
  const title = titleColumns(details.title);
  if (!title) return null;
  return {
    ...title,
    ...describeColumns(details.description),
    is_published: details.isPublished,
    trainer_only: details.trainerOnly,
    edition_id: details.editionId,
  };
}

/**
 * The address to store. Videos and Google documents must be recognised by the embed parser,
 * which is also what builds the frame when the material is shown; the stored value is the
 * normalised form of what the trainer pasted, so details such as a start time are kept.
 */
function storedUrl(kind: "video" | "embed" | "link", input: string): string | null {
  if (kind === "link") return parseExternalLink(input);
  if (!parseEmbed(kind, input)) return null;
  return new URL(input.trim()).toString();
}

/** Markdown keeps its inner spacing; only trailing space goes. Empty text becomes null. */
function bodyText(value: string): string | null {
  const text = value.replace(/\r\n?/g, "\n").trimEnd();
  return text.trim() === "" ? null : text;
}

type PayloadProblem = Extract<MaterialSaveResult, { ok: false }>;

function payloadColumns(input: MaterialInput) {
  if (input.kind === "quiz") return {};
  if (input.kind === "page") {
    const body_pt = bodyText(input.body.pt);
    const body_en = bodyText(input.body.en);
    return body_pt || body_en
      ? { body_pt, body_en }
      : ({ ok: false, reason: "invalid" } as PayloadProblem);
  }
  const kind = input.kind;
  const written = locales.filter((lang) => blankToNull(input.url[lang]) !== null);
  if (written.length === 0) return { ok: false, reason: "invalid" } as PayloadProblem;
  const stored = (lang: Locale) =>
    written.includes(lang) ? storedUrl(kind, input.url[lang]) : null;
  const [url, url_en] = [stored("pt"), stored("en")];
  const unusable = written.filter((lang) => (lang === "pt" ? url : url_en) === null);
  if (unusable.length > 0)
    return { ok: false, reason: "url", languages: unusable } as PayloadProblem;
  return { url, url_en };
}

async function lastMaterialIn(client: Client, moduleId: string) {
  const { data } = await client
    .from("materials")
    .select("sort_order")
    .eq("module_id", moduleId)
    .order("sort_order", { ascending: false })
    .limit(1)
    .maybeSingle();
  return data;
}

/** Adds a video, Google document, link, text page or quiz at the end of a module. */
export async function createMaterial(
  client: Client,
  moduleId: string,
  input: MaterialInput,
): Promise<MaterialSaveResult> {
  const details = detailColumns(input);
  if (!details) return { ok: false, reason: "invalid" };
  const payload = payloadColumns(input);
  if ("ok" in payload) return payload;
  if (!isUuid(moduleId)) return { ok: false, reason: "not_found" };

  const { data, error } = await client
    .from("materials")
    .insert({
      module_id: moduleId,
      kind: input.kind,
      ...details,
      ...payload,
      sort_order: nextSortOrder(await lastMaterialIn(client, moduleId)),
    })
    .select("id")
    .single();
  if (error || !data) return contentFailure(error ?? {});
  return { ok: true, id: data.id };
}

/** Saves a material. Its kind cannot change: delete it and add another instead. */
export async function updateMaterial(
  client: Client,
  id: string,
  input: MaterialInput,
): Promise<MaterialSaveResult> {
  const details = detailColumns(input);
  if (!details) return { ok: false, reason: "invalid" };
  const payload = payloadColumns(input);
  if ("ok" in payload) return payload;
  if (!isUuid(id)) return { ok: false, reason: "not_found" };

  const { data, error } = await client
    .from("materials")
    .update({ ...details, ...payload })
    .eq("id", id)
    .eq("kind", input.kind)
    .select("id")
    .maybeSingle();
  if (error) return contentFailure(error);
  return data ? { ok: true, id: data.id } : { ok: false, reason: "not_found" };
}

/** Saves the title, description, language tag and visibility of an uploaded file. */
export async function updateFileDetails(
  client: Client,
  id: string,
  details: MaterialDetails,
): Promise<MaterialSaveResult> {
  const columns = detailColumns(details);
  if (!columns) return { ok: false, reason: "invalid" };
  if (!isUuid(id)) return { ok: false, reason: "not_found" };

  const { data, error } = await client
    .from("materials")
    .update(columns)
    .eq("id", id)
    .eq("kind", "file")
    .select("id")
    .maybeSingle();
  if (error) return contentFailure(error);
  return data ? { ok: true, id: data.id } : { ok: false, reason: "not_found" };
}

export async function setMaterialPublished(
  client: Client,
  id: string,
  isPublished: boolean,
): Promise<boolean> {
  if (!isUuid(id)) return false;
  const { data, error } = await client
    .from("materials")
    .update({ is_published: isPublished })
    .eq("id", id)
    .select("id")
    .maybeSingle();
  return !error && Boolean(data);
}

/** Makes every hidden material of a module visible. Returns how many changed. */
export async function publishModuleMaterials(client: Client, moduleId: string): Promise<number> {
  if (!isUuid(moduleId)) return 0;
  const { data, error } = await client
    .from("materials")
    .update({ is_published: true })
    .eq("module_id", moduleId)
    .eq("is_published", false)
    .select("id");
  return error ? 0 : data.length;
}

/** Deletes a material and, for an upload, its stored file. */
export async function deleteMaterial(client: Client, id: string): Promise<ContentDeleteResult> {
  if (!isUuid(id)) return "not_found";
  const { data, error } = await client.from("materials").delete().eq("id", id).select("id");
  if (error) return "failed";
  if (data.length === 0) return "not_found";
  await drainStorageDeletions(client);
  return "deleted";
}

export async function moveMaterial(
  client: Client,
  id: string,
  direction: Direction,
): Promise<boolean> {
  if (!isUuid(id)) return false;
  const { data: material } = await client
    .from("materials")
    .select("module_id")
    .eq("id", id)
    .maybeSingle();
  if (!material) return false;

  const { data: siblings } = await client
    .from("materials")
    .select("id, sort_order, created_at")
    .eq("module_id", material.module_id);
  const order = moved(
    [...(siblings ?? [])].sort(bySortOrder).map((row) => row.id),
    id,
    direction,
  );
  if (!order) return false;

  const { error } = await client.rpc("reorder_materials", {
    target_module_id: material.module_id,
    ordered_ids: order,
  });
  return !error;
}

/**
 * Moves a material to the end of another module of the same course. (Uploaded files are
 * stored per course, so a material never moves between courses.)
 */
export async function moveMaterialToModule(
  client: Client,
  id: string,
  moduleId: string,
): Promise<boolean> {
  if (!isUuid(id) || !isUuid(moduleId)) return false;
  const [{ data: material }, { data: target }] = await Promise.all([
    client.from("materials").select("module_id, modules(course_id)").eq("id", id).maybeSingle(),
    client.from("modules").select("id, course_id").eq("id", moduleId).maybeSingle(),
  ]);
  if (!material || !target) return false;
  if (material.module_id === target.id) return true;
  if (material.modules.course_id !== target.course_id) return false;

  const { data, error } = await client
    .from("materials")
    .update({
      module_id: target.id,
      sort_order: nextSortOrder(await lastMaterialIn(client, target.id)),
    })
    .eq("id", id)
    .select("id")
    .maybeSingle();
  return !error && Boolean(data);
}

// ---------------------------------------------------------------------------------------------
// Uploaded files
// ---------------------------------------------------------------------------------------------

export type PreparedUpload =
  | {
      ok: true;
      storagePath: string;
      contentType: string;
      /** Lets the browser upload this one file, and nothing else, for the next two hours. */
      uploadToken: string;
    }
  | { ok: false; reason: "not_found" | UploadProblem };

/**
 * Checks a file before it is uploaded, says where to put it and hands out a token for exactly
 * that location. The upload itself goes straight from the browser to Storage, which applies
 * the type and size rules again. Storage only signs the location for someone who may write
 * there, so anyone but a trainer gets "not_found".
 */
export async function prepareUpload(
  client: Client,
  input: { moduleId: string; fileName: string; sizeBytes: number },
): Promise<PreparedUpload> {
  const problem = checkUpload({ name: input.fileName, size: input.sizeBytes });
  if (problem) return { ok: false, reason: problem };
  if (!isUuid(input.moduleId)) return { ok: false, reason: "not_found" };

  const { data: module } = await client
    .from("modules")
    .select("course_id")
    .eq("id", input.moduleId)
    .maybeSingle();
  if (!module) return { ok: false, reason: "not_found" };

  const storagePath = storageKey(module.course_id, input.fileName, crypto.randomUUID());
  const { data: signed, error } = await client.storage
    .from(MATERIALS_BUCKET)
    .createSignedUploadUrl(storagePath);
  if (error || !signed?.token) return { ok: false, reason: "not_found" };

  return {
    ok: true,
    storagePath,
    contentType: uploadMimeType(input.fileName)!,
    uploadToken: signed.token,
  };
}

/** An uploaded file, as the form hands it over. */
export type UploadedFile = {
  /** Object key returned when the upload was prepared: `{courseId}/{uuid}.{ext}`. */
  storagePath: string;
  /** The name the file had on the trainer's computer. */
  originalName: string;
};

export type FileMaterialInput = MaterialDetails & {
  moduleId: string;
  /** The file of each language; at least one is needed. */
  files: Partial<Record<Locale, UploadedFile>>;
};

export type FileMaterialResult =
  | { ok: true; id: string }
  | {
      ok: false;
      reason: "not_found" | "invalid" | "path" | "missing" | "type" | "size" | "failed";
      /** The language whose file was the problem, when more than one file was given. */
      language?: Locale;
    };

type CheckedUpload =
  | { ok: true; fileName: string; mimeType: string; sizeBytes: number }
  | { ok: false; reason: "path" | "missing" | "type" | "size" };

const STORAGE_PATH = /^[0-9a-f-]{36}\/[0-9a-f-]{36}\.[a-z0-9]{1,8}$/;

/**
 * Confirms that an upload exists, sits under the right course and passes the type and size
 * rules. Size is read from Storage and the type from the file's name, never taken from what
 * the browser claims. An upload that fails the rules is removed.
 */
async function checkStoredUpload(
  client: Client,
  courseId: string,
  storagePath: string,
  originalName: string,
): Promise<CheckedUpload> {
  if (!STORAGE_PATH.test(storagePath) || !storagePath.startsWith(`${courseId}/`)) {
    return { ok: false, reason: "path" };
  }
  const bucket = client.storage.from(MATERIALS_BUCKET);
  const { data: object, error } = await bucket.info(storagePath);
  if (error || !object) return { ok: false, reason: "missing" };

  const reject = async (reason: "type" | "size"): Promise<CheckedUpload> => {
    await bucket.remove([storagePath]);
    return { ok: false, reason };
  };

  const fileName = cleanFileName(originalName);
  const mimeType = uploadMimeType(fileName);
  if (!mimeType) return reject("type");
  const sizeBytes = object.size ?? 0;
  if (sizeBytes <= 0 || sizeBytes > MAX_UPLOAD_BYTES) return reject("size");

  return { ok: true, fileName, mimeType, sizeBytes };
}

/** A stored file's columns for one language, or the empty ones to take it away. */
function fileColumns(
  lang: Locale,
  file: { storagePath: string; fileName: string; mimeType: string; sizeBytes: number } | null,
) {
  const [storage_path, file_name, mime_type, size_bytes] = file
    ? [file.storagePath, file.fileName, file.mimeType, file.sizeBytes]
    : [null, null, null, null];
  return lang === "pt"
    ? { storage_path, file_name, mime_type, size_bytes }
    : {
        storage_path_en: storage_path,
        file_name_en: file_name,
        mime_type_en: mime_type,
        size_bytes_en: size_bytes,
      };
}

/** The material that stores an object, in either language. */
async function materialUsing(client: Client, storagePath: string) {
  for (const column of ["storage_path", "storage_path_en"] as const) {
    const { data } = await client
      .from("materials")
      .select("id, module_id")
      .eq(column, storagePath)
      .maybeSingle();
    if (data) return data;
  }
  return null;
}

/**
 * Records uploaded files as a material, once the uploads have been checked (see above): one
 * file per language, Portuguese being the default.
 *
 * Calling it twice for the same uploads (a double submit, a retry after a lost response)
 * returns the material created the first time, and never removes a file a material already
 * uses.
 */
export async function createFileMaterial(
  client: Client,
  input: FileMaterialInput,
): Promise<FileMaterialResult> {
  const details = detailColumns(input);
  if (!details) return { ok: false, reason: "invalid" };
  if (!isUuid(input.moduleId)) return { ok: false, reason: "not_found" };
  const given = locales.flatMap((lang) => {
    const file = input.files[lang];
    return file ? [{ lang, file }] : [];
  });
  if (given.length === 0) return { ok: false, reason: "invalid" };

  const { data: module } = await client
    .from("modules")
    .select("id, course_id")
    .eq("id", input.moduleId)
    .maybeSingle();
  if (!module) return { ok: false, reason: "not_found" };

  const alreadyAttached = async (): Promise<FileMaterialResult | null> => {
    const attached = await Promise.all(
      given.map(({ file }) => materialUsing(client, file.storagePath)),
    );
    if (attached.every((row) => row === null)) return null;
    const first = attached[0];
    // Every upload belongs to the material made from them before, and to no other.
    return first && first.module_id === module.id && attached.every((row) => row?.id === first.id)
      ? { ok: true, id: first.id }
      : { ok: false, reason: "path" };
  };
  const attached = await alreadyAttached();
  if (attached) return attached;

  const columns: Record<string, unknown> = {};
  for (const { lang, file } of given) {
    const upload = await checkStoredUpload(
      client,
      module.course_id,
      file.storagePath,
      file.originalName,
    );
    if (!upload.ok) {
      return { ok: false, reason: upload.reason, ...(given.length > 1 ? { language: lang } : {}) };
    }
    Object.assign(columns, fileColumns(lang, { ...upload, storagePath: file.storagePath }));
  }

  const { data: created, error } = await client
    .from("materials")
    .insert({
      module_id: module.id,
      kind: "file",
      ...details,
      ...columns,
      sort_order: nextSortOrder(await lastMaterialIn(client, module.id)),
    })
    .select("id")
    .single();
  if (error || !created) {
    // Lost a race with an identical request: the other one created the material.
    const winner = await alreadyAttached();
    if (winner) return winner;
    await client.storage.from(MATERIALS_BUCKET).remove(given.map(({ file }) => file.storagePath));
    return { ok: false, reason: "failed" };
  }

  return { ok: true, id: created.id };
}

/**
 * Sets the file of one language of an existing material (Portuguese unless said otherwise):
 * a new upload replaces the old one, or adds the language when the material had none. Its
 * title, position and visibility stay. The old file is removed from Storage.
 */
export async function replaceMaterialFile(
  client: Client,
  id: string,
  input: UploadedFile & { language?: Locale },
): Promise<FileMaterialResult> {
  if (!isUuid(id)) return { ok: false, reason: "not_found" };
  const lang = input.language ?? "pt";
  const { data: material } = await client
    .from("materials")
    .select("id, kind, storage_path, storage_path_en, modules(course_id)")
    .eq("id", id)
    .maybeSingle();
  if (!material || material.kind !== "file") return { ok: false, reason: "not_found" };
  const current = lang === "pt" ? material.storage_path : material.storage_path_en;
  if (current === input.storagePath) return { ok: true, id: material.id };

  // A file that belongs to another material, or another language, cannot be taken over (or
  // removed).
  if (await materialUsing(client, input.storagePath)) {
    return { ok: false, reason: "path" };
  }

  const upload = await checkStoredUpload(
    client,
    material.modules.course_id,
    input.storagePath,
    input.originalName,
  );
  if (!upload.ok) return { ok: false, reason: upload.reason };

  const { data, error } = await client
    .from("materials")
    .update(fileColumns(lang, { ...upload, storagePath: input.storagePath }))
    .eq("id", id)
    .select("id")
    .maybeSingle();
  if (error || !data) {
    await client.storage.from(MATERIALS_BUCKET).remove([input.storagePath]);
    return { ok: false, reason: "failed" };
  }

  // The trigger queued the previous file for removal.
  await drainStorageDeletions(client);
  return { ok: true, id: data.id };
}

/**
 * Takes one language's file off a material and removes it from Storage. The material keeps
 * the other language's file: "last" when there is none, since a file material needs one.
 */
export async function removeMaterialFile(
  client: Client,
  id: string,
  lang: Locale,
): Promise<"removed" | "last" | "not_found" | "failed"> {
  if (!isUuid(id)) return "not_found";
  const { data: material } = await client
    .from("materials")
    .select("id, kind, storage_path, storage_path_en")
    .eq("id", id)
    .maybeSingle();
  if (!material || material.kind !== "file") return "not_found";
  const [mine, other] =
    lang === "pt"
      ? [material.storage_path, material.storage_path_en]
      : [material.storage_path_en, material.storage_path];
  if (!mine) return "removed";
  if (!other) return "last";

  const { error } = await client.from("materials").update(fileColumns(lang, null)).eq("id", id);
  if (error) return "failed";
  await drainStorageDeletions(client);
  return "removed";
}
