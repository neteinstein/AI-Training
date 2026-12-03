import { Trash2 } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { ActionButton } from "@/components/trainer/action-button";
import { CourseFrame } from "@/components/trainer/course-frame";
import { removeCourse } from "@/features/courses/actions";
import { CourseForm } from "@/features/courses/course-form";
import { CourseConsultantsForm } from "@/features/courses/consultants-form";
import { CourseTrainersForm } from "@/features/courses/trainers-form";
import { Link } from "@/i18n/navigation";
import { isGlobalTrainer, requireTrainer } from "@/lib/dal/session";
import { getTrainerAreas, getTrainerCourse, getTrainerLevels } from "@/lib/dal/trainer";
import { fetchConsultantOptions, fetchTrainerOptions } from "@/lib/dal/trainer-queries";
import { routes } from "@/lib/routes";
import { createSupabaseServerClient } from "@/lib/supabase/server";

type Props = PageProps<"/[locale]/trainer/courses/[courseId]">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { courseId } = await params;
  const locale = await getLocale();
  await requireTrainer(locale);
  const course = await getTrainerCourse(courseId);
  return { title: course?.title[locale] };
}

export default async function CourseDetailsPage({ params }: Props) {
  const { courseId } = await params;
  const locale = await getLocale();
  const user = await requireTrainer(locale);
  // Who teaches the course, who reviews it, and deleting it are a global trainer's to decide.
  const global = isGlobalTrainer(user);
  const t = await getTranslations("Trainer");
  const supabase = await createSupabaseServerClient();
  const [course, areas, levels, trainers, consultants] = await Promise.all([
    getTrainerCourse(courseId),
    getTrainerAreas(),
    getTrainerLevels(),
    fetchTrainerOptions(supabase, courseId),
    global ? fetchConsultantOptions(supabase, courseId) : [],
  ]);
  if (!course) notFound();
  const name = course.title[locale];

  return (
    <CourseFrame courseId={course.id} tab="details" narrow>
      <CourseForm
        course={course}
        areas={areas.map((area) => ({ id: area.id, name: area.name[locale] }))}
        levels={levels.map((level) => ({ id: level.id, name: level.name[locale] }))}
      />

      {global ? (
        <section
          aria-labelledby="course-trainers"
          className="border-border mt-6 flex flex-col gap-3 border-t pt-6"
        >
          <div className="flex flex-col gap-2">
            <h2 id="course-trainers" className="font-heading text-xl leading-tight">
              {t("courses.trainers")}
            </h2>
            <p className="text-muted-foreground max-w-[44em]">{t("courses.trainersHelp")}</p>
          </div>
          <CourseTrainersForm courseId={course.id} trainers={trainers} currentUserId={user.id} />
        </section>
      ) : null}

      {global ? (
        <section
          aria-labelledby="course-consultants"
          className="border-border mt-6 flex flex-col gap-3 border-t pt-6"
        >
          <div className="flex flex-col gap-2">
            <h2 id="course-consultants" className="font-heading text-xl leading-tight">
              {t("courses.consultants")}
            </h2>
            <p className="text-muted-foreground max-w-[44em]">
              {t("courses.consultantsHelp")}{" "}
              <Link href={routes.trainerCourseFeedback(course.id)} className="font-semibold">
                {t("courses.consultantsFeedbackLink")}
              </Link>
            </p>
          </div>
          {consultants.length > 0 ? (
            <CourseConsultantsForm courseId={course.id} consultants={consultants} />
          ) : (
            <p className="text-muted-foreground border-input max-w-[44em] rounded-xl border border-dashed px-4 py-3">
              {t("courses.noConsultants")}{" "}
              <Link href={routes.trainerUserInvite} className="font-semibold">
                {t("courses.inviteConsultant")}
              </Link>
            </p>
          )}
        </section>
      ) : null}

      {global ? (
        <section
          aria-labelledby="delete-course"
          className="border-border mt-6 flex flex-col items-start gap-2 border-t pt-6"
        >
          <h2 id="delete-course" className="font-heading text-xl leading-tight">
            {t("courses.deleteHeading")}
          </h2>
          <p className="text-muted-foreground max-w-[44em]">{t("courses.deleteHelp")}</p>
          <ActionButton
            action={removeCourse}
            fields={{ id: course.id }}
            look="danger"
            className="border-destructive border-[1.5px] px-4"
            confirm={{
              title: t("courses.deleteTitle", { name }),
              text: t("courses.deleteText"),
              confirmLabel: t("common.confirmDelete"),
              cancelLabel: t("common.cancel"),
            }}
          >
            <Trash2 aria-hidden="true" className="size-[18px]" />
            {t("courses.deleteCourse")}
          </ActionButton>
        </section>
      ) : null}
    </CourseFrame>
  );
}
