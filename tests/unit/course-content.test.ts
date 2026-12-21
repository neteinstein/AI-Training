import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import {
  type CourseContent,
  contentProblems,
  readCourseContent,
  readQuiz,
  stableUuid,
} from "../../scripts/course-content";

const dir = "content/teachers-initiation";
const content = readCourseContent(dir);

describe("the teachers' course content", () => {
  it("has no problems", () => {
    expect(contentProblems(dir, content)).toEqual([]);
  });

  it("ends every chapter with a test on that chapter", () => {
    const chapters = content.modules.filter((chapter) => /^Módulo \d/.test(chapter.title.pt));
    expect(chapters).toHaveLength(4);
    chapters.forEach((chapter, index) => {
      const last = chapter.materials[chapter.materials.length - 1];
      expect(last.kind).toBe("quiz");
      if (last.kind !== "quiz") return;
      const quiz = readQuiz(dir, last);
      expect(quiz.module).toBe(index + 1);
      expect(quiz.questions.length).toBeGreaterThanOrEqual(10);
    });
  });

  it("keeps every teacher pack, and only those, to trainers", () => {
    const forTrainers = content.modules.flatMap((chapter) =>
      chapter.materials.filter((material) => material.kind === "file" && material.trainerOnly),
    );
    expect(forTrainers.map((material) => material.title.en)).toEqual(Array(4).fill("Teacher pack"));
  });

  it("offers every file in Portuguese and in English", () => {
    for (const chapter of content.modules) {
      for (const material of chapter.materials) {
        if (material.kind === "file") {
          expect(material.files.pt).toBeTruthy();
          expect(material.files.en).toBeTruthy();
        }
      }
    }
  });
});

// The doctors' course: a guide, then one module for each of the four weeks after the session.
const doctorsDir = "content/doctors-initiation";
const doctors = readCourseContent(doctorsDir);

describe("the doctors' course content", () => {
  it("has no problems", () => {
    expect(contentProblems(doctorsDir, doctors)).toEqual([]);
  });

  it("opens every week with a page and ends it with a test on that week", () => {
    const weeks = doctors.modules.filter((chapter) => /^Semana \d/.test(chapter.title.pt));
    expect(weeks).toHaveLength(4);
    weeks.forEach((week, index) => {
      expect(week.materials[0].kind).toBe("page");
      const last = week.materials[week.materials.length - 1];
      expect(last.kind).toBe("quiz");
      if (last.kind !== "quiz") return;
      const quiz = readQuiz(doctorsDir, last);
      expect(quiz.module).toBe(index + 1);
      expect(quiz.questions.length).toBeGreaterThanOrEqual(10);
    });
  });

  it("keeps every trainer pack, and only those, to trainers", () => {
    for (const chapter of doctors.modules) {
      for (const material of chapter.materials) {
        if (material.kind !== "file") continue;
        expect(material.trainerOnly ?? false).toBe(/trainer pack$/i.test(material.title.en));
      }
    }
  });

  it("offers every file in Portuguese and in English", () => {
    for (const chapter of doctors.modules) {
      for (const material of chapter.materials) {
        if (material.kind === "file") {
          expect(material.files.pt).toBeTruthy();
          expect(material.files.en).toBeTruthy();
        }
      }
    }
  });

  it("shares no id with the teachers' course", () => {
    const ids = (course: typeof content) =>
      course.modules.flatMap((chapter) => [chapter.id, ...chapter.materials.map((m) => m.id)]);
    const teachers = new Set(ids(content));
    expect(ids(doctors).filter((id) => teachers.has(id))).toEqual([]);
  });
});

// AI at work, advanced: the session's files, then the four weeks of follow-up.
const advancedDir = "content/work-advanced";
const advanced = readCourseContent(advancedDir);

