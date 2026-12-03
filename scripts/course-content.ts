// The content of a course kept in the repository (content/<course>/course.json with its quiz
// files and its pages), read and checked before anything is written. Used by scripts/import-course.ts and
// by the unit tests, so a mistake in the content fails CI rather than an import.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { createHash } from "node:crypto";
import { materialSchemas, moduleSchema } from "@/features/materials/schemas";
import { TITLE_MAX } from "@/features/materials/constants";
import { quizSchema } from "@/features/quizzes/schemas";
import type { EditableQuestion } from "@/lib/dal/quiz-queries";
import { checkUpload, uploadMimeType } from "@/lib/files/rules";

export type Bilingual = { pt: string; en: string };
export type Language = "pt" | "en";

type FileMaterial = {
  id: string;
  kind: "file";
  title: Bilingual;
  description: Bilingual;
  /** Only trainers see it (a teacher's guide): learners never do. */
  trainerOnly?: boolean;
  /** Paths inside the source folder's language subfolder; Portuguese is the default version. */
  files: { pt?: string; en?: string };
};
type QuizMaterial = {
  id: string;
  kind: "quiz";
  title: Bilingual;
  description: Bilingual;
  /** Path of the quiz file, relative to course.json. */
  quiz: string;
};
type PageMaterial = {
  id: string;
  kind: "page";
  title: Bilingual;
  description: Bilingual;
  /** Paths of the Markdown file of each language, relative to course.json. */
  page: Bilingual;
};
type LinkMaterial = {
  id: string;
  kind: "link";
  title: Bilingual;
  description: Bilingual;
  /** The address in each language. One language may be left out: the other serves both. */
  url: { pt?: string; en?: string };
};
export type ContentMaterial = FileMaterial | QuizMaterial | PageMaterial | LinkMaterial;

export type ContentModule = {
  id: string;
  title: Bilingual;
  description: Bilingual;
  materials: ContentMaterial[];
};

export type CourseContent = {
  course: { slug: string };
  copyright: string;
  /** sort_order of the first module; the next ones follow in steps of 10. */
  firstSortOrder: number;
  modules: ContentModule[];
};

type QuizFileQuestion = EditableQuestion & { id: string };
export type QuizFile = { copyright: string; module: number; questions: QuizFileQuestion[] };

/** Where each language's files sit inside the source folder. */
export const LANGUAGE_FOLDERS: Record<Language, string> = { pt: "Português", en: "English" };

const DESCRIPTION_MAX = 1000;

export function readCourseContent(contentDir: string): CourseContent {
  return JSON.parse(readFileSync(join(contentDir, "course.json"), "utf8")) as CourseContent;
}

export function readQuiz(contentDir: string, material: QuizMaterial): QuizFile {
  return JSON.parse(readFileSync(join(contentDir, material.quiz), "utf8")) as QuizFile;
}

/**
 * A page's Markdown in both languages, as the back-office stores it: line ends as "\n" and
 * no space at the end.
 */
export function readPage(contentDir: string, material: PageMaterial): Bilingual {
  const read = (path: string) =>
    readFileSync(join(contentDir, path), "utf8").replace(/\r\n?/g, "\n").trimEnd();
  return { pt: read(material.page.pt), en: read(material.page.en) };
}

/** The quiz as save_quiz takes it: options carry `correct`, the key is derived from them. */
export function quizQuestions(quiz: QuizFile): EditableQuestion[] {
  return quiz.questions.map(({ prompt, explanation, options }) => ({
    prompt,
    explanation,
    options,
  }));
}

/**
 * The problems of the content itself, without the source files: every text in both
 * languages and within the forms' limits, ids unique, each module ending with its quiz, each
 * quiz one the quiz editor would accept, and each page and link one its form would accept.
 */
