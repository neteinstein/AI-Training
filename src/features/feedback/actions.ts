"use server";

import { refresh } from "next/cache";
import { getTranslations } from "next-intl/server";
import type { ActionState } from "@/lib/actions/state";
import { fieldErrors, text } from "@/lib/actions/validation";
import { requireUser } from "@/lib/dal/session";
import { localeFromForm } from "@/lib/i18n/action-locale";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { FEEDBACK_MAX } from "./constants";
import { deleteFeedback, leaveFeedback } from "./operations";
import { feedbackSchema } from "./schemas";

/**
 * A consultant's side of feedback. For anyone signed in; the database decides whether this
 * person is a consultant of this course, and whose feedback they may take back.
 */

/** A consultant writes about a course, or one of its materials. */
export async function sendFeedback(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const locale = localeFromForm(formData);
  const t = await getTranslations({ locale, namespace: "Feedback" });
  const tv = await getTranslations({ locale, namespace: "Validation" });
  const user = await requireUser(locale);

  const values = { body: text(formData, "body") };
  // Said before anything else: only a consultant writes feedback.
  if (user.role !== "consultant") return { status: "error", message: t("denied"), values };

  const parsed = feedbackSchema.safeParse(values);
  if (!parsed.success) {
    return {
      status: "error",
      fieldErrors: fieldErrors(parsed.error, tv, { max: FEEDBACK_MAX }),
      values,
    };
  }

  const supabase = await createSupabaseServerClient();
  const result = await leaveFeedback(
    supabase,
    text(formData, "course_id"),
    text(formData, "material_id") || null,
    parsed.data.body,
  );
  switch (result) {
    case "sent":
      // The feedback is now part of the page.
      refresh();
      return { status: "success", message: t("sent") };
    case "invalid":
      return {
        status: "error",
        fieldErrors: { body: tv("tooLong", { max: FEEDBACK_MAX }) },
        values,
      };
    case "not_found":
      return { status: "error", message: t("gone"), values };
    case "denied":
      return { status: "error", message: t("denied"), values };
    default:
      return { status: "error", message: t("failed"), values };
  }
}

/** A consultant takes back feedback they wrote, while nobody has dealt with it yet. */
export async function takeBackFeedback(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const locale = localeFromForm(formData);
  const t = await getTranslations({ locale, namespace: "Feedback" });
  await requireUser(locale);
  const supabase = await createSupabaseServerClient();
  const result = await deleteFeedback(supabase, text(formData, "id"));
  refresh();
  if (result === "deleted") return { status: "success", message: t("takenBack") };
  return { status: "error", message: t(result === "not_found" ? "cannotTakeBack" : "failed") };
}
