"use client";

import { useTranslations } from "next-intl";
import { useActionState } from "react";
import { FormMessage } from "@/components/forms/form-message";
import { LocaleField } from "@/components/forms/locale-field";
import { SelectField } from "@/components/forms/select-field";
import { SubmitButton } from "@/components/forms/submit-button";
import { TextField } from "@/components/forms/text-field";
import { TextareaField } from "@/components/forms/textarea-field";
import { buttonClass } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { idleState } from "@/lib/actions/state";
import type { TrainerCompetitor } from "@/lib/dal/competitors";
import { routes } from "@/lib/routes";
import { saveCompetitor } from "./actions";
import {
  COMPETITOR_TEXT_MAX,
  competitorDeliveries,
  competitorSectors,
  competitorSources,
  competitorTextFields,
  coverageFields,
  coverageValues,
  type CompetitorSector,
} from "./constants";

/** Adds a competitor, or edits the one given. A new one starts in `defaultSector`. */
export function CompetitorForm({
  competitor,
  defaultSector = "health",
}: {
  competitor?: TrainerCompetitor;
  defaultSector?: CompetitorSector;
}) {
  const t = useTranslations("Trainer");
  const [state, formAction] = useActionState(saveCompetitor, idleState);
  const values = state.values;
  const errors = state.fieldErrors;
  const value = (name: string, saved: string | number | null | undefined) =>
    values?.[name] ?? (saved === null || saved === undefined ? "" : String(saved));

  return (
    <form action={formAction} noValidate className="flex flex-col gap-6">
      <LocaleField />
      {competitor ? <input type="hidden" name="id" value={competitor.id} /> : null}
      <FormMessage state={state} />

      <SelectField
        label={t("competitors.sector")}
        name="sector"
        defaultValue={value("sector", competitor?.sector ?? defaultSector)}
        error={errors?.sector}
        fieldClassName="max-w-md"
      >
        {competitorSectors.map((sector) => (
          <option key={sector} value={sector}>
            {t(`competitors.sectors.${sector}`)}
          </option>
        ))}
      </SelectField>
      <TextField
        label={t("competitors.provider")}
        name="provider"
        required
        maxLength={200}
        defaultValue={value("provider", competitor?.provider)}
        error={errors?.provider}
      />
      <TextField
        label={t("competitors.courseTitle")}
        name="title"
        required
        maxLength={300}
        defaultValue={value("title", competitor?.title)}
        error={errors?.title}
      />
      <TextField
        label={t("competitors.url")}
        name="url"
        type="url"
        inputMode="url"
        hint={t("common.optional")}
        help={t("competitors.urlHelp")}
        maxLength={2000}
        autoCapitalize="none"
        spellCheck={false}
        defaultValue={value("url", competitor?.url)}
        error={errors?.url}
      />

      <div className="grid gap-6 sm:grid-cols-3">
        <SelectField
          label={t("competitors.source")}
          name="source"
          defaultValue={value("source", competitor?.source ?? "page")}
          error={errors?.source}
          fieldClassName="sm:col-span-3"
        >
          {competitorSources.map((source) => (
            <option key={source} value={source}>
              {t(`competitors.sources.${source}`)}
            </option>
          ))}
        </SelectField>
        <TextField
          label={t("competitors.checkedOn")}
          name="checked_on"
          type="date"
          hint={t("common.optional")}
          help={t("competitors.checkedOnHelp")}
          defaultValue={value("checked_on", competitor?.checkedOn)}
          error={errors?.checked_on}
        />
        <TextField
          label={t("competitors.hours")}
          name="hours"
          inputMode="decimal"
          hint={t("common.optional")}
          help={t("competitors.hoursHelp")}
          maxLength={6}
          defaultValue={value("hours", competitor?.hours)}
          error={errors?.hours}
          fieldClassName="sm:col-span-2"
        />
      </div>

      <div className="grid gap-6 sm:grid-cols-3">
        <SelectField
          label={t("competitors.delivery")}
          name="delivery"
          defaultValue={value("delivery", competitor?.delivery)}
          error={errors?.delivery}
        >
          <option value="">{t("competitors.deliveries.notStated")}</option>
          {competitorDeliveries.map((delivery) => (
            <option key={delivery} value={delivery}>
              {t(`competitors.deliveries.${delivery}`)}
            </option>
          ))}
        </SelectField>
        <TextField
          label={t("competitors.location")}
          name="location"
          hint={t("common.optional")}
          help={t("competitors.locationHelp")}
          maxLength={COMPETITOR_TEXT_MAX}
          defaultValue={value("location", competitor?.location)}
          error={errors?.location}
          fieldClassName="sm:col-span-2"
        />
      </div>

      <fieldset className="flex flex-col gap-5">
        <legend className="font-heading mb-1 text-xl">{t("competitors.detailsTitle")}</legend>
        <p className="text-muted-foreground -mt-2 text-sm">{t("competitors.detailsHelp")}</p>
        {competitorTextFields.map((name) => (
          <TextareaField
            key={name}
            label={t(`competitors.fields.${name}`)}
            name={name}
            hint={t("common.optional")}
            rows={2}
            maxLength={COMPETITOR_TEXT_MAX}
            defaultValue={value(name, competitor?.text[name])}
            error={errors?.[name]}
          />
        ))}
      </fieldset>

      <fieldset className="flex flex-col gap-5">
        <legend className="font-heading mb-1 text-xl">{t("competitors.coverageTitle")}</legend>
        <p className="text-muted-foreground -mt-2 text-sm">{t("competitors.coverageHelp")}</p>
        <div className="grid gap-5 sm:grid-cols-2">
          {coverageFields.map((name) => (
            <SelectField
              key={name}
              label={t(`competitors.coverage.${name}`)}
              name={name}
              defaultValue={value(name, competitor?.coverage[name])}
              error={errors?.[name]}
            >
              <option value="">{t("competitors.coverageValues.notStated")}</option>
              {coverageValues.map((option) => (
                <option key={option} value={option}>
                  {t(`competitors.coverageValues.${option}`)}
                </option>
              ))}
            </SelectField>
          ))}
        </div>
      </fieldset>

      <div className="flex flex-wrap gap-3">
        <SubmitButton className="max-sm:w-full">
          {competitor ? t("common.save") : t("common.create")}
        </SubmitButton>
        <Link
          href={competitor ? routes.trainerCompetitor(competitor.id) : routes.trainerCompetitors}
          className={buttonClass({ variant: "ghost", className: "max-sm:w-full" })}
        >
          {t("common.cancel")}
        </Link>
      </div>
    </form>
  );
}