export function contentProblems(contentDir: string, content: CourseContent): string[] {
  const problems: string[] = [];
  const ids = new Set<string>();
  const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
  const seen = (id: string, where: string) => {
    if (!uuid.test(id)) problems.push(`${where}: id ${id} is not a uuid`);
    if (ids.has(id)) problems.push(`${where}: id ${id} is used twice`);
    ids.add(id);
  };
  const both = (value: Bilingual, max: number, where: string) => {
    for (const language of ["pt", "en"] as const) {
      const text = value[language]?.trim() ?? "";
      if (text === "") problems.push(`${where}: no ${language} text`);
      if (text.length > max) problems.push(`${where}: ${language} text over ${max} characters`);
    }
  };

  content.modules.forEach((chapter, moduleIndex) => {
    const where = `module ${moduleIndex + 1}`;
    seen(chapter.id, where);
    both(chapter.title, TITLE_MAX, `${where} title`);
    both(chapter.description, DESCRIPTION_MAX, `${where} description`);
    const parsed = moduleSchema.safeParse({
      title_pt: chapter.title.pt,
      title_en: chapter.title.en,
      description_pt: chapter.description.pt,
      description_en: chapter.description.en,
    });
    if (!parsed.success) problems.push(`${where}: not accepted by the module form`);

    chapter.materials.forEach((material, materialIndex) => {
      const at = `${where}, material ${materialIndex + 1}`;
      seen(material.id, at);
      both(material.title, TITLE_MAX, `${at} title`);
      both(material.description, DESCRIPTION_MAX, `${at} description`);
      if (material.kind === "file") {
        if (!material.files.pt && !material.files.en) problems.push(`${at}: no file`);
        for (const name of Object.values(material.files)) {
          if (name && !uploadMimeType(name)) problems.push(`${at}: ${name} is not an allowed type`);
        }
      } else if (material.kind === "page") {
        let body: Bilingual;
        try {
          body = readPage(contentDir, material);
        } catch {
          problems.push(`${at}: a page file is missing`);
          return;
        }
        both(body, Infinity, `${at} page`);
        for (const language of ["pt", "en"] as const) {
          if (!body[language].includes(content.copyright)) {
            problems.push(`${at}: ${language} page without the copyright line`);
          }
        }
        if (!acceptedByForm("page", material, { body_pt: body.pt, body_en: body.en })) {
          problems.push(`${at}: not accepted by the page form`);
        }
      } else if (material.kind === "link") {
        const url = { url_pt: material.url.pt ?? "", url_en: material.url.en ?? "" };
        if (!acceptedByForm("link", material, url)) {
          problems.push(`${at}: not accepted by the link form`);
        }
      } else {
        const quiz = readQuiz(contentDir, material);
        if (!quiz.copyright?.includes(content.copyright)) {
          problems.push(`${at}: quiz file without the copyright line`);
        }
        const result = quizSchema.safeParse(quizQuestions(quiz));
        if (!result.success) {
          problems.push(`${at}: ${result.error.issues.map((issue) => issue.message).join(", ")}`);
        }
        quiz.questions.forEach((question, questionIndex) => {
          const q = `${at}, question ${questionIndex + 1}`;
          both(question.prompt, Infinity, `${q} prompt`);
          both(question.explanation, Infinity, `${q} explanation`);
          question.options.forEach((option, optionIndex) =>
            both(option.label, Infinity, `${q} option ${optionIndex + 1}`),
          );
        });
      }
    });

    const quizzes = chapter.materials.filter((material) => material.kind === "quiz");
    const last = chapter.materials[chapter.materials.length - 1];
    if (quizzes.length > 1) problems.push(`${where}: more than one quiz`);
    if (quizzes.length === 1 && last !== quizzes[0])
      problems.push(`${where}: its quiz is not last`);
  });

  return problems;
}

/** Whether the back-office form of that kind would take the material as it is written here. */
function acceptedByForm(
  kind: "page" | "link",
  material: PageMaterial | LinkMaterial,
  payload: Record<string, string>,
): boolean {
  return materialSchemas[kind].safeParse({
    title_pt: material.title.pt,
    title_en: material.title.en,
    description_pt: material.description.pt,
    description_en: material.description.en,
    edition_id: "",
    is_published: false,
    trainer_only: false,
    ...payload,
  }).success;
}

export type SourceFile = {
  materialId: string;
  language: Language;
  /** Full path on disk. */
  path: string;
  fileName: string;
  mimeType: string;
  size: number;
};

/**
 * Finds every file of the content in the source folder. Names are matched in Unicode NFC,
 * since macOS may hand them back decomposed ("Módulo" as "Mo" + combining accent).
 */
export function resolveSourceFiles(
  sourceDir: string,
  content: CourseContent,
): { files: SourceFile[]; problems: string[] } {
  const files: SourceFile[] = [];
  const problems: string[] = [];
  const listings = new Map<Language, Map<string, string>>();
  for (const language of ["pt", "en"] as const) {
    const folder = join(sourceDir, LANGUAGE_FOLDERS[language]);
    try {
      listings.set(
        language,
        new Map(readdirSync(folder).map((name) => [name.normalize("NFC"), join(folder, name)])),
      );
    } catch {
      listings.set(language, new Map());
      problems.push(`no folder ${folder}`);
    }
  }

  for (const chapter of content.modules) {
    for (const material of chapter.materials) {
      if (material.kind !== "file") continue;
      for (const language of ["pt", "en"] as const) {
        const name = material.files[language];
        if (!name) continue;
        const path = listings.get(language)?.get(name.normalize("NFC"));
        if (!path) {
          problems.push(`missing ${LANGUAGE_FOLDERS[language]}/${name}`);
          continue;
        }
        const size = statSync(path).size;
        const problem = checkUpload({ name, size });
        if (problem) {
          problems.push(`${name}: ${problem}`);
          continue;
        }
        files.push({
          materialId: material.id,
          language,
          path,
          fileName: name.normalize("NFC"),
          mimeType: uploadMimeType(name)!,
          size,
        });
      }
    }
  }
  return { files, problems };
}

/** A stable uuid from a name, so that running an import again overwrites the same objects. */
export function stableUuid(name: string): string {
  const hex = createHash("sha256").update(name).digest("hex");
  const variant = ((parseInt(hex[16], 16) & 0x3) | 0x8).toString(16);
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-5${hex.slice(13, 16)}-${variant}${hex.slice(17, 20)}-${hex.slice(20, 32)}`;
}
