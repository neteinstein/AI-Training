import { ChevronRight } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { CourseWhenWhere } from "@/components/catalog/course-when-where";
import { container } from "@/components/layout/container";
import { buttonClass } from "@/components/ui/button";
import { RegistrationForm } from "@/features/requests/registration-form";
import { Link } from "@/i18n/navigation";
import { getPublishedCourse } from "@/lib/dal/catalog";
import { today } from "@/lib/dates";
import { routes } from "@/lib/routes";
import { cn } from "@/lib/utils";

type Props = PageProps<"/[locale]/courses/[slug]/register">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const locale = await getLocale();
  const course = await getPublishedCourse(slug, locale);
  if (!course) return {};
  const t = await getTranslations("Register");
  return {
    title: t("metaTitle", { course: course.title }),
    // A form, not content: the course page is the one to find.
    robots: { index: false, follow: true },
  };
}

/** Registering for a published course. A full course says so instead of showing the form. */
export default async function RegisterPage({ params }: Props) {
  const { slug } = await params;
  const locale = await getLocale();
  const course = await getPublishedCourse(slug, locale);
  if (!course) notFound();

  const [t, tNav, tCourse] = await Promise.all([
    getTranslations("Register"),
    getTranslations("Nav"),
    getTranslations("Course"),
  ]);

  return (
    <div className={cn(container, "flex max-w-[760px] flex-col gap-6 pt-6 pb-16 md:pt-8 md:pb-20")}>
      <nav aria-label={tCourse("breadcrumb")}>
        <ol className="text-muted-foreground flex list-none flex-wrap items-center gap-2 text-sm">
          <li className="flex items-center gap-2">
            <Link href={routes.courses} className="text-muted-foreground hover:text-foreground">
              {tNav("courses")}
            </Link>
            <ChevronRight aria-hidden="true" className="size-3.5" />
          </li>
          <li className="min-w-0">
            <Link
              href={routes.course(course.slug)}
              className="text-muted-foreground hover:text-foreground break-words"
            >
              {course.title}
            </Link>
          </li>
        </ol>
      </nav>

      <header className="flex flex-col gap-3">
        <h1 className="font-heading text-[clamp(2rem,3.4vw,2.75rem)] leading-[1.1] text-balance">
          {t("title", { course: course.title })}
        </h1>
        <CourseWhenWhere course={course} className="text-[0.9375rem]" />
        {course.isFullyBooked ? null : (
          <p className="text-muted-foreground max-w-[40em] text-lg leading-[1.6] text-pretty">
            {t("lead")}
          </p>
        )}
      </header>

      {course.isFullyBooked ? (
        <div className="border-border bg-card flex flex-col items-start gap-4 rounded-2xl border p-8">
          <h2 className="font-heading text-2xl leading-tight">{t("fullyBookedTitle")}</h2>
          <p className="text-muted-foreground">{t("fullyBookedText")}</p>
          <Link
            href={routes.course(course.slug)}
            className={buttonClass({ variant: "outline", size: "sm" })}
          >
            {t("backToCourse")}
          </Link>
        </div>
      ) : (
        <RegistrationForm courseId={course.id} courseSlug={course.slug} today={today()} />
      )}
    </div>
  );
}
