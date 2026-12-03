"use client";

import { useTranslations } from "next-intl";
import { LocaleField } from "@/components/forms/locale-field";
import { SubmitButton } from "@/components/forms/submit-button";
import { Chip } from "@/components/trainer/chips";
import { useNoticeAction } from "@/components/trainer/use-notice-action";
import type { ConsultantOption } from "@/lib/dal/trainer-queries";
import { saveCourseConsultants } from "./actions";

/** Who reviews a course: every consultant with a tick box. Tick, untick, save. */
export function CourseConsultantsForm({
  courseId,
  consultants,
}: {
  courseId: string;
  /** Every consultant, each saying whether they review this course now. */
  consultants: ConsultantOption[];
}) {
  const t = useTranslations("Trainer");
  const [formAction] = useNoticeAction(saveCourseConsultants);
  const consulting = consultants
    .filter((consultant) => consultant.consults)
    .map((consultant) => consultant.id);

  return (
    <form action={formAction} className="flex flex-col gap-3">
      <LocaleField />
      <input type="hidden" name="course_id" value={courseId} />
      <fieldset className="flex min-w-0 flex-col">
        <legend className="sr-only">{t("courses.consultantsLegend")}</legend>
        <ul
          // Shown again from what the database holds after each save.
          key={consulting.join(",")}
          className="border-border bg-card flex max-h-[26rem] list-none flex-col overflow-y-auto rounded-xl border"
        >
          {consultants.map((consultant) => (
            <li key={consultant.id} className="border-muted not-first:border-t">
              <label className="hover:bg-muted flex min-h-12 cursor-pointer items-center gap-3 px-4 py-2">
                <input
                  type="checkbox"
                  name="consultant_ids"
                  value={consultant.id}
                  defaultChecked={consultant.consults}
                  className="accent-primary size-5 flex-none"
                />
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="font-medium break-words">
                    {consultant.fullName || consultant.email}
                  </span>
                  {consultant.fullName ? (
                    <span className="text-muted-foreground text-[0.8125rem] wrap-anywhere">
                      {consultant.email}
                    </span>
                  ) : null}
                </span>
                {consultant.isPending ? <Chip tone="attention">{t("users.pending")}</Chip> : null}
              </label>
            </li>
          ))}
        </ul>
      </fieldset>
      <SubmitButton size="sm" className="self-start max-sm:w-full">
        {t("courses.saveConsultants")}
      </SubmitButton>
    </form>
  );
}
