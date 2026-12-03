import { defaultLocale, type Locale } from "@/config/site";
import { parseEmbed, parseExternalLink } from "@/lib/embeds/parse";
import { isUuid } from "@/lib/ids";
import { localized, pickLocalized } from "@/lib/i18n/localized";
import { pickResource, resourceLanguages } from "@/lib/i18n/resource";
import {
  EDITION_SUMMARY,
  toAreaSummary,
  toCourseCard,
  toEditionSummary,
  toLevelSummaries,
} from "./catalog-queries";
import { coursesConsultedBy, coursesRunBy, runsCourse, type CourseViewer } from "./course-access";
import { byEditionOrder, bySortOrder } from "./order";
import type {
  Client,
  CourseCard,
  CourseContent,
  EditionSummary,
  MaterialItem,
  MaterialPage,
  ModuleWithMaterials,
  MyCourse,
  Tables,
  UserRole,
} from "./types";

type CourseRow = Tables["courses"]["Row"];
type MaterialRow = Tables["materials"]["Row"];

async function toCourseCards(client: Client, rows: CourseRow[], locale: Locale) {
  if (rows.length === 0) return [];
  const [areas, levels] = await Promise.all([
    client.from("areas").select("*"),
    client.from("levels").select("*"),
  ]);
  if (areas.error) throw new Error(`areas: ${areas.error.message}`);
  if (levels.error) throw new Error(`levels: ${levels.error.message}`);

  const areaById = new Map(areas.data.map((row) => [row.id, toAreaSummary(row, locale)]));
  const levelById = new Map(
    toLevelSummaries(levels.data, locale).map((level) => [level.id, level]),
  );

  const cards: CourseCard[] = [];
  for (const row of rows) {
    const area = areaById.get(row.area_id);
    const level = levelById.get(row.level_id);
    if (area && level) cards.push(toCourseCard(row, area, level, locale));
  }
  return cards;
}

export function toMaterialItem(row: MaterialRow, locale: Locale, isDone = false): MaterialItem {
  const title = localized(row, "title", locale);
  const resource = pickResource(row, locale);
  const languages = resourceLanguages(row);
  return {
    id: row.id,
    kind: row.kind,
    title: title.value,
    titleLang: title.lang,
    description: pickLocalized(row, "description", locale),
    contentLanguage: resource && languages.length === 1 ? resource.lang : null,
    isPublished: row.is_published,
    trainerOnly: row.trainer_only,
    url: row.kind === "link" && resource?.url ? parseExternalLink(resource.url) : null,
    embed:
      (row.kind === "video" || row.kind === "embed") && resource?.url
        ? parseEmbed(row.kind, resource.url)
        : null,
    file:
      row.kind === "file" && resource?.fileName
        ? {
            name: resource.fileName,
            mimeType: resource.mimeType ?? "application/octet-stream",
            sizeBytes: resource.sizeBytes ?? 0,
          }
        : null,
    editionId: row.edition_id,
    isDone,
  };
}

/** How long a learner keeps access, and their data. Days as "2027-01-31"; null: no end. */
export type LearnerAccess = {
  /** The last day they may open their courses: two months after their last training day. */
  endsOn: string | null;
  isOpen: boolean;
  /** The last day their account is kept: a year after their last training day. */
  keptUntil: string | null;
};

/**
 * The database's own answer (`learner_access`) for the caller, or for anyone when the caller is
 * a trainer. Null when the caller may not ask.
 */
export async function fetchLearnerAccess(
  client: Client,
  userId: string,
): Promise<LearnerAccess | null> {
  if (!isUuid(userId)) return null;
  const { data, error } = await client.rpc("learner_access", { target_user: userId });
  if (error) throw new Error(`access: ${error.message}`);
  const row = data?.[0];
  if (!row) return null;
  // Generated types call the days strings; the database answers null when there is no end.
  return { endsOn: row.ends_on || null, isOpen: row.is_open, keptUntil: row.kept_until || null };
}

