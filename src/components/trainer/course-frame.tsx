import { ExternalLink } from "lucide-react";
import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import type { ReactNode } from "react";
import { AreaChip } from "@/components/catalog/area-chip";
import { LevelGlyph } from "@/components/catalog/level-glyph";
import { StatusControl } from "@/features/courses/status-control";
import { Link } from "@/i18n/navigation";
import { countOpenFeedback } from "@/lib/dal/feedback-queries";
import { requireTrainer } from "@/lib/dal/session";
import { getTrainerAreas, getTrainerCourse, getTrainerLevels } from "@/lib/dal/trainer";
import { routes } from "@/lib/routes";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { PageFrame, TabLinks, type Crumb } from "./page-frame";

const barLink =
  "text-primary hover:text-primary-hover inline-flex min-h-11 items-center gap-2 font-semibold no-underline";

/**
 * The top of every page of one course: where you are, its name, area, level and status, and
 * the tabs. Pages under a tab (a material's form, say) add their own trail with `trail`.
 */
export async function CourseFrame({
  courseId,
  tab,
  trail = [],
  narrow,
  previewEdition,
  previewMaterial,
  children,
}: {
  courseId: string;
  tab: "details" | "content" | "editions" | "learners" | "feedback";
  /** Steps after the course in the breadcrumb, e.g. the module being edited. */
  trail?: Crumb[];
  narrow?: boolean;
  /** The edition being looked at: trainee mode then shows what that edition sees. */
  previewEdition?: string | null;
  /** The material being edited: trainee mode then opens it, as a learner sees it. */
  previewMaterial?: string;
  children: ReactNode;
}) {
  const locale = await getLocale();
  await requireTrainer(locale);
  const [course, areas, levels, t, openFeedback] = await Promise.all([
    getTrainerCourse(courseId),
    getTrainerAreas(),
    getTrainerLevels(),
    getTranslations("Trainer"),
    // What the course's consultants wrote that nobody has dealt with yet.
    createSupabaseServerClient().then((client) => countOpenFeedback(client, courseId)),
  ]);
  if (!course) notFound();

  const area = areas.find((candidate) => candidate.id === course.areaId);
  const level = levels.find((candidate) => candidate.id === course.levelId);
  const title = course.title[locale] || course.title.pt || course.title.en;
  const tabHref = {
    details: routes.trainerCourse(course.id),
    content: routes.trainerCourseContent(course.id),
    editions: routes.trainerCourseEditions(course.id),
    learners: routes.trainerCourseLearners(course.id),
    feedback: routes.trainerCourseFeedback(course.id),
  };

  return (
    <PageFrame
      crumbs={[
        { label: t("courses.title"), href: routes.trainerCourses },
        trail.length > 0 ? { label: title, href: tabHref[tab] } : { label: title },
        ...trail,
      ]}
      barActions={
        course.status === "published" ? (
          <Link href={routes.course(course.slug)} className={barLink}>
            <ExternalLink aria-hidden="true" className="size-[18px]" />
            {t("courses.viewPublic")}
          </Link>
        ) : null
      }
      learnerView={
        previewMaterial
          ? routes.learnMaterial(course.slug, previewMaterial, previewEdition)
          : routes.learnCourse(course.slug, previewEdition)
      }
      title={title}
      meta={
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          {area ? (
            <AreaChip area={{ name: area.name[locale], color: area.color, icon: area.icon }} />
          ) : null}
          {level ? (
            <span className="inline-flex items-center gap-2 text-sm font-semibold">
              <LevelGlyph step={level.step} size={18} />
              {level.name[locale]}
            </span>
          ) : null}
        </div>
      }
      // The status belongs to the course's own pages, not to the form of one material.
      headerAside={
        trail.length === 0 ? (
          <StatusControl courseId={course.id} status={course.status} />
        ) : undefined
      }
      tabs={
        <TabLinks
          label={t("courses.tabs.label")}
          tabs={[
            { href: tabHref.details, label: t("courses.tabs.details"), current: tab === "details" },
            { href: tabHref.content, label: t("courses.tabs.content"), current: tab === "content" },
            {
              href: tabHref.editions,
              label: t("courses.tabs.editions"),
              current: tab === "editions",
            },
            {
              href: tabHref.learners,
              label: t("courses.tabs.learners", { count: course.learnerCount }),
              current: tab === "learners",
            },
            {
              href: tabHref.feedback,
              label:
                openFeedback > 0
                  ? t("courses.tabs.feedbackOpen", { count: openFeedback })
                  : t("courses.tabs.feedback"),
              current: tab === "feedback",
            },
          ]}
        />
      }
      narrow={narrow}
    >
      {children}
    </PageFrame>
  );
}