describe("the AI at work, advanced course content", () => {
  it("has no problems", () => {
    expect(contentProblems(advancedDir, advanced)).toEqual([]);
  });

  it("opens every week with a page and ends it with a 12-question test on that week", () => {
    const weeks = advanced.modules.filter((chapter) => /^Semana \d/.test(chapter.title.pt));
    expect(weeks).toHaveLength(4);
    weeks.forEach((week, index) => {
      expect(week.materials[0].kind).toBe("page");
      const last = week.materials[week.materials.length - 1];
      expect(last.kind).toBe("quiz");
      if (last.kind !== "quiz") return;
      const quiz = readQuiz(advancedDir, last);
      expect(quiz.module).toBe(index + 1);
      expect(quiz.questions).toHaveLength(12);
    });
  });

  it("keeps the trainer pack, and only it, to trainers", () => {
    for (const chapter of advanced.modules) {
      for (const material of chapter.materials) {
        if (material.kind !== "file") continue;
        expect(material.trainerOnly ?? false).toBe(/trainer pack$/i.test(material.title.en));
      }
    }
  });

  it("shares no id with the other courses", () => {
    const ids = (course: typeof content) =>
      course.modules.flatMap((chapter) => [chapter.id, ...chapter.materials.map((m) => m.id)]);
    const others = new Set([...ids(content), ...ids(doctors)]);
    expect(ids(advanced).filter((id) => others.has(id))).toEqual([]);
  });
});

// Teaching with AI, advanced: the session's files, then the four weeks of follow-up.
const teachersAdvancedDir = "content/teachers-advanced";
const teachersAdvanced = readCourseContent(teachersAdvancedDir);

describe("the Teaching with AI, advanced course content", () => {
  it("has no problems", () => {
    expect(contentProblems(teachersAdvancedDir, teachersAdvanced)).toEqual([]);
  });

  it("opens every week with a page and ends it with a 12-question test on that week", () => {
    const weeks = teachersAdvanced.modules.filter((chapter) => /^Semana \d/.test(chapter.title.pt));
    expect(weeks).toHaveLength(4);
    weeks.forEach((week, index) => {
      expect(week.materials[0].kind).toBe("page");
      const last = week.materials[week.materials.length - 1];
      expect(last.kind).toBe("quiz");
      if (last.kind !== "quiz") return;
      const quiz = readQuiz(teachersAdvancedDir, last);
      expect(quiz.module).toBe(index + 1);
      expect(quiz.questions).toHaveLength(12);
    });
  });

  it("keeps the trainer pack, and only it, to trainers", () => {
    for (const chapter of teachersAdvanced.modules) {
      for (const material of chapter.materials) {
        if (material.kind !== "file") continue;
        expect(material.trainerOnly ?? false).toBe(/trainer pack$/i.test(material.title.en));
      }
    }
  });

  it("shares no id with the other courses", () => {
    const ids = (course: typeof content) =>
      course.modules.flatMap((chapter) => [chapter.id, ...chapter.materials.map((m) => m.id)]);
    const others = new Set([...ids(content), ...ids(doctors), ...ids(advanced)]);
    expect(ids(teachersAdvanced).filter((id) => others.has(id))).toEqual([]);
  });
});

// The generic AI course: the session's files, then one module for each of the four weeks after it.
const aiDir = "content/ai-initiation";
const ai = readCourseContent(aiDir);

