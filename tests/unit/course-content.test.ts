import { describe, expect, it } from "vitest";
import {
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

// The doctors' course is being written: it has its guide and Module 1 so far.
const doctorsDir = "content/doctors-initiation";
const doctors = readCourseContent(doctorsDir);

describe("the doctors' course content", () => {
  it("has no problems", () => {
    expect(contentProblems(doctorsDir, doctors)).toEqual([]);
  });

  it("ends every chapter with a test on that chapter", () => {
    const chapters = doctors.modules.filter((chapter) => /^Módulo \d/.test(chapter.title.pt));
    expect(chapters.length).toBeGreaterThanOrEqual(1);
    for (const chapter of chapters) {
      const last = chapter.materials[chapter.materials.length - 1];
      expect(last.kind).toBe("quiz");
      if (last.kind !== "quiz") continue;
      const quiz = readQuiz(doctorsDir, last);
      expect(chapter.title.pt.startsWith(`Módulo ${quiz.module} `)).toBe(true);
      expect(quiz.questions.length).toBeGreaterThanOrEqual(10);
    }
  });

  it("keeps every trainer pack, and only those, to trainers", () => {
    for (const chapter of doctors.modules) {
      for (const material of chapter.materials) {
        if (material.kind !== "file") continue;
        expect(material.trainerOnly ?? false).toBe(material.title.en === "Trainer pack");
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

describe("stableUuid", () => {
  it("gives the same well-formed uuid for the same name", () => {
    const id = stableUuid("a/pt");
    expect(id).toBe(stableUuid("a/pt"));
    expect(id).not.toBe(stableUuid("a/en"));
    expect(id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-5[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  });
});
