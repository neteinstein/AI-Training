"use server";

import { refresh } from "next/cache";
import { redirect } from "@/i18n/navigation";
import type { ActionState } from "@/lib/actions/state";
import { failed, leaveNotice, trainerAction } from "@/lib/actions/trainer";
import { fieldErrors, fields, text } from "@/lib/actions/validation";
import { routes } from "@/lib/routes";
import { createCompetitor, deleteCompetitor, updateCompetitor } from "./operations";
import { competitorFields, competitorSchema } from "./schemas";

/** Creates a competitor, or saves the one whose id the form sends. */
export async function saveCompetitor(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const { locale, supabase, t, tv } = await trainerAction(formData, { global: true });
  const id = text(formData, "id");
  const values: Record<string, string> = fields(formData, competitorFields);

  const parsed = competitorSchema.safeParse(values);
  if (!parsed.success) {
    return failed(t("common.checkFields"), { fieldErrors: fieldErrors(parsed.error, tv), values });
  }

  const result = id
    ? await updateCompetitor(supabase, id, parsed.data)
    : await createCompetitor(supabase, parsed.data);
  if (!result.ok) {
    switch (result.reason) {
      case "invalid":
        return failed(t("common.checkFields"), { values });
      case "not_found":
        return failed(t("common.gone"), { values });
      default:
        return failed(t("common.failed"), { values });
    }
  }

  await leaveNotice(id ? t("common.saved") : t("competitors.created"));
  return redirect({ href: routes.trainerCompetitor(result.id), locale });
}

export async function removeCompetitor(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const { locale, supabase, t } = await trainerAction(formData, { global: true });
  const result = await deleteCompetitor(supabase, text(formData, "id"));
  switch (result) {
    case "deleted":
      // Deleting happens on the course's own page, which is gone now: back to the list.
      await leaveNotice(t("competitors.deleted"));
      return redirect({ href: routes.trainerCompetitors, locale });
    case "not_found":
      refresh();
      return failed(t("common.gone"));
    default:
      return failed(t("common.failed"));
  }
}
