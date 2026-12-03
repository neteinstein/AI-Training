import { CalendarDays, ChevronRight, Euro, MapPin } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getFormatter, getLocale, getTranslations } from "next-intl/server";
import { container } from "@/components/layout/container";
import { buttonClass } from "@/components/ui/button";
import { RegistrationForm } from "@/features/requests/registration-form";
import { Link } from "@/i18n/navigation";
import { getPublishedCourse } from "@/lib/dal/catalog";
import { dayToDate, today } from "@/lib/dates";
import { formatPrice } from "@/lib/price";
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

  const [t, tNav, tCourse, format] = await Promise.all([
    getTranslations("Register"),
    getTranslations("Nav"),
    getTranslations("Course"),
    getFormatter(),
  ]);
  // A calendar day, not an instant: shown in UTC so it never shifts.
  const date = course.startsOn
    ? format.dateTime(dayToDate(course.startsOn), { dateStyle: "full", timeZone: "UTC" })
    : null;
  const price =
    course.price === null
      ? t("toBeAnnounced")
      : course.price === 0
        ? t("free")
        : t("price", { price: formatPrice(locale, course.price) });
  // Payment instructions only make sense for a course that costs something.
  const paid = course.price === null || course.price > 0;
  const detail = "flex items-start gap-3";
  const detailIcon = "text-primary mt-0.5 size-5 flex-none";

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
        {course.isFullyBooked ? null : (
          <p className="text-muted-foreground max-w-[40em] text-lg leading-[1.6] text-pretty">
            {t("lead")}
          </p>
        )}
      </header>

      <section
        aria-label={t("detailsLabel")}
        className="border-border bg-card flex flex-col gap-4 rounded-2xl border p-6 md:p-7"
      >
        <dl className="grid gap-4 sm:grid-cols-[repeat(auto-fit,minmax(180px,1fr))]">
          <div className={detail}>
            <CalendarDays aria-hidden="true" className={detailIcon} strokeWidth={1.75} />
            <div className="flex min-w-0 flex-col">
              <dt className="text-muted-foreground text-sm">{tCourse("date")}</dt>
              <dd className="font-semibold">
                {date ? (
                  <time dateTime={course.startsOn ?? undefined}>{date}</time>
                ) : (
                  t("toBeAnnounced")
                )}
              </dd>
            </div>
          </div>
          <div className={detail}>
            <MapPin aria-hidden="true" className={detailIcon} strokeWidth={1.75} />
            <div className="flex min-w-0 flex-col">
              <dt className="text-muted-foreground text-sm">{tCourse("location")}</dt>
              <dd className="font-semibold break-words">{course.location ?? t("toBeAnnounced")}</dd>
            </div>
          </div>
          <div className={detail}>
            <Euro aria-hidden="true" className={detailIcon} strokeWidth={1.75} />
            <div className="flex min-w-0 flex-col">
              <dt className="text-muted-foreground text-sm">{t("priceLabel")}</dt>
              <dd className="font-semibold">{price}</dd>
            </div>
          </div>
        </dl>
        {course.isFullyBooked || !paid ? null : (
          <p className="border-border text-muted-foreground border-t pt-4 text-[0.9375rem] leading-[1.55]">
            {t("paymentNote")}
          </p>
        )}
      </section>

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
