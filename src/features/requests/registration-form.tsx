"use client";

import { CircleCheck } from "lucide-react";
import { useTranslations } from "next-intl";
import { useActionState } from "react";
import { CheckboxField } from "@/components/forms/checkbox-field";
import { FormMessage } from "@/components/forms/form-message";
import { LocaleField } from "@/components/forms/locale-field";
import { SubmitButton } from "@/components/forms/submit-button";
import { TextField } from "@/components/forms/text-field";
import { buttonClass } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { idleState } from "@/lib/actions/state";
import { routes } from "@/lib/routes";
import { sendRegistration } from "./actions";
import { PHONE_MAX, TRAP_FIELD } from "./constants";

/**
 * Registering for one course: name, date of birth, email, phone and, optionally, school. A
 * trainer gets back to the person afterwards to confirm the place.
 */
export function RegistrationForm({
  courseId,
  courseSlug,
  today,
}: {
  courseId: string;
  courseSlug: string;
  /** The latest date of birth the form takes (YYYY-MM-DD), so the date picker stops there. */
  today: string;
}) {
  const t = useTranslations("Register");
  const [state, formAction] = useActionState(sendRegistration, idleState);

  if (state.status === "success") {
    return (
      <div
        role="status"
        className="border-border bg-card flex flex-col items-start gap-4 rounded-2xl border p-8"
      >
        <span className="bg-accent text-accent-foreground flex size-12 items-center justify-center rounded-full">
          <CircleCheck aria-hidden="true" className="size-6" />
        </span>
        <h2 className="font-heading text-2xl leading-tight">{t("sentTitle")}</h2>
        <p className="text-muted-foreground">{t("sentText")}</p>
        <Link
          href={routes.course(courseSlug)}
          className={buttonClass({ variant: "outline", size: "sm" })}
        >
          {t("backToCourse")}
        </Link>
      </div>
    );
  }

  const optional = t("optional");
  return (
    <form
      action={formAction}
      noValidate
      aria-label={t("formLabel")}
      className="border-border bg-card relative flex flex-col gap-5 rounded-2xl border p-6 sm:p-8"
    >
      <LocaleField />
      <input type="hidden" name="course_id" value={courseId} />
      <FormMessage state={state} />
      <TextField
        label={t("name")}
        name="name"
        autoComplete="name"
        required
        maxLength={200}
        defaultValue={state.values?.name}
        error={state.fieldErrors?.name}
      />
      <div className="grid gap-5 sm:grid-cols-2">
        <TextField
          label={t("birthDate")}
          name="birth_date"
          type="date"
          autoComplete="bday"
          required
          min="1900-01-01"
          max={today}
          defaultValue={state.values?.birth_date}
          error={state.fieldErrors?.birth_date}
        />
        <TextField
          label={t("phone")}
          name="phone"
          type="tel"
          autoComplete="tel"
          inputMode="tel"
          required
          maxLength={PHONE_MAX}
          defaultValue={state.values?.phone}
          error={state.fieldErrors?.phone}
        />
      </div>
      <TextField
        label={t("email")}
        name="email"
        type="email"
        autoComplete="email"
        inputMode="email"
        autoCapitalize="none"
        spellCheck={false}
        required
        defaultValue={state.values?.email}
        error={state.fieldErrors?.email}
      />
      <TextField
        label={t("school")}
        hint={optional}
        name="school"
        autoComplete="organization"
        maxLength={200}
        defaultValue={state.values?.school}
        error={state.fieldErrors?.school}
      />
      {/* A trap for programs that fill in every field. People never see or reach it. */}
      <div aria-hidden="true" className="absolute -left-[9999px] size-px overflow-hidden">
        <label>
          {t("trap")}
          <input type="text" name={TRAP_FIELD} tabIndex={-1} autoComplete="off" />
        </label>
      </div>
      <CheckboxField
        name="consent"
        required
        defaultChecked={state.values?.consent === "on"}
        error={state.fieldErrors?.consent}
      >
        {t.rich("consent", {
          link: (chunks) => (
            <Link href={routes.privacy} className="text-primary hover:text-primary-hover underline">
              {chunks}
            </Link>
          ),
        })}
      </CheckboxField>
      <SubmitButton className="self-start max-sm:w-full">{t("submit")}</SubmitButton>
    </form>
  );
}