/**
 * The courses a user is enrolled in and may open. Drafts are left out by Row Level Security:
 * a learner cannot read a draft course even when enrolled in it.
 */
export async function fetchMyCourses(
  client: Client,
  userId: string,
  locale: Locale,
): Promise<MyCourse[]> {
  const [enrolled, counted] = await Promise.all([
    client
      .from("enrollments")
      .select("created_at, courses!inner(*)")
      .eq("user_id", userId)
      .in("courses.status", ["published", "unlisted"]),
    // The caller's own progress: the view only ever answers about whoever asks.
    client.from("my_course_progress").select("course_id, total_materials, done_materials"),
  ]);
  if (enrolled.error) throw new Error(`enrollments: ${enrolled.error.message}`);
  if (counted.error) throw new Error(`progress: ${counted.error.message}`);

  const progress = new Map(
    counted.data.map((row) => [
      row.course_id,
      { done: row.done_materials ?? 0, total: row.total_materials ?? 0 },
    ]),
  );
  const rows = enrolled.data
    .map((row) => row.courses)
    .sort((a, b) => a.sort_order - b.sort_order || a.slug.localeCompare(b.slug));
  const cards = await toCourseCards(client, rows, locale);
  return cards.map((card) => ({ ...card, progress: progress.get(card.id) ?? null }));
}

/** Who is asking for the learner area: the signed-in user, as `getCurrentUser` gives them. */
export type Viewer = CourseViewer & { role: UserRole };

/**
 * Whether the viewer looks at courses rather than takes them: a trainer in trainee mode, or a
 * consultant. They see every material of the courses they may open, have no progress, and
 * only try quizzes.
 */
export const isPreviewer = (viewer: { role: UserRole }) => viewer.role !== "learner";

/**
 * The courses a trainer or consultant may look at: every course for a global trainer, the ones
 * given to them for an assigned trainer or a consultant; none for a learner. Null: all of them.
 */
function coursesPreviewedBy(client: Client, viewer: Viewer): Promise<Set<string> | null> {
  if (viewer.role === "consultant") return coursesConsultedBy(client, viewer.id);
  if (viewer.role === "trainer") return coursesRunBy(client, viewer);
  return Promise.resolve(new Set());
}

/**
 * The courses a trainer runs, or a consultant was given, for them to look at the learner area
 * as a learner would: every course for a global trainer, the ones given to them for anyone
 * else. Drafts come too, since they may open them; neither has progress.
 */
export async function fetchCoursesToPreview(
  client: Client,
  viewer: Viewer,
  locale: Locale,
): Promise<MyCourse[]> {
  const [{ data, error }, open] = await Promise.all([
    client.from("courses").select("*"),
    coursesPreviewedBy(client, viewer),
  ]);
  if (error) throw new Error(`courses: ${error.message}`);
  const rows = data
    .filter((row) => runsCourse(open, row.id))
    .sort((a, b) => a.sort_order - b.sort_order || a.slug.localeCompare(b.slug));
  const cards = await toCourseCards(client, rows, locale);
  return cards.map((card) => ({ ...card, progress: null }));
}

/**
 * Notes that the caller has opened a material. The database decides whether it counts: only
 * for a learner, and only for a material their edition shows. True when it was noted.
 */
export async function recordMaterialOpen(client: Client, materialId: string): Promise<boolean> {
  if (!isUuid(materialId)) return false;
  const { data, error } = await client.rpc("record_material_open", {
    target_material_id: materialId,
  });
  return !error && data === true;
}

/** What a trainer or consultant may ask to look at, in place of the whole course. */
export type Preview = {
  /** Show the course as the learners of this edition see it, plus what is still hidden. */
  editionId?: string | null;
};

/**
 * A course with its modules and materials, as the given user may see it, or null when they
 * may not open it.
 *
 * A learner gets what their edition shows: Row Level Security decides, this function only
 * asks. A trainer gets every material of a course they run, hidden ones included, or with
 * `preview.editionId` what falls to that edition: the course's materials it does not hide, and
 * its own.
 */
