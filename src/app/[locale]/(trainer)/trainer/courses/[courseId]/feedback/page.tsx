import { CircleCheck, RotateCcw, Trash2 } from "lucide-react";
import type { Metadata } from "next";
import { getFormatter, getLocale, getTranslations } from "next-intl/server";
import { ActionButton } from "@/components/trainer/action-button";
import { Chip } from "@/components/trainer/chips";
import { CourseFrame } from "@/components/trainer/course-frame";
import { EmptyState } from "@/components/trainer/rows";
import { markFeedback, removeFeedback } from "@/features/feedback/trainer-actions";
import { Link } from "@/i18n/navigation";
import { fetchCourseFeedback } from "@/lib/dal/feedback-queries";
import { isGlobalTrainer, requireTrainer } from "@/lib/dal/session";
import { getTrainerCourse } from "@/lib/dal/trainer";
import { routes } from "@/lib/routes";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";

type Props = PageProps<"/[locale]/trainer/courses/[courseId]/feedback">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { courseId } = await params;
  const locale = await getLocale();
  await requireTrainer(locale);
  const t = await getTranslations("Trainer.feedback");
  const course = await getTrainerCourse(courseId);
  return { title: course ? `${t("title")}: ${course.title[locale]}` : undefined };
}

/**
 * What the course's consultants wrote about its content: what is still open, or everything.
 * Each piece says what it is about, who wrote it and when, and can be marked as dealt with.
 */
export default async function CourseFeedbackPage({ params, searchParams }: Props) {
  const { courseId } = await params;
  const asked = await searchParams;
  const locale = await getLocale();
  const user = await requireTrainer(locale);
  const all = asked.show === "all";
  const [t, format, items] = await Promise.all([
    getTranslations("Trainer"),
    getFormatter(),
    fetchCourseFeedback(await createSupabaseServerClient(), courseId, locale, { all }),
  ]);
  const filters = [
    { href: routes.trainerCourseFeedback(courseId), label: t("feedback.showOpen"), current: !all },
    {
      href: routes.trainerCourseFeedback(courseId, "all"),
      label: t("feedback.showAll"),
      current: all,
    },
  ];

  return (
    <CourseFrame courseId={courseId} tab="feedback">
      <div className="flex flex-col gap-3">
        <p className="text-muted-foreground max-w-[46em]">
          {t("feedback.lead")}{" "}
          {isGlobalTrainer(user) ? (
            <Link href={routes.trainerCourse(courseId)} className="font-semibold">
              {t("feedback.whoReviews")}
            </Link>
          ) : null}
        </p>
        <nav aria-label={t("feedback.filter")} className="flex flex-wrap items-center gap-2">
          {filters.map((filter) => (
            <Link
              key={filter.href}
              href={filter.href}
              aria-current={filter.current ? "true" : undefined}
              className={cn(
                "inline-flex min-h-11 items-center rounded-full border px-3.5 text-sm font-semibold no-underline transition-colors",
                filter.current
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-input bg-card text-foreground hover:bg-muted",
              )}
            >
              {filter.label}
            </Link>
          ))}
        </nav>
      </div>

      {items.length === 0 ? (
        <EmptyState>{all ? t("feedback.emptyAll") : t("feedback.empty")}</EmptyState>
      ) : (
        <ol
          aria-label={t("feedback.listLabel")}
          className="border-border bg-card flex list-none flex-col overflow-hidden rounded-2xl border"
        >
          {items.map((item) => {
            const about = item.material ? item.material.title : t("feedback.aboutCourse");
            return (
              <li
                key={item.id}
                className="border-muted flex flex-col gap-2 px-5 py-4 not-first:border-t"
              >
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
                  {item.material ? (
                    <Link
                      href={routes.trainerMaterial(courseId, item.material.id)}
                      className="text-foreground font-semibold break-words no-underline hover:underline"
                    >
                      {item.material.title}
                    </Link>
                  ) : (
                    <span className="font-semibold">{about}</span>
                  )}
                  {item.resolvedAt ? (
                    <Chip tone="good">{t("feedback.resolved")}</Chip>
                  ) : (
                    <Chip tone="attention">{t("feedback.open")}</Chip>
                  )}
                </div>
                <p className="text-muted-foreground text-[0.8125rem]">
                  {t("feedback.byline", {
                    name: item.author?.name ?? t("feedback.removedAccount"),
                    date: format.dateTime(new Date(item.createdAt), {
                      dateStyle: "medium",
                      timeStyle: "short",
                    }),
                  })}
                  {item.resolvedAt
                    ? ` · ${t("feedback.resolvedOn", {
                        date: format.dateTime(new Date(item.resolvedAt), { dateStyle: "medium" }),
                        name: item.resolvedBy ?? "—",
                      })}`
                    : null}
                </p>
                <p className="max-w-[60em] text-[0.9375rem] leading-[1.55] break-words whitespace-pre-wrap">
                  {item.body}
                </p>
                <div className="-ml-3 flex flex-wrap items-center gap-1">
                  <ActionButton
                    action={markFeedback}
                    fields={{ id: item.id, resolved: item.resolvedAt ? "false" : "true" }}
                    look="text"
                  >
                    {item.resolvedAt ? (
                      <RotateCcw aria-hidden="true" className="size-[18px]" />
                    ) : (
                      <CircleCheck aria-hidden="true" className="size-[18px]" />
                    )}
                    {item.resolvedAt ? t("feedback.reopen") : t("feedback.markResolved")}
                  </ActionButton>
                  <ActionButton
                    action={removeFeedback}
                    fields={{ id: item.id }}
                    look="danger"
                    confirm={{
                      title: t("feedback.deleteTitle"),
                      text: t("feedback.deleteText", { about }),
                      confirmLabel: t("common.confirmDelete"),
                      cancelLabel: t("common.cancel"),
                    }}
                  >
                    <Trash2 aria-hidden="true" className="size-[18px]" />
                    {t("common.delete")}
                  </ActionButton>
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </CourseFrame>
  );
}
