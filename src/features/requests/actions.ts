"use server";

import { getTranslations } from "next-intl/server";
import type { z } from "zod";
import type { ActionState } from "@/lib/actions/state";
import { checked, fieldErrors, fields, text } from "@/lib/actions/validation";
import { localeFromForm } from "@/lib/i18n/action-locale";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { type InfoRequestInput, submitInfoRequest, submitRegistration } from "./operations";
import {
  infoRequestFields,
  infoRequestSchema,
  interestFields,
  interestSchema,
  registrationFields,
  registrationSchema,
  TRAP_FIELD,
} from "./schemas";

/**
 * The public forms that reach the trainers: "request information", "register your interest"
 * on a field with no course yet, and registering for a course. Visitors cannot write to the
 * database themselves: this validates the form, applies the limits, and stores it with the
 * secret key.
 */

async function storeRequest(
  formData: FormData,
  names: readonly string[],
  schema: z.ZodType<InfoRequestInput>,
): Promise<ActionState> {
  const locale = localeFromForm(formData);
  const t = await getTranslations({ locale, namespace: "Request" });
  const tv = await getTranslations({ locale, namespace: "Validation" });

  // A filled trap field means a program, not a person. Answer as if all went well.
  if (text(formData, TRAP_FIELD) !== "") return { status: "success" };

  const consent = checked(formData, "consent");
  const values = { ...fields(formData, names), consent: consent ? "on" : "" };

  const parsed = schema.safeParse({ ...values, locale, consent });
  if (!parsed.success) {
    return {
      status: "error",
      message: t("checkFields"),
      fieldErrors: fieldErrors(parsed.error, tv),
      values,
    };
  }

  const result = await submitInfoRequest(createSupabaseAdminClient(), parsed.data);
  if (result === "rate_limited") return { status: "error", message: t("tooMany"), values };
  if (result === "failed") return { status: "error", message: t("failed"), values };
  return { status: "success" };
}

export async function sendInfoRequest(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  return storeRequest(formData, infoRequestFields, infoRequestSchema);
}

export async function sendInterest(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  return storeRequest(formData, interestFields, interestSchema);
}

/** Registering for a course. The database turns it away once every place is taken. */
export async function sendRegistration(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const locale = localeFromForm(formData);
  const t = await getTranslations({ locale, namespace: "Register" });
  const tv = await getTranslations({ locale, namespace: "Validation" });

  // A filled trap field means a program, not a person. Answer as if all went well.
  if (text(formData, TRAP_FIELD) !== "") return { status: "success" };

  const consent = checked(formData, "consent");
  const values = { ...fields(formData, registrationFields), consent: consent ? "on" : "" };

  const parsed = registrationSchema.safeParse({ ...values, locale, consent });
  if (!parsed.success) {
    return {
      status: "error",
      message: t("checkFields"),
      fieldErrors: fieldErrors(parsed.error, tv),
      values,
    };
  }

  const result = await submitRegistration(createSupabaseAdminClient(), parsed.data);
  if (result === "stored") return { status: "success" };
  const message = {
    rate_limited: t("tooMany"),
    failed: t("failed"),
    full: t("full"),
    closed: t("closed"),
  }[result];
  return { status: "error", message, values };
}