export async function fetchCourseContent(
  client: Client,
  viewer: Viewer,
  slug: string,
  locale: Locale,
  preview: Preview = {},
): Promise<CourseContent | null> {
  const { data: courseRow, error } = await client
    .from("courses")
    .select("*")
    .eq("slug", slug)
    .maybeSingle();
  if (error) throw new Error(`course: ${error.message}`);
  if (!courseRow) return null;

  let edition: EditionSummary | null = null;
  let editions: EditionSummary[] = [];
  /** Set when a trainer previews one edition: what does not fall to it is left out. */
  let scope: { editionId: string; hidden: Set<string> } | null = null;

  if (!isPreviewer(viewer)) {
    // A published course is public, so being able to read its row proves nothing: the
    // learner area is only for people enrolled in it.
    if (courseRow.status === "draft") return null;
    const [{ data: enrollment, error: enrollmentError }, access] = await Promise.all([
      client
        .from("enrollments")
        .select("course_id, edition_id")
        .eq("user_id", viewer.id)
        .eq("course_id", courseRow.id)
        .maybeSingle(),
      fetchLearnerAccess(client, viewer.id),
    ]);
    if (enrollmentError) throw new Error(`enrollment: ${enrollmentError.message}`);
    if (!enrollment) return null;
    // Their access has ended: the database already shows them nothing of the course.
    if (!access?.isOpen) return null;

    const { data: editionRow, error: editionError } = await client
      .from("editions")
      .select(EDITION_SUMMARY)
      .eq("id", enrollment.edition_id)
      .maybeSingle();
    if (editionError) throw new Error(`edition: ${editionError.message}`);
    edition = editionRow ? toEditionSummary(editionRow, locale) : null;
  } else {
    // An assigned trainer or a consultant looks at the courses given to them. Of any other,
    // the database shows them no more than a visitor sees: the course would look empty.
    const open = await coursesPreviewedBy(client, viewer);
    if (!runsCourse(open, courseRow.id)) return null;

    const { data: editionRows, error: editionsError } = await client
      .from("editions")
      .select(`${EDITION_SUMMARY}, created_at, edition_hidden_materials(material_id)`)
      .eq("course_id", courseRow.id);
    if (editionsError) throw new Error(`editions: ${editionsError.message}`);
    const ordered = [...editionRows].sort(byEditionOrder);
    editions = ordered.map((row) => toEditionSummary(row, locale));
    const chosen = ordered.find((row) => row.id === preview.editionId);
    if (chosen) {
      edition = toEditionSummary(chosen, locale);
      scope = {
        editionId: chosen.id,
        hidden: new Set(chosen.edition_hidden_materials.map((row) => row.material_id)),
      };
    }
  }

  const [course] = await toCourseCards(client, [courseRow], locale);
  if (!course) return null;

  const { data: moduleRows, error: modulesError } = await client
    .from("modules")
    .select("*, materials(*)")
    .eq("course_id", courseRow.id);
  if (modulesError) throw new Error(`modules: ${modulesError.message}`);

  // The same rule as the database's own (private.edition_materials), without "published":
  // a trainer also sees what is still hidden from everyone, marked as such.
  const inScope = (row: MaterialRow) =>
    !scope ||
    ((row.edition_id === null || row.edition_id === scope.editionId) && !scope.hidden.has(row.id));

  // What the learner has opened. (A trainer or consultant has no progress of their own.)
  const done = new Set<string>();
  if (!isPreviewer(viewer)) {
    const { data: opened, error: openedError } = await client
      .from("material_progress")
      .select("material_id, completed_at")
      .eq("user_id", viewer.id);
    if (openedError) throw new Error(`progress: ${openedError.message}`);
    for (const row of opened) if (row.completed_at) done.add(row.material_id);
  }

  const modules: ModuleWithMaterials[] = [...moduleRows].sort(bySortOrder).map((module) => ({
    id: module.id,
    title: pickLocalized(module, "title", locale),
    description: pickLocalized(module, "description", locale),
    materials: [...module.materials]
      .filter(inScope)
      .sort(bySortOrder)
      .map((row) => toMaterialItem(row, locale, done.has(row.id))),
  }));

  // Counted over the very list that is shown, so the bar always agrees with the ticks.
  const shown = modules.flatMap((module) => module.materials);
  const progress =
    isPreviewer(viewer) || shown.length === 0
      ? null
      : { done: shown.filter((material) => material.isDone).length, total: shown.length };

  return { course, modules, edition, editions, progress };
}

