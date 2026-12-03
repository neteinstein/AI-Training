import { PG } from "@/lib/dal/mutations";
import type { Client } from "@/lib/dal/types";
import { isUuid } from "@/lib/ids";

/**
 * Feedback on a course's content: what its consultants write, and what its trainers do with
 * it. Written and resolved only through database functions, which check who is calling.
 */

/**
 * sent:      the feedback is in
 * not_found: no such course or material, or not one the caller consults
 * invalid:   empty, or too long
 * denied:    the caller is not a consultant
 */
export type FeedbackResult = "sent" | "not_found" | "invalid" | "denied" | "failed";

/**
 * A consultant writes about a course they consult: the whole of it, or with `materialId` one
 * of its materials.
 */
export async function leaveFeedback(
  client: Client,
  courseId: string,
  materialId: string | null,
  body: string,
): Promise<FeedbackResult> {
  if (!isUuid(courseId) || (materialId !== null && !isUuid(materialId))) return "not_found";
  const { error } = await client.rpc("leave_course_feedback", {
    target_course_id: courseId,
    message: body,
    ...(materialId ? { target_material_id: materialId } : {}),
  });
  if (!error) return "sent";
  if (error.code === PG.noData) return "not_found";
  if (error.code === PG.check) return "invalid";
  if (error.code === PG.denied) return "denied";
  return "failed";
}

/**
 * A trainer of the course marks feedback as dealt with, or opens it again. True when it
 * changed; false when it was already so, or is not theirs to change.
 */
export async function resolveFeedback(
  client: Client,
  feedbackId: string,
  resolved: boolean,
): Promise<boolean> {
  if (!isUuid(feedbackId)) return false;
  const { data, error } = await client.rpc("resolve_course_feedback", {
    target_feedback_id: feedbackId,
    resolved,
  });
  return !error && data === true;
}

export type FeedbackDeleteResult = "deleted" | "not_found" | "failed";

/**
 * Deletes one piece of feedback. Row Level Security decides who may: the trainers of the
 * course, and its author while it is still open.
 */
export async function deleteFeedback(
  client: Client,
  feedbackId: string,
): Promise<FeedbackDeleteResult> {
  if (!isUuid(feedbackId)) return "not_found";
  const { data, error } = await client
    .from("course_feedback")
    .delete()
    .eq("id", feedbackId)
    .select("id");
  if (error) return "failed";
  return data.length > 0 ? "deleted" : "not_found";
}
