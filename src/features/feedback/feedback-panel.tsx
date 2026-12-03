import { CircleCheck, CircleDot, MessageSquareText } from "lucide-react";
import { getFormatter, getTranslations } from "next-intl/server";
import { MessageForm } from "@/features/conversations/message-form";
import { Link } from "@/i18n/navigation";
import type { FeedbackItem } from "@/lib/dal/feedback-queries";
import { routes } from "@/lib/routes";
import { sendFeedback } from "./actions";
import { TakeBackButton } from "./take-back-button";

/**
 * A consultant's feedback on a course, or on one of its materials: the box to write in, and
 * what they have written so far, each piece saying whether the trainers have dealt with it.
 * On the course's page the list also holds what was written about each material, with a link
 * to it.
 */
export async function FeedbackPanel({
  courseId,
  slug,
  materialId,
  items,
}: {
  courseId: string;
  /** The course's address, for the links to the materials feedback is about. */
  slug: string;
  /** Feedback about this material; without it, about the course. */
  materialId?: string;
  items: FeedbackItem[];
}) {
  const [t, format] = await Promise.all([getTranslations("Feedback"), getFormatter()]);
  const onMaterial = materialId !== undefined;

  return (
    <section
      id="feedback"
      aria-labelledby="feedback-heading"
      className="border-border bg-card flex scroll-mt-4 flex-col gap-4 rounded-2xl border p-4 sm:p-5"
    >
      <div className="flex items-start gap-3">
        <span
          aria-hidden="true"
          className="bg-accent text-accent-foreground flex size-10 flex-none items-center justify-center rounded-xl"
        >
          <MessageSquareText className="size-5" strokeWidth={1.75} />
        </span>
        <div className="flex min-w-0 flex-col gap-0.5">
          <h2 id="feedback-heading" className="font-heading text-xl leading-tight">
            {onMaterial ? t("headingMaterial") : t("headingCourse")}
          </h2>
          <p className="text-muted-foreground text-[0.9375rem]">{t("whoSees")}</p>
        </div>
      </div>

      <MessageForm
        action={sendFeedback}
        fields={{ course_id: courseId, ...(onMaterial ? { material_id: materialId } : {}) }}
        label={onMaterial ? t("labelMaterial") : t("labelCourse")}
        submitLabel={t("send")}
      />

      {items.length > 0 ? (
        <div className="border-border flex flex-col gap-2 border-t pt-4">
          <h3 className="text-muted-foreground text-[0.8125rem] font-semibold tracking-[0.06em] uppercase">
            {t("yours", { count: items.length })}
          </h3>
          <ol className="flex list-none flex-col gap-3">
            {items.map((item) => (
              <li
                key={item.id}
                className="bg-muted flex flex-col gap-1.5 rounded-xl px-4 py-3 text-[0.9375rem]"
              >
                <p className="text-muted-foreground flex flex-wrap items-center gap-x-2 gap-y-1 text-[0.8125rem]">
                  {item.resolvedAt ? (
                    <span className="text-foreground inline-flex items-center gap-1 font-semibold">
                      <CircleCheck aria-hidden="true" className="text-highlight size-4" />
                      {t("resolved")}
                    </span>
                  ) : (
                    <span className="text-foreground inline-flex items-center gap-1 font-semibold">
                      <CircleDot aria-hidden="true" className="size-4" />
                      {t("open")}
                    </span>
                  )}
                  <time dateTime={item.createdAt}>
                    {format.dateTime(new Date(item.createdAt), {
                      dateStyle: "medium",
                      timeStyle: "short",
                    })}
                  </time>
                  {/* On the course's page, say which material a piece is about. */}
                  {onMaterial ? null : item.material ? (
                    <Link
                      href={`${routes.learnMaterial(slug, item.material.id)}#feedback`}
                      className="text-primary font-semibold break-words"
                    >
                      {item.material.title}
                    </Link>
                  ) : (
                    <span>{t("aboutCourse")}</span>
                  )}
                </p>
                <p className="leading-[1.55] break-words whitespace-pre-wrap">{item.body}</p>
                {item.resolvedAt ? null : <TakeBackButton id={item.id} label={t("takeBack")} />}
              </li>
            ))}
          </ol>
        </div>
      ) : null}
    </section>
  );
}
