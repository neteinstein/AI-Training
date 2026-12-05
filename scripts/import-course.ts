// Adds a course's modules, files, pages, links and quizzes, kept in content/<course>/, to that
// course.
//
// Usage:
//   npm run import-course -- <content-dir> <source-folder> [--dry-run] [--allow-remote] [--publish]
//
//   <content-dir>     e.g. content/teachers-initiation (course.json, its quizzes and pages)
//   <source-folder>   the folder with the files, one subfolder per language:
//                     "Português" (the default version) and "English"
//   --dry-run         check the content, the files and the project, and write nothing
//   --allow-remote    write into a hosted project, not only the local stack
//   --publish         make new materials visible to learners at once; without it they are
//                     created as drafts, to publish from the back-office. Materials that
//                     already exist keep their state unless this is given.
//
// Reads NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SECRET_KEY from .env.local. The project needs
// every migration applied, including the one for English versions of files
// (20261128130000_material_languages.sql).
//
// Safe to run again: modules and materials have fixed ids, files go to fixed storage paths
// (overwritten), pages and links are written again, and each quiz's questions are replaced.
// A file given in another format (slides in PDF where there was a PowerPoint) takes the place
// of the earlier one, which is removed from Storage. Nothing outside the content's own ids is
// changed or removed.
import { readFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";
import { isLocalSupabaseUrl } from "../src/features/backup/restore";
import { parseExternalLink } from "../src/lib/embeds/parse";
import { fileExtension } from "../src/lib/files/rules";
import type { Database } from "../src/lib/supabase/database.types";
import {
  contentProblems,
  quizQuestions,
  readCourseContent,
  readPage,
  readQuiz,
  resolveSourceFiles,
  stableUuid,
  type SourceFile,
} from "./course-content";

const BUCKET = "course-materials";
const USAGE =
  "Usage: npm run import-course -- <content-dir> <source-folder> [--dry-run] [--allow-remote] [--publish]";
const FLAGS = new Set(["--dry-run", "--allow-remote", "--publish"]);

function fail(message: string): never {
  console.error(message);
  process.exit(1);
}

async function main() {
  const args = process.argv.slice(2);
  const unknown = args.filter((arg) => arg.startsWith("--") && !FLAGS.has(arg));
  const paths = args.filter((arg) => !arg.startsWith("--"));
  if (unknown.length > 0) fail(`Unknown option ${unknown[0]}.\n${USAGE}`);
  if (paths.length !== 2) fail(USAGE);
  const [contentDir, sourceDir] = paths;
  const dryRun = args.includes("--dry-run");
  const publish = args.includes("--publish");

  const content = readCourseContent(contentDir);
  const problems = contentProblems(contentDir, content);
  const { files, problems: fileProblems } = resolveSourceFiles(sourceDir, content);
  problems.push(...fileProblems);
  if (problems.length > 0) {
    fail(`Nothing was written. The content has problems:\n- ${problems.join("\n- ")}`);
  }

  console.log(`Course ${content.course.slug}: ${content.modules.length} modules`);
  content.modules.forEach((chapter) => {
    console.log(`  ${chapter.title.pt} / ${chapter.title.en}`);
    for (const material of chapter.materials) {
      let detail: string;
      if (material.kind === "quiz") {
        detail = `quiz, ${readQuiz(contentDir, material).questions.length} questions`;
      } else if (material.kind === "page") {
        const body = readPage(contentDir, material);
        detail = `page, pt: ${body.pt.length} characters, en: ${body.en.length} characters`;
      } else if (material.kind === "link") {
        detail = `link, ${material.url.pt ?? material.url.en}`;
      } else {
        detail = files
          .filter((file) => file.materialId === material.id)
          .map((file) => `${file.language}: ${(file.size / 1024 / 1024).toFixed(1)} MB`)
          .join(", ");
      }
      console.log(`    - ${material.title.pt} / ${material.title.en} (${detail})`);
    }
  });

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
  const secretKey = process.env.SUPABASE_SECRET_KEY ?? "";
  if (!url || !secretKey) {
    if (dryRun) {
      console.log("\nContent and files check out. No project checked: .env.local is not set.");
      return;
    }
    fail("NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SECRET_KEY must be set in .env.local.");
  }
  const local = isLocalSupabaseUrl(url);
  if (!local && !args.includes("--allow-remote")) {
    fail(
      `.env.local points at ${url}, which is not the local stack. Run again with --allow-remote.`,
    );
  }
  console.log(`\n${dryRun ? "Checking" : "Writing to"} ${url}${local ? " (local stack)" : ""}`);

  const supabase = createClient<Database>(url, secretKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data: course, error: courseError } = await supabase
    .from("courses")
    .select("id, title_pt, title_en")
    .eq("slug", content.course.slug)
    .maybeSingle();
  if (courseError) fail(`Looking for the course failed: ${courseError.message}`);
  if (!course) fail(`Nothing was written. No course with the slug ${content.course.slug}.`);
  console.log(`  course: ${course.title_pt} / ${course.title_en} (${course.id})`);

  // Our ids must be ours: a module of another course, or a material of another module, with
  // the same id would mean the content is pointed at the wrong place.
  const moduleIds = content.modules.map((chapter) => chapter.id);
  const materialIds = content.modules.flatMap((chapter) => chapter.materials.map((m) => m.id));
  const { data: existingModules, error: modulesError } = await supabase
    .from("modules")
    .select("id, course_id")
    .in("id", moduleIds);
  if (modulesError) fail(`Reading modules failed: ${modulesError.message}`);
  const { data: existingMaterials, error: materialsError } = await supabase
    .from("materials")
    .select("id, module_id, kind, is_published")
    .in("id", materialIds);
  if (materialsError) fail(`Reading materials failed: ${materialsError.message}`);
  const moduleOfMaterial = new Map(
    content.modules.flatMap((chapter) => chapter.materials.map((m) => [m.id, chapter.id] as const)),
  );
  for (const row of existingModules ?? []) {
    if (row.course_id !== course.id)
      fail(`Nothing was written. Module ${row.id} is in another course.`);
  }
  for (const row of existingMaterials ?? []) {
    if (row.module_id !== moduleOfMaterial.get(row.id)) {
      fail(`Nothing was written. Material ${row.id} is in another module.`);
    }
  }
  const published = new Map((existingMaterials ?? []).map((row) => [row.id, row.is_published]));
  console.log(
    `  already there: ${existingModules?.length ?? 0} of ${moduleIds.length} modules, ` +
      `${existingMaterials?.length ?? 0} of ${materialIds.length} materials`,
  );

  if (dryRun) {
    console.log(`\nNothing was written (dry run). ${files.length} file(s) to upload.`);
    return;
  }

  const storagePath = (file: SourceFile) =>
    `${course.id}/${stableUuid(`${file.materialId}/${file.language}`)}.${fileExtension(file.fileName)}`;

  for (const file of files) {
    const upload = await supabase.storage
      .from(BUCKET)
      .upload(storagePath(file), readFileSync(file.path), {
        contentType: file.mimeType,
        upsert: true,
      });
    if (upload.error) fail(`Uploading ${file.fileName} failed: ${upload.error.message}`);
    console.log(`  uploaded ${file.fileName}`);
  }

  for (const [moduleIndex, chapter] of content.modules.entries()) {
    const saved = await supabase.from("modules").upsert({
      id: chapter.id,
      course_id: course.id,
      title_pt: chapter.title.pt,
      title_en: chapter.title.en,
      description_pt: chapter.description.pt,
      description_en: chapter.description.en,
      sort_order: content.firstSortOrder + moduleIndex * 10,
    });
    if (saved.error) fail(`Saving module ${chapter.title.en} failed: ${saved.error.message}`);

    for (const [materialIndex, material] of chapter.materials.entries()) {
      const isPublished = publish || (published.get(material.id) ?? false);
      const base = {
        id: material.id,
        module_id: chapter.id,
        kind: material.kind,
        title_pt: material.title.pt,
        title_en: material.title.en,
        description_pt: material.description.pt,
        description_en: material.description.en,
        is_published: isPublished,
        trainer_only: material.kind === "file" ? (material.trainerOnly ?? false) : false,
        sort_order: (materialIndex + 1) * 10,
      };
      let row: Database["public"]["Tables"]["materials"]["Insert"] = base;
      if (material.kind === "file") {
        const pt = files.find((f) => f.materialId === material.id && f.language === "pt");
        const en = files.find((f) => f.materialId === material.id && f.language === "en");
        row = {
          ...base,
          storage_path: pt ? storagePath(pt) : null,
          file_name: pt?.fileName ?? null,
          mime_type: pt?.mimeType ?? null,
          size_bytes: pt?.size ?? null,
          storage_path_en: en ? storagePath(en) : null,
          file_name_en: en?.fileName ?? null,
          mime_type_en: en?.mimeType ?? null,
          size_bytes_en: en?.size ?? null,
        };
      }
      if (material.kind === "page") {
        const body = readPage(contentDir, material);
        row = { ...base, body_pt: body.pt, body_en: body.en };
      }
      if (material.kind === "link") {
        // Checked by contentProblems above: an address that is written is one the form takes.
        const stored = (address?: string) => (address ? parseExternalLink(address) : null);
        row = { ...base, url: stored(material.url.pt), url_en: stored(material.url.en) };
      }
      const savedMaterial = await supabase.from("materials").upsert(row);
      if (savedMaterial.error) {
        fail(`Saving ${material.title.en} failed: ${savedMaterial.error.message}`);
      }

      if (material.kind === "quiz") {
        const count = await saveQuiz(
          supabase,
          material.id,
          quizQuestions(readQuiz(contentDir, material)),
        );
        console.log(`  ${chapter.title.en}: ${material.title.en}, ${count} questions`);
      }
    }
    console.log(`  saved ${chapter.title.en} (${chapter.materials.length} materials)`);
  }

  const replaced = await removeReplacedFiles(supabase, new Set(files.map(storagePath)));
  if (replaced > 0) console.log(`  removed ${replaced} file(s) that were replaced`);

  console.log(
    `\nDone. ${files.length} file(s) uploaded.` +
      (publish ? "" : " New materials are drafts: publish them from the back-office."),
  );
}

/**
 * Removes the stored files this import replaced. A file's storage path ends in its extension,
 * so a file given in another format is stored beside the earlier one, and a database trigger
 * queues the earlier one in `storage_deletions` once no material points to it. Only earlier
 * versions of the files just uploaded are removed: the rest of the queue is the back-office's.
 */
async function removeReplacedFiles(
  supabase: ReturnType<typeof createClient<Database>>,
  current: Set<string>,
): Promise<number> {
  if (current.size === 0) return 0;
  const withoutExtension = (path: string) => path.slice(0, path.lastIndexOf("."));
  const stems = new Set([...current].map(withoutExtension));
  const queue = await supabase
    .from("storage_deletions")
    .select("id, object_path")
    .eq("bucket_id", BUCKET);
  if (queue.error) fail(`Reading the files to remove failed: ${queue.error.message}`);
  const queued = queue.data.filter((row) => stems.has(withoutExtension(row.object_path)));
  if (queued.length === 0) return 0;

  // A path in use again (the format changed and then changed back) leaves the queue and stays
  // in Storage.
  const replaced = queued.map((row) => row.object_path).filter((path) => !current.has(path));
  if (replaced.length > 0) {
    const removed = await supabase.storage.from(BUCKET).remove(replaced);
    if (removed.error) fail(`Removing replaced files failed: ${removed.error.message}`);
  }
  const cleared = await supabase
    .from("storage_deletions")
    .delete()
    .in(
      "id",
      queued.map((row) => row.id),
    );
  if (cleared.error) fail(`Clearing the removal queue failed: ${cleared.error.message}`);
  return new Set(replaced).size;
}

/**
 * Writes a quiz's questions, options and answer key, replacing what it had. The same as the
 * save_quiz function does for trainers, which a secret key cannot call (it checks the caller).
 */
async function saveQuiz(
  supabase: ReturnType<typeof createClient<Database>>,
  materialId: string,
  questions: ReturnType<typeof quizQuestions>,
): Promise<number> {
  const removed = await supabase.from("quiz_questions").delete().eq("material_id", materialId);
  if (removed.error) fail(`Clearing quiz ${materialId} failed: ${removed.error.message}`);

  for (const [questionIndex, question] of questions.entries()) {
    const correctCount = question.options.filter((option) => option.correct).length;
    const inserted = await supabase
      .from("quiz_questions")
      .insert({
        material_id: materialId,
        sort_order: questionIndex + 1,
        prompt_pt: question.prompt.pt.trim() || null,
        prompt_en: question.prompt.en.trim() || null,
        allows_multiple: correctCount > 1,
      })
      .select("id")
      .single();
    if (inserted.error)
      fail(`Saving a question of ${materialId} failed: ${inserted.error.message}`);

    const options = await supabase
      .from("quiz_options")
      .insert(
        question.options.map((option, optionIndex) => ({
          question_id: inserted.data.id,
          sort_order: optionIndex + 1,
          label_pt: option.label.pt.trim() || null,
          label_en: option.label.en.trim() || null,
        })),
      )
      .select("id, sort_order");
    if (options.error) fail(`Saving options of ${materialId} failed: ${options.error.message}`);

    const idAt = new Map(options.data.map((row) => [row.sort_order, row.id]));
    const key = await supabase.from("quiz_question_keys").insert({
      question_id: inserted.data.id,
      correct_option_ids: question.options.flatMap((option, optionIndex) =>
        option.correct ? [idAt.get(optionIndex + 1)!] : [],
      ),
      explanation_pt: question.explanation.pt.trim() || null,
      explanation_en: question.explanation.en.trim() || null,
    });
    if (key.error) fail(`Saving the answer key of ${materialId} failed: ${key.error.message}`);
  }
  return questions.length;
}

main().catch((error: unknown) => fail(error instanceof Error ? error.message : String(error)));
