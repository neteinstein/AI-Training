import type { Locale } from "@/config/site";
import { isUuid } from "@/lib/ids";
import { pickLocalized } from "@/lib/i18n/localized";
import type { Client } from "./types";

/**
 * Feedback on a course's content, written by its consultants. Row Level Security decides what
 * comes back: a consultant gets what they wrote, the trainers of the course all of it.
 */

function check(what: string, error: { message: string } | null): void {
  if (error) throw new Error(`${what}: ${error.message}`);
}

export type FeedbackItem = {
  id: string;
  body: string;
  createdAt: string;
  /** When a trainer of the course marked it as dealt with; null while it is open. */
  resolvedAt: string | null;
  /** The material it is about; null when it is about the course as a whole. */
  material: { id: string; title: string } | null;
};

export type CourseFeedbackItem = FeedbackItem & {
  /** Who wrote it; null once their account is removed. */
  author: { id: string; name: string } | null;
  /** The trainer who marked it as dealt with, when known. */
  resolvedBy: string | null;
};

type MaterialTitle = { id: string; title_pt: string | null; title_en: string | null } | null;

const toMaterial = (row: MaterialTitle, locale: Locale) =>
  row ? { id: row.id, title: pickLocalized(row, "title", locale) } : null;

const newestFirst = (a: { createdAt: string }, b: { createdAt: string }) =>
  b.createdAt.localeCompare(a.createdAt);

/**
 * What a consultant wrote about one course, newest first: about the whole course and about
 * each of its materials, or with `materialId` about that material only.
 */
export async function fetchMyFeedback(
  client: Client,
  userId: string,
  courseId: string,
  locale: Locale,
  materialId?: string,
): Promise<FeedbackItem[]> {
  if (!isUuid(userId) || !isUuid(courseId)) return [];
  if (materialId !== undefined && !isUuid(materialId)) return [];
  let query = client
    .from("course_feedback")
    .select("id, body, created_at, resolved_at, materials(id, title_pt, title_en)")
    .eq("author_id", userId)
    .eq("course_id", courseId);
  if (materialId) query = query.eq("material_id", materialId);
  const { data, error } = await query;
  check("feedback", error);
  return (data ?? [])
    .map((row) => ({
      id: row.id,
      body: row.body,
      createdAt: row.created_at,
      resolvedAt: row.resolved_at,
      material: toMaterial(row.materials, locale),
    }))
    .sort(newestFirst);
}

/**
 * The feedback on one course, for its trainers: what is still open, or with `all` what was
 * dealt with as well. Open first, then newest first.
 */
export async function fetchCourseFeedback(
  client: Client,
  courseId: string,
  locale: Locale,
  options: { all?: boolean } = {},
): Promise<CourseFeedbackItem[]> {
  if (!isUuid(courseId)) return [];
  let query = client
    .from("course_feedback")
    .select(
      `id, body, created_at, resolved_at, author_id,
       materials(id, title_pt, title_en),
       author:profiles!course_feedback_author_id_fkey(id, full_name, email),
       resolver:profiles!course_feedback_resolved_by_fkey(full_name, email)`,
    )
    .eq("course_id", courseId);
  if (!options.all) query = query.is("resolved_at", null);
  const { data, error } = await query;
  check("feedback", error);
  return (data ?? [])
    .map((row) => ({
      id: row.id,
      body: row.body,
      createdAt: row.created_at,
      resolvedAt: row.resolved_at,
      material: toMaterial(row.materials, locale),
      author: row.author
        ? { id: row.author.id, name: row.author.full_name || row.author.email }
        : null,
      resolvedBy: row.resolver ? row.resolver.full_name || row.resolver.email : null,
    }))
    .sort((a, b) =>
      (a.resolvedAt === null) === (b.resolvedAt === null)
        ? newestFirst(a, b)
        : a.resolvedAt === null
          ? -1
          : 1,
    );
}

/** How much feedback is still open, by course id. Courses with none are left out. */
export async function fetchOpenFeedbackCounts(client: Client): Promise<Map<string, number>> {
  const { data, error } = await client
    .from("course_feedback")
    .select("course_id")
    .is("resolved_at", null);
  check("feedback", error);
  const counts = new Map<string, number>();
  for (const row of data ?? []) counts.set(row.course_id, (counts.get(row.course_id) ?? 0) + 1);
  return counts;
}

/** How much feedback on one course is still open. */
export async function countOpenFeedback(client: Client, courseId: string): Promise<number> {
  if (!isUuid(courseId)) return 0;
  const { count, error } = await client
    .from("course_feedback")
    .select("id", { count: "exact", head: true })
    .eq("course_id", courseId)
    .is("resolved_at", null);
  check("feedback", error);
  return count ?? 0;
}
