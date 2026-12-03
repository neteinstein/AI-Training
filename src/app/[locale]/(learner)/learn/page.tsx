import { ArrowRight, EyeOff, MessagesSquare } from "lucide-react";
import type { Metadata } from "next";
import { getFormatter, getLocale, getTranslations } from "next-intl/server";
import { CourseCard } from "@/components/catalog/course-card";
import { AppHeader } from "@/components/layout/app-header";
import { ProgressBar } from "@/components/materials/progress-bar";
import { buttonClass } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { fetchCoursesWithNewAnswers } from "@/lib/dal/conversation-queries";
import {
  fetchCoursesToPreview,
  fetchLearnerAccess,
  fetchMyCourses,
  isPreviewer,
} from "@/lib/dal/learner-queries";
import { requireUser } from "@/lib/dal/session";
import { dayToDate } from "@/lib/dates";
import { routes } from "@/lib/routes";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Learn");
  return { title: t("title") };
}

export default async function LearnPage() {
  const locale = await getLocale();
  const user = await requireUser(locale);
  const t = await getTranslations("Learn");
  const supabase = await createSupabaseServerClient();
  // A trainer or a consultant: they look at courses rather than take them.
  const previewing = isPreviewer(user);
  const isConsultant = user.role === "consultant";
  const format = await getFormatter();
  // Two months after their last training day, a learner's access ends (the database decides).
  const access = previewing ? null : await fetchLearnerAccess(supabase, user.id);
  // Access only closes on a known day, so an ended access always has one.
  const endedOn = access && !access.isOpen ? access.endsOn : null;
  const hasEnded = endedOn !== null;
  const day = (value: string) =>
    format.dateTime(dayToDate(value), { dateStyle: "long", timeZone: "UTC" });
  const [courses, newAnswers] = hasEnded
    ? [[], new Set<string>()]
    : await Promise.all([
        // A trainer is enrolled in nothing: they come here to see the area as a learner would, so
        // they get the courses they run, each as a learner of it would see it. A consultant gets
        // the courses they were given to review.
        previewing
          ? fetchCoursesToPreview(supabase, user, locale)
          : fetchMyCourses(supabase, user.id, locale),
        // The courses whose trainers have answered since the learner last looked. (A trainer or
        // consultant has no conversation of their own.)
        previewing ? new Set<string>() : fetchCoursesWithNewAnswers(supabase, user.id),
      ]);

  return (
    <>
      <AppHeader user={user} className="max-w-5xl" />
      <main
        id="content"
        className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-6 px-4 py-6 sm:px-6 sm:py-10"
      >
        <div className="flex flex-col gap-1">
          <p className="text-muted-foreground">
            {t("greeting", { name: user.fullName || user.email })}
          </p>
          <h1 className="font-heading text-[1.75rem] leading-tight sm:text-4xl">
            {isConsultant ? t("reviewTitle") : t("title")}
          </h1>
        </div>

        {isConsultant && courses.length > 0 ? (
          <p className="text-muted-foreground max-w-[44em] text-[0.9375rem]">{t("reviewIntro")}</p>
        ) : null}

        {access?.isOpen && access.endsOn ? (
          <p className="text-muted-foreground text-[0.9375rem]">
            {t("accessUntil", { date: day(access.endsOn) })}
          </p>
        ) : null}

        {hasEnded ? (
          <div className="border-input flex flex-col items-start gap-3 rounded-2xl border-[1.5px] border-dashed p-6 sm:p-8">
            <h2 className="font-heading text-2xl leading-tight">{t("accessEndedTitle")}</h2>
            <p className="text-muted-foreground max-w-[34em]">
              {t("accessEndedText", { date: day(endedOn) })}
            </p>
            {access?.keptUntil ? (
              <p className="text-muted-foreground max-w-[34em]">
                {t("dataKeptUntil", { date: day(access.keptUntil) })}
              </p>
            ) : null}
            <Link href={routes.courses} className={buttonClass({ variant: "outline", size: "sm" })}>
              {t("browse")}
              <ArrowRight aria-hidden="true" />
            </Link>
          </div>
        ) : courses.length > 0 ? (
          <ul className="grid list-none grid-cols-[repeat(auto-fill,minmax(min(300px,100%),1fr))] gap-4 sm:gap-6">
            {courses.map((course) => (
              <li key={course.id} className="flex">
                <CourseCard
                  course={course}
                  href={routes.learnCourse(course.slug)}
                  headingLevel="h2"
                  className="w-full"
                  footer={
                    <>
                      {course.status === "draft" ? (
                        // Only a trainer or consultant gets here: no learner can open a draft.
                        <span className="bg-highlight-tint text-highlight-foreground inline-flex min-h-6.5 items-center gap-1.5 self-start rounded-full px-2.5 text-xs font-semibold">
                          <EyeOff aria-hidden="true" className="size-3.5" />
                          {t("draft")}
                        </span>
                      ) : null}
                      {newAnswers.has(course.id) ? (
                        <span className="bg-highlight-tint text-highlight-foreground inline-flex min-h-6.5 items-center gap-1.5 self-start rounded-full px-2.5 text-xs font-semibold">
                          <MessagesSquare aria-hidden="true" className="size-3.5" />
                          {t("newAnswer")}
                        </span>
                      ) : null}
                      {course.progress ? (
                        <ProgressBar
                          done={course.progress.done}
                          total={course.progress.total}
                          label={t("progress", course.progress)}
                        />
                      ) : null}
                    </>
                  }
                />
              </li>
            ))}
          </ul>
        ) : (
          <div className="border-input flex flex-col items-start gap-3 rounded-2xl border-[1.5px] border-dashed p-6 sm:p-8">
            <h2 className="font-heading text-2xl leading-tight">
              {isConsultant ? t("reviewEmptyTitle") : t("emptyTitle")}
            </h2>
            <p className="text-muted-foreground max-w-[34em]">
              {isConsultant ? t("reviewEmptyText") : t("emptyText")}
            </p>
            {access?.keptUntil ? (
              <p className="text-muted-foreground max-w-[34em]">
                {t("dataKeptUntilRemoved", { date: day(access.keptUntil) })}
              </p>
            ) : null}
            {/* A trainer goes to the back-office with the mode switch, in the header. */}
            {previewing ? null : (
              <Link
                href={routes.courses}
                className={buttonClass({ variant: "outline", size: "sm" })}
              >
                {t("browse")}
                <ArrowRight aria-hidden="true" />
              </Link>
            )}
          </div>
        )}
      </main>
    </>
  );
}
