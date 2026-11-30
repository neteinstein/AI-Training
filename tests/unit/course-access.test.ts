import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, test } from "vitest";
import { coursesRunBy, runsCourse } from "@/lib/dal/course-access";
import type { Client } from "@/lib/dal/types";

/** A client that answers `from(table).select(...).eq(column, value)` with the rows given. */
function clientWith(rows: { course_id: string }[], error: { message: string } | null = null) {
  const asked: string[] = [];
  const client = {
    from: (table: string) => ({
      select: (columns: string) => ({
        eq: async (column: string, value: string) => {
          asked.push(`${table}.${columns} where ${column} = ${value}`);
          return { data: error ? null : rows, error };
        },
      }),
    }),
  };
  return { client: client as unknown as Client, asked };
}

describe("coursesRunBy", () => {
  test("a global trainer runs every course, and nothing is asked", async () => {
    const { client, asked } = clientWith([]);
    const run = await coursesRunBy(client, { id: "g", trainerScope: "global" });
    expect(run).toBeNull();
    expect(asked).toEqual([]);
    expect(runsCourse(run, "any")).toBe(true);
  });

  test("an assigned trainer runs the courses given to them, and no other", async () => {
    const { client, asked } = clientWith([{ course_id: "c1" }, { course_id: "c2" }]);
    const run = await coursesRunBy(client, { id: "a", trainerScope: "assigned" });
    expect(asked).toEqual(["course_trainers.course_id where user_id = a"]);
    expect(runsCourse(run, "c1")).toBe(true);
    expect(runsCourse(run, "c2")).toBe(true);
    // A published course is readable by anyone signed in; that does not make it theirs.
    expect(runsCourse(run, "published-elsewhere")).toBe(false);
  });

  test("someone who is not a trainer runs nothing, whatever rows are left from before", async () => {
    const { client, asked } = clientWith([{ course_id: "c1" }]);
    const run = await coursesRunBy(client, { id: "l", trainerScope: null });
    expect(run).toEqual(new Set());
    expect(asked).toEqual([]);
    expect(runsCourse(run, "c1")).toBe(false);
  });

  test("a failed read is an error, not an empty list", async () => {
    const { client } = clientWith([], { message: "boom" });
    await expect(coursesRunBy(client, { id: "a", trainerScope: "assigned" })).rejects.toThrow(
      "course trainers: boom",
    );
  });
});

/**
 * Anyone signed in can read a published course, so the database alone does not stop an
 * assigned trainer from opening one in the back-office. `CourseFrame` does: it answers "not
 * found" when `getTrainerCourse` finds the trainer does not run the course. Every page of a
 * course must therefore be framed by it.
 */
describe("the pages of a course in the back-office", () => {
  const src = join(__dirname, "..", "..", "src");
  const coursePages = join(src, "app", "[locale]", "(trainer)", "trainer", "courses", "[courseId]");

  function pages(directory: string): string[] {
    return readdirSync(directory).flatMap((entry) => {
      const path = join(directory, entry);
      if (statSync(path).isDirectory()) return pages(path);
      return entry === "page.tsx" ? [path] : [];
    });
  }

  test("every one is framed by CourseFrame", () => {
    const found = pages(coursePages);
    expect(found.length).toBeGreaterThan(5);
    const unframed = found
      .filter((file) => !/<CourseFrame\b/.test(readFileSync(file, "utf8")))
      .map((file) => relative(src, file));
    expect(unframed).toEqual([]);
  });
});