/** One material with its course, module and neighbours, or null when it is out of reach. */
export async function fetchMaterialPage(
  client: Client,
  viewer: Viewer,
  slug: string,
  materialId: string,
  locale: Locale,
  preview: Preview = {},
): Promise<MaterialPage | null> {
  const content = await fetchCourseContent(client, viewer, slug, locale, preview);
  if (!content) return null;

  // Reading order across the whole course, so "next" can cross into the following module.
  const ordered = content.modules.flatMap((module) =>
    module.materials.map((material) => ({ module, material })),
  );
  const index = ordered.findIndex((entry) => entry.material.id === materialId);
  if (index < 0) return null;

  const { module, material } = ordered[index];
  let body = "";
  let bodyLang = locale;
  if (material.kind === "page") {
    const { data: row, error } = await client
      .from("materials")
      .select("body_pt, body_en")
      .eq("id", materialId)
      .maybeSingle();
    if (error) throw new Error(`material: ${error.message}`);
    const text = localized(row, "body", locale);
    body = text.value;
    bodyLang = text.lang;
  }

  const neighbour = (entry: (typeof ordered)[number] | undefined) =>
    entry ? { id: entry.material.id, title: entry.material.title } : null;

  return {
    course: content.course,
    edition: content.edition,
    module: {
      id: module.id,
      title: module.title,
      number: content.modules.findIndex((entry) => entry.id === module.id) + 1,
    },
    material: { ...material, body, bodyLang },
    previous: neighbour(ordered[index - 1]),
    next: neighbour(ordered[index + 1]),
  };
}

/**
 * Where a file material is stored, for the download route: the version in the language asked
 * for, else the other one. Row Level Security on `materials` decides whether the caller gets a
 * row at all.
 */
export async function fetchMaterialFile(
  client: Client,
  materialId: string,
  locale: Locale = defaultLocale,
): Promise<{ storagePath: string; fileName: string; mimeType: string } | null> {
  if (!isUuid(materialId)) return null;
  const { data, error } = await client
    .from("materials")
    .select(
      "kind, storage_path, file_name, mime_type, size_bytes, url, url_en, storage_path_en, file_name_en, mime_type_en, size_bytes_en",
    )
    .eq("id", materialId)
    .maybeSingle();
  if (error) throw new Error(`material: ${error.message}`);
  const file = data && data.kind === "file" ? pickResource(data, locale) : null;
  if (!file?.storagePath || !file.fileName) return null;
  return {
    storagePath: file.storagePath,
    fileName: file.fileName,
    mimeType: file.mimeType ?? "application/octet-stream",
  };
}

/**
 * The address a "link" material points to, for the route that sends the browser there: the one
 * in the language asked for, else the other one. Row Level Security on `materials` decides
 * whether the caller gets a row at all; the address is checked again as it was when it was
 * saved.
 */
export async function fetchMaterialLink(
  client: Client,
  materialId: string,
  locale: Locale = defaultLocale,
): Promise<string | null> {
  if (!isUuid(materialId)) return null;
  const { data, error } = await client
    .from("materials")
    .select(
      "kind, storage_path, file_name, mime_type, size_bytes, url, url_en, storage_path_en, file_name_en, mime_type_en, size_bytes_en",
    )
    .eq("id", materialId)
    .maybeSingle();
  if (error) throw new Error(`material: ${error.message}`);
  const link = data && data.kind === "link" ? pickResource(data, locale) : null;
  return link?.url ? parseExternalLink(link.url) : null;
}
