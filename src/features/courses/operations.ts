import { drainStorageDeletions } from "@/features/materials/operations";
import {
  blankToNull,
  moved,
  nextSortOrder,
  PG,
  type Bilingual,
  type Direction,
} from "@/lib/dal/mutations";
import type { Client, CourseStatus } from "@/lib/dal/types";
import { isIsoDate } from "@/lib/dates";
import { isUuid } from "@/lib/ids";
import { isSlug } from "@/lib/slug";
import { MAX_REGISTRATIONS_LIMIT, PRICE_LIMIT } from "./constants";

/**
 * Courses: details, status and order. Runs with the caller's own client, so Row Level
 * Security decides whether anything is written.
 */

export type CourseInput = {
  slug: string;
  areaId: string;
  levelId: string;
  title: Bilingual;
  summary: Bilingual;
  /** Markdown. */
  description: Bilingual;
  durationHours: number | null;
  /** The day it takes place (or starts), as YYYY-MM-DD. */
  startsOn: string;
  location: string;
  /**
   * The most registrations the course takes (archived ones do not count), or null for no limit.
   * Left out, the course keeps the limit it has.
   */
  maxRegistrations?: number | null;
  /**
   * Euros per person (0 for a free course), or null while it is not set. Left out, the course
   * keeps the price it has.
   */
  price?: number | null;
};

export type CourseSaveResult =
  | { ok: true; id: string }
  | {
      ok: false;
      reason: "slug_taken" | "needs_summaries" | "invalid" | "not_found" | "failed";
    };

export type StatusResult = "ok" | "needs_summaries" | "not_found" | "failed";

const SUMMARIES_RULE = "courses_summaries_before_leaving_draft";

function saveFailure(error: { code?: string; message?: string }): CourseSaveResult {
  if (error.code === PG.unique) return { ok: false, reason: "slug_taken" };
  if (error.code === PG.check && error.message?.includes(SUMMARIES_RULE)) {
    return { ok: false, reason: "needs_summaries" };
  }
  if (
    error.code === PG.check ||
    error.code === PG.notNull ||
    error.code === PG.foreignKey // the chosen area or level no longer exists
  ) {
    return { ok: false, reason: "invalid" };
  }
  return { ok: false, reason: "failed" };
}

function courseColumns(input: CourseInput) {
  if (!isSlug(input.slug) || !isUuid(input.areaId) || !isUuid(input.levelId)) return null;
  if (input.title.pt.trim() === "" || input.title.en.trim() === "") return null;
  if (!isIsoDate(input.startsOn) || input.location.trim() === "") return null;
  const hours = input.durationHours;
  if (hours !== null && !(Number.isFinite(hours) && hours > 0 && hours < 10_000)) return null;
  const max = input.maxRegistrations;
  if (
    max !== undefined &&
    max !== null &&
    !(Number.isInteger(max) && max >= 1 && max <= MAX_REGISTRATIONS_LIMIT)
  ) {
    return null;
  }
  const price = input.price;
  if (
    price !== undefined &&
    price !== null &&
    !(Number.isFinite(price) && price >= 0 && price <= PRICE_LIMIT)
  ) {
    return null;
  }
  return {
    slug: input.slug,
    area_id: input.areaId,
    level_id: input.levelId,
    title_pt: input.title.pt.trim(),
    title_en: input.title.en.trim(),
    summary_pt: blankToNull(input.summary.pt),
    summary_en: blankToNull(input.summary.en),
    description_pt: blankToNull(input.description.pt),
    description_en: blankToNull(input.description.en),
    duration_hours: hours === null ? null : Math.round(hours * 10) / 10,
    starts_on: input.startsOn,
    location: input.location.trim(),
    ...(max === undefined ? {} : { max_registrations: max }),
    ...(price === undefined
      ? {}
      : { price: price === null ? null : Math.round(price * 100) / 100 }),
  };
}

/**
 * A new course always starts as a draft, at the end of the list. `trainerId` is the trainer
 * creating it: they teach it, until someone says otherwise on the course's page.
 */
export async function createCourse(
  client: Client,
  input: CourseInput,
  trainerId?: string,
): Promise<CourseSaveResult> {
  const columns = courseColumns(input);
  if (!columns) return { ok: false, reason: "invalid" };

  const { data: last } = await client
    .from("courses")
    .select("sort_order")
    .order("sort_order", { ascending: false })
    .limit(1)
    .maybeSingle();

  const { data, error } = await client
    .from("courses")
    .insert({ ...columns, status: "draft", sort_order: nextSortOrder(last) })
    .select("id")
    .single();
  if (error || !data) return saveFailure(error ?? {});
  // The course exists either way: without this it only starts with no trainer of its own.
  if (trainerId) await setCourseTrainers(client, data.id, [trainerId]);
  return { ok: true, id: data.id };
}

/**
 * Saves a course's details. A course that is already public must keep both summaries: the
 * database refuses the change otherwise, reported here as "needs_summaries".
 */
export async function updateCourse(
  client: Client,
  id: string,
  input: CourseInput,
): Promise<CourseSaveResult> {
  const columns = courseColumns(input);
  if (!columns) return { ok: false, reason: "invalid" };
  if (!isUuid(id)) return { ok: false, reason: "not_found" };

  const { data, error } = await client
    .from("courses")
    .update(columns)
    .eq("id", id)
    .select("id")
    .maybeSingle();
  if (error) return saveFailure(error);
  return data ? { ok: true, id: data.id } : { ok: false, reason: "not_found" };
}

