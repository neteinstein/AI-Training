import { ArrowRight } from "lucide-react";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { Link } from "@/i18n/navigation";
import type { CourseCard as Course } from "@/lib/dal/types";
import { cn } from "@/lib/utils";
import { AreaChip } from "./area-chip";
import { CourseWhenWhere } from "./course-when-where";
import { FullyBookedBadge } from "./fully-booked-badge";
import { LevelGlyph } from "./level-glyph";

/** Level and duration, as shown at the bottom of a card and in a course header. */
export function CourseFacts({ course, className }: { course: Course; className?: string }) {
  const t = useTranslations("Catalog");
  return (
    <span className={cn("text-muted-foreground flex items-center gap-2.5 text-sm", className)}>
      <LevelGlyph step={course.level.step} />
      <span className="text-foreground font-semibold">{course.level.name}</span>
      {course.durationHours !== null ? (
        <>
          <span aria-hidden="true">·</span>
          <span>{t("hours", { hours: course.durationHours })}</span>
        </>
      ) : null}
    </span>
  );
}

/** A course in a grid. The whole card is one link. */
export function CourseCard({
  course,
  href,
  headingLevel = "h3",
  footer,
  showDetailsCue = false,
  className,
}: {
  course: Course;
  href: string;
  headingLevel?: "h2" | "h3";
  /** Shown under the level and duration, e.g. a learner's progress. Inline content only. */
  footer?: ReactNode;
  /** Ends the card with "View details →", so a visitor sees the card opens the course page. */
  showDetailsCue?: boolean;
  className?: string;
}) {
  const t = useTranslations("Catalog");
  const Heading = headingLevel;
  return (
    <Link
      href={href}
      className={cn(
        "group border-border bg-card text-foreground hover:border-input flex flex-col gap-4 rounded-2xl border p-6 no-underline transition-[border-color,box-shadow] hover:shadow-(--shadow-raised)",
        className,
      )}
    >
      <span className="flex flex-wrap items-center justify-between gap-2">
        <AreaChip area={course.area} />
        {course.isFullyBooked ? <FullyBookedBadge /> : null}
      </span>
      <span className="flex flex-col gap-2">
        <Heading className="font-heading group-hover:text-primary text-[1.375rem] leading-tight transition-colors">
          {course.title}
        </Heading>
        {course.summary ? (
          <span className="text-muted-foreground text-[0.9375rem] leading-[1.55]">
            {course.summary}
          </span>
        ) : null}
      </span>
      <span className="border-border mt-auto flex flex-col gap-2.5 border-t pt-4">
        <CourseWhenWhere course={course} />
        <CourseFacts course={course} />
        {footer}
        {showDetailsCue ? (
          // Not a link of its own: the whole card is the link, this only says where it goes.
          <span className="text-primary group-hover:text-primary-hover mt-1 inline-flex items-center gap-1.5 self-start text-[0.9375rem] font-semibold">
            {t("detailsCue")}
            <ArrowRight
              aria-hidden="true"
              className="size-4 transition-transform group-hover:translate-x-0.5"
            />
          </span>
        ) : null}
      </span>
    </Link>
  );
}
