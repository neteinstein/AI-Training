import type { Client } from "./types";

/** Who is asking: the signed-in user, as `getCurrentUser` gives them. */
export type CourseViewer = {
  id: string;
  /** For a trainer: "global" runs every course, "assigned" only the ones given to them. */
  trainerScope: "global" | "assigned" | null;
};

/**
 * The courses someone runs: null for a global trainer, who runs them all; the ones given to an
 * assigned trainer; none for anyone else. Being able to read a course's row proves nothing:
 * anyone signed in can read a published course.
 */
export async function coursesRunBy(
  client: Client,
  viewer: CourseViewer,
): Promise<Set<string> | null> {
  if (viewer.trainerScope === "global") return null;
  if (viewer.trainerScope === null) return new Set();
  const { data, error } = await client
    .from("course_trainers")
    .select("course_id")
    .eq("user_id", viewer.id);
  if (error) throw new Error(`course trainers: ${error.message}`);
  return new Set(data.map((row) => row.course_id));
}

/**
 * The courses a consultant was given to look at and comment on. Only meant for someone who is a
 * consultant now: a row of someone who is not counts for nothing in the database's rules.
 */
export async function coursesConsultedBy(client: Client, userId: string): Promise<Set<string>> {
  const { data, error } = await client
    .from("course_consultants")
    .select("course_id")
    .eq("user_id", userId);
  if (error) throw new Error(`course consultants: ${error.message}`);
  return new Set(data.map((row) => row.course_id));
}

/** Whether a course is among those `coursesRunBy` gave. */
export const runsCourse = (run: Set<string> | null, courseId: string): boolean =>
  run === null || run.has(courseId);