/**
 * draft:     only trainers see it
 * published: on the public site, open to its enrolled learners
 * unlisted:  off the public site, enrolled learners keep access
 */
export async function setCourseStatus(
  client: Client,
  id: string,
  status: CourseStatus,
): Promise<StatusResult> {
  if (!isUuid(id)) return "not_found";
  const { data, error } = await client
    .from("courses")
    .update({ status })
    .eq("id", id)
    .select("id")
    .maybeSingle();
  if (error) {
    return error.code === PG.check && error.message.includes(SUMMARIES_RULE)
      ? "needs_summaries"
      : "failed";
  }
  return data ? "ok" : "not_found";
}

export type CourseDeleteResult = "deleted" | "has_learners" | "not_found" | "failed";

/**
 * Deletes a course with its modules and materials, and removes their stored files. A course
 * with enrolled learners is kept: unlist it, or remove the learners first.
 */
export async function deleteCourse(client: Client, id: string): Promise<CourseDeleteResult> {
  if (!isUuid(id)) return "not_found";
  const { data, error } = await client.from("courses").delete().eq("id", id).select("id");
  if (error) return error.code === PG.foreignKey ? "has_learners" : "failed";
  if (data.length === 0) return "not_found";
  await drainStorageDeletions(client);
  return "deleted";
}

/** Moves a course one place up or down in the order the public site uses. */
export async function moveCourse(
  client: Client,
  id: string,
  direction: Direction,
): Promise<boolean> {
  const { data } = await client.from("courses").select("id").order("sort_order").order("slug");
  const order = moved(
    (data ?? []).map((row) => row.id),
    id,
    direction,
  );
  if (!order) return false;
  const { error } = await client.rpc("reorder_courses", { ordered_ids: order });
  return !error;
}

/**
 * Makes a course's trainers exactly the people given: adds the missing, removes the others.
 * Only trainers can teach, so anyone else in the list is left out. True when it was done;
 * false for a course that does not exist, and for a caller who is not a trainer.
 */
export async function setCourseTrainers(
  client: Client,
  courseId: string,
  userIds: string[],
): Promise<boolean> {
  if (!isUuid(courseId)) return false;
  const ids = new Set(userIds.filter(isUuid));

  const [course, trainers, current] = await Promise.all([
    client.from("courses").select("id").eq("id", courseId).maybeSingle(),
    client.from("profiles").select("id").eq("role", "trainer"),
    client.from("course_trainers").select("user_id").eq("course_id", courseId),
  ]);
  if (course.error || trainers.error || current.error || !course.data) return false;
  // A trainer sees every trainer, themselves to begin with. Whoever sees none is not one, and
  // would change nothing: better to say so than to answer that it was done.
  if (trainers.data.length === 0) return false;
  const wanted = new Set(trainers.data.map((row) => row.id).filter((id) => ids.has(id)));
  const existing = new Set(current.data.map((row) => row.user_id));

  const toAdd = [...wanted].filter((id) => !existing.has(id));
  const toRemove = [...existing].filter((id) => !wanted.has(id));

  if (toAdd.length > 0) {
    const { error } = await client.from("course_trainers").upsert(
      toAdd.map((user_id) => ({ course_id: courseId, user_id })),
      { onConflict: "course_id,user_id", ignoreDuplicates: true },
    );
    if (error) return false;
  }
  if (toRemove.length > 0) {
    const { error } = await client
      .from("course_trainers")
      .delete()
      .eq("course_id", courseId)
      .in("user_id", toRemove);
    if (error) return false;
  }
  return true;
}

/**
 * Makes a course's consultants exactly the people given: adds the missing, removes the others.
 * Only consultants can be given a course to review, so anyone else in the list is left out.
 * True when it was done; false for a course that does not exist, and for a caller who may not
 * (Row Level Security leaves that to a global trainer).
 */
export async function setCourseConsultants(
  client: Client,
  courseId: string,
  userIds: string[],
  givenBy: string,
): Promise<boolean> {
  if (!isUuid(courseId)) return false;
  const ids = new Set(userIds.filter(isUuid));

  const [course, consultants, current] = await Promise.all([
    client.from("courses").select("id").eq("id", courseId).maybeSingle(),
    client.from("profiles").select("id").eq("role", "consultant"),
    client.from("course_consultants").select("user_id").eq("course_id", courseId),
  ]);
  if (course.error || consultants.error || current.error || !course.data) return false;
  const wanted = new Set(consultants.data.map((row) => row.id).filter((id) => ids.has(id)));
  const existing = new Set(current.data.map((row) => row.user_id));

  const toAdd = [...wanted].filter((id) => !existing.has(id));
  const toRemove = [...existing].filter((id) => !wanted.has(id));

  if (toAdd.length > 0) {
    const { error } = await client.from("course_consultants").upsert(
      toAdd.map((user_id) => ({ course_id: courseId, user_id, created_by: givenBy })),
      { onConflict: "course_id,user_id", ignoreDuplicates: true },
    );
    if (error) return false;
  }
  if (toRemove.length > 0) {
    const { error } = await client
      .from("course_consultants")
      .delete()
      .eq("course_id", courseId)
      .in("user_id", toRemove);
    if (error) return false;
  }
  return true;
}
