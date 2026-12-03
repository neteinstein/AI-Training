"use server";

import { refresh } from "next/cache";
import type { ActionState } from "@/lib/actions/state";
import { failed, succeeded, trainerAction } from "@/lib/actions/trainer";
import { text } from "@/lib/actions/validation";
import { deleteFeedback, resolveFeedback } from "./operations";

/** Form handlers for the trainers' side of feedback. Trainers only; the database decides which courses. */

/** Marks feedback as dealt with, or (with `resolved` "false") opens it again. */
export async function markFeedback(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const { supabase, t } = await trainerAction(formData);
  const resolved = text(formData, "resolved") !== "false";
  const done = await resolveFeedback(supabase, text(formData, "id"), resolved);
  refresh();
  // Not done: already so (another trainer was quicker), or gone. Either way, the page now says.
  if (!done) return failed(t("common.gone"));
  return succeeded(resolved ? t("feedback.resolvedNotice") : t("feedback.reopenedNotice"));
}

/** Deletes one piece of feedback. */
export async function removeFeedback(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const { supabase, t } = await trainerAction(formData);
  const result = await deleteFeedback(supabase, text(formData, "id"));
  refresh();
  switch (result) {
    case "deleted":
      return succeeded(t("feedback.deleted"));
    case "not_found":
      return failed(t("common.gone"));
    default:
      return failed(t("common.failed"));
  }
}
