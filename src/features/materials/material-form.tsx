"use client";

import { LockKeyhole } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useActionState, useRef } from "react";
import { BilingualField } from "@/components/forms/bilingual-field";
import { CheckboxField } from "@/components/forms/checkbox-field";
import { FormMessage } from "@/components/forms/form-message";
import { LanguageTabs } from "@/components/forms/language-tabs";
import { LocaleField } from "@/components/forms/locale-field";
import { SelectField } from "@/components/forms/select-field";
import { SubmitButton } from "@/components/forms/submit-button";
import { buttonClass } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { idleState } from "@/lib/actions/state";
import { QuizEditor } from "@/features/quizzes/quiz-editor";
import type { EditableQuestion } from "@/lib/dal/quiz-queries";
import type { EditableMaterial } from "@/lib/dal/trainer-queries";
import type { MaterialKind } from "@/lib/dal/types";
import { routes } from "@/lib/routes";
import { saveMaterial } from "./actions";
import { BodyField } from "./body-field";
import { TITLE_MAX } from "./constants";
import { UploadField } from "./upload-field";

/** Adds a material of one kind to a module, or edits an existing material. */
export function MaterialForm({
  courseId,
  kind,
  moduleId,
  material,
  currentFiles,
  editions = [],
  editionId = null,
  viewEdition = null,
  questions = [],
}: {
  courseId: string;
  kind: MaterialKind;
  /** For a new material: the module it goes into. */
  moduleId?: string;
  /** For editing. */
  material?: EditableMaterial;
  /** For editing a file: what each language's version is now. */
  currentFiles?: Partial<
    Record<"pt" | "en", { name: string; details: string; downloadHref: string }>
  >;
  /** The course's editions, each already written out as one line. */
  editions?: Array<{ id: string; label: string }>;
  /** For a new material: the edition it is meant for, when it is not for all of them. */
  editionId?: string | null;
  /** The edition whose view of the content the form was opened from, to go back to it. */
  viewEdition?: string | null;
  /** For editing a quiz: its questions, with the answer key. */
  questions?: EditableQuestion[];
}) {
  const t = useTranslations("Trainer");
  const locale = useLocale();
  const form = useRef<HTMLFormElement>(null);
  const [state, formAction] = useActionState(saveMaterial, idleState);
  const values = state.values;
  const errors = state.fieldErrors;
  const languages = { pt: t("common.portuguese"), en: t("common.english") };
  const backHref = material
    ? routes.trainerCourseModule(courseId, material.moduleId, viewEdition)
    : moduleId
      ? routes.trainerCourseModule(courseId, moduleId, viewEdition)
      : routes.trainerCourseContent(courseId, viewEdition);
  const shownTo = material ? material.editionId : editionId;
  // Only worth asking when there is a choice, or when the material already belongs to one.
  const asksEdition = editions.length > 1 || Boolean(shownTo);

  /** A file's name, without its extension, is a fair first title. */
  function proposeTitle(fileName: string) {
    const fields = form.current?.elements;
    const pt = fields?.namedItem("title_pt");
    const en = fields?.namedItem("title_en");
    if (!(pt instanceof HTMLInputElement) || !(en instanceof HTMLInputElement)) return;
    if (pt.value.trim() !== "" || en.value.trim() !== "") return;
    (locale === "en" ? en : pt).value = fileName
      .replace(/\.[A-Za-z0-9]{1,8}$/, "")
      .slice(0, TITLE_MAX);
  }

  return (
    <form ref={form} action={formAction} noValidate className="flex flex-col gap-6">
      <LocaleField />
      <input type="hidden" name="kind" value={kind} />
      {material ? (
        <input type="hidden" name="id" value={material.id} />
      ) : (
        <input type="hidden" name="module_id" value={moduleId ?? ""} />
      )}
      {viewEdition ? <input type="hidden" name="view" value={viewEdition} /> : null}
      <FormMessage state={state} />

      {kind === "file" ? (
        <fieldset className="flex min-w-0 flex-col gap-4">
          <legend className="sr-only">{t("content.file.label")}</legend>
          {(["pt", "en"] as const).map((language) => {
            const current = currentFiles?.[language];
            const other = currentFiles?.[language === "pt" ? "en" : "pt"];
            return (
              <UploadField
                key={language}
                language={language}
                languageName={languages[language]}
                moduleId={moduleId}
                materialId={material?.id}
                current={current}
                error={errors?.[`file_${language}`]}
                onChosen={proposeTitle}
              >
                {/* A version can go, as long as the other one stays. */}
                {current && other ? (
                  <CheckboxField name={`remove_file_${language}`}>
                    {t("content.file.removeVersion", { language: languages[language] })}
                  </CheckboxField>
                ) : null}
              </UploadField>
            );
          })}
          <p className="text-muted-foreground text-sm">{t("content.file.oneLanguage")}</p>
        </fieldset>
      ) : null}

      <LanguageTabs
        label={t("common.editingLanguage")}
        languages={languages}
        errorSuffix={t("common.hasErrors")}
        initial={locale === "en" ? "en" : "pt"}
        errors={errors}
      >
        {kind === "video" || kind === "embed" || kind === "link" ? (
          <BilingualField
            label={t(`content.url.${kind}`)}
            name="url"
            languages={languages}
            help={`${t(`content.urlHelp.${kind}`)} ${t("content.urlOneLanguage")}`}
            maxLength={2000}
            inputProps={{
              type: "url",
              inputMode: "url",
              autoComplete: "off",
              autoCapitalize: "none",
              spellCheck: false,
              placeholder: "https://",
            }}
            defaultValues={{
              pt: values?.url_pt ?? material?.urls.pt,
              en: values?.url_en ?? material?.urls.en,
            }}
            errors={{ pt: errors?.url_pt, en: errors?.url_en }}
          />
        ) : null}
        <BilingualField
          label={t("content.title")}
          name="title"
          languages={languages}
          help={t("content.oneLanguage")}
          maxLength={TITLE_MAX}
          defaultValues={{
            pt: values?.title_pt ?? material?.title.pt,
            en: values?.title_en ?? material?.title.en,
          }}
          errors={{ pt: errors?.title_pt, en: errors?.title_en }}
        />
        {kind === "page" ? (
          <BodyField
            languages={languages}
            defaults={{
              pt: values?.body_pt ?? material?.body.pt ?? "",
              en: values?.body_en ?? material?.body.en ?? "",
            }}
            errors={{ pt: errors?.body_pt, en: errors?.body_en }}
          />
        ) : null}
        <BilingualField
          label={t("content.description")}
          name="description"
          languages={languages}
          hint={t("common.optional")}
          help={t("content.descriptionHelp")}
          multiline
          rows={2}
          maxLength={1000}
          defaultValues={{
            pt: values?.description_pt ?? material?.description.pt,
            en: values?.description_en ?? material?.description.en,
          }}
          errors={{ pt: errors?.description_pt, en: errors?.description_en }}
        />
        {kind === "quiz" ? (
          <QuizEditor initial={questions} languages={languages} errors={errors} />
        ) : null}
      </LanguageTabs>

      {asksEdition ? (
        <SelectField
          label={t("content.shownTo")}
          name="edition_id"
          help={t("content.shownToHelp")}
          defaultValue={values?.edition_id ?? shownTo ?? ""}
          error={errors?.edition_id}
          fieldClassName="max-w-md"
        >
          <option value="">{t("content.allEditions")}</option>
          {editions.map((edition) => (
            <option key={edition.id} value={edition.id}>
              {edition.label}
            </option>
          ))}
        </SelectField>
      ) : (
        <input type="hidden" name="edition_id" value="" />
      )}

      <div className="flex flex-col">
        <CheckboxField
          name="is_published"
          defaultChecked={values ? values.is_published === "on" : (material?.isPublished ?? true)}
        >
          <span className="text-foreground text-base font-semibold">
            {t("content.visibleLabel")}
          </span>
          <span className="block">{t("content.visibleHelp")}</span>
        </CheckboxField>
      </div>

      {/* Amber, like the row it becomes in the course: hard to tick by mistake, or to miss. */}
      <div className="border-trainer-border bg-trainer-tint rounded-xl border-2 border-l-[6px] px-4 py-3">
        <CheckboxField
          name="trainer_only"
          defaultChecked={values ? values.trainer_only === "on" : (material?.trainerOnly ?? false)}
        >
          <span className="text-trainer flex items-center gap-1.5 text-base font-semibold">
            <LockKeyhole aria-hidden="true" className="size-4" />
            {t("content.trainerOnlyLabel")}
          </span>
          <span className="text-foreground block">{t("content.trainerOnlyHelp")}</span>
        </CheckboxField>
      </div>

      <div className="flex flex-wrap gap-3">
        <SubmitButton className="max-sm:w-full">
          {material ? t("common.save") : t("common.create")}
        </SubmitButton>
        <Link
          href={backHref}
          className={buttonClass({ variant: "ghost", className: "max-sm:w-full" })}
        >
          {t("common.cancel")}
        </Link>
      </div>
    </form>
  );
}