describe("the generic AI course content", () => {
  it("has no problems", () => {
    expect(contentProblems(aiDir, ai)).toEqual([]);
  });

  it("opens every week with a page and ends it with a test on that week", () => {
    const weeks = ai.modules.filter((chapter) => /^Semana \d/.test(chapter.title.pt));
    expect(weeks).toHaveLength(4);
    weeks.forEach((week, index) => {
      expect(week.materials[0].kind).toBe("page");
      const last = week.materials[week.materials.length - 1];
      expect(last.kind).toBe("quiz");
      if (last.kind !== "quiz") return;
      const quiz = readQuiz(aiDir, last);
      expect(quiz.module).toBe(index + 1);
      expect(quiz.questions.length).toBeGreaterThanOrEqual(10);
    });
  });

  it("keeps the trainer pack, and only that, to trainers", () => {
    const forTrainers = ai.modules.flatMap((chapter) =>
      chapter.materials.filter((material) => material.kind === "file" && material.trainerOnly),
    );
    expect(forTrainers.map((material) => material.title.en)).toEqual([
      "Four-hour session · Trainer pack",
    ]);
  });

  it("offers every file in Portuguese and in English", () => {
    for (const chapter of ai.modules) {
      for (const material of chapter.materials) {
        if (material.kind === "file") {
          expect(material.files.pt).toBeTruthy();
          expect(material.files.en).toBeTruthy();
        }
      }
    }
  });

  it("shares no id with the other courses", () => {
    const ids = (course: typeof content) =>
      course.modules.flatMap((chapter) => [chapter.id, ...chapter.materials.map((m) => m.id)]);
    const others = new Set(
      [content, doctors, advanced, teachersAdvanced].flatMap((course) => ids(course)),
    );
    expect(ids(ai).filter((id) => others.has(id))).toEqual([]);
  });
});

describe("pages and links in course content", () => {
  const dir = mkdtempSync(join(tmpdir(), "course-content-"));
  afterAll(() => rmSync(dir, { recursive: true, force: true }));
  mkdirSync(join(dir, "pages"));
  const copyright = "© Test";
  const text = { pt: "Texto", en: "Text" };
  const course = (materials: CourseContent["modules"][number]["materials"]): CourseContent => ({
    course: { slug: "test" },
    copyright,
    firstSortOrder: 10,
    modules: [{ id: stableUuid("module"), title: text, description: text, materials }],
  });
  const page = (pt: string, en: string) => {
    writeFileSync(join(dir, "pages/a.pt.md"), pt);
    writeFileSync(join(dir, "pages/a.en.md"), en);
    return course([
      {
        id: stableUuid("page"),
        kind: "page",
        title: text,
        description: text,
        page: { pt: "pages/a.pt.md", en: "pages/a.en.md" },
      },
    ]);
  };
  const link = (url: { pt?: string; en?: string }) =>
    course([{ id: stableUuid("link"), kind: "link", title: text, description: text, url }]);

  it("takes a page written in both languages, with the copyright line", () => {
    const content = page(`Olá\n\n${copyright}\n`, `Hello\n\n${copyright}\n`);
    expect(contentProblems(dir, content)).toEqual([]);
  });

  it("refuses a page with a language missing or without the copyright line", () => {
    expect(contentProblems(dir, page(`Olá\n\n${copyright}`, "Hello"))).toEqual([
      "module 1, material 1: en page without the copyright line",
    ]);
    expect(contentProblems(dir, page(`Olá\n\n${copyright}`, "  \n"))).toContain(
      "module 1, material 1 page: no en text",
    );
  });

  it("says so when a page file is not there", () => {
    const content = page("Olá", "Hello");
    rmSync(join(dir, "pages/a.en.md"));
    expect(contentProblems(dir, content)).toEqual(["module 1, material 1: a page file is missing"]);
  });

  it("takes a link with an address in one language, and refuses one the form would not", () => {
    expect(contentProblems(dir, link({ en: "https://example.org/reading" }))).toEqual([]);
    expect(contentProblems(dir, link({ pt: "ftp://example.org/file" }))).toEqual([
      "module 1, material 1: not accepted by the link form",
    ]);
    expect(contentProblems(dir, link({}))).toEqual([
      "module 1, material 1: not accepted by the link form",
    ]);
  });
});

describe("stableUuid", () => {
  it("gives the same well-formed uuid for the same name", () => {
    const id = stableUuid("a/pt");
    expect(id).toBe(stableUuid("a/pt"));
    expect(id).not.toBe(stableUuid("a/en"));
    expect(id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-5[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  });
});
