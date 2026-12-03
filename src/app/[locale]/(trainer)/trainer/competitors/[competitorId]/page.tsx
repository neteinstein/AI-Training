import { ExternalLink, Pencil, Trash2 } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { getFormatter, getLocale, getTranslations } from "next-intl/server";
import { ActionButton } from "@/components/trainer/action-button";
import { Chip } from "@/components/trainer/chips";
import { PageFrame } from "@/components/trainer/page-frame";
import { buttonClass } from "@/components/ui/button";
import { removeCompetitor } from "@/features/competitors/actions";
import { competitorTextFields, coverageFields } from "@/features/competitors/constants";
import { Link } from "@/i18n/navigation";
import { fetchTrainerCompetitor } from "@/lib/dal/competitors";
import { formatDays } from "@/lib/dates";
import { requireGlobalTrainer } from "@/lib/dal/session";
import { routes } from "@/lib/routes";
import { createSupabaseServerClient } from "@/lib/supabase/server";

type Props = PageProps<"/[locale]/trainer/competitors/[competitorId]">;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Trainer.competitors");
  return { title: t("title") };
}

const coverageTone = { yes: "good", partial: "attention", no: "neutral" } as const;

/** One competitor with everything written about it, and the way to edit or delete it. */
export default async function CompetitorPage({ params }: Props) {
  const { competitorId } = await params;
  await requireGlobalTrainer(await getLocale());
  const [t, format] = await Promise.all([getTranslations("Trainer"), getFormatter()]);
  const competitor = await fetchTrainerCompetitor(await createSupabaseServerClient(), competitorId);
  if (!competitor) notFound();

  const notStated = (
    <span className="text-muted-foreground">{t("competitors.notStatedLabel")}</span>
  );
  const rows: { label: string; value: ReactNode; pt?: boolean }[] = [
    { label: t("competitors.sector"), value: t(`competitors.sectors.${competitor.sector}`) },
    {
      label: t("competitors.delivery"),
      value: competitor.delivery ? t(`competitors.deliveries.${competitor.delivery}`) : notStated,
    },
    { label: t("competitors.location"), value: competitor.location ?? notStated, pt: true },
    {
      label: t("competitors.hours"),
      value:
        competitor.hours !== null
          ? t("competitors.hoursValue", { hours: competitor.hours })
          : notStated,
    },
    ...competitorTextFields.map((name) => ({
      label: t(`competitors.fields.${name}`),
      value: competitor.text[name] ?? notStated,
      pt: competitor.text[name] !== null,
    })),
    { label: t("competitors.source"), value: t(`competitors.sources.${competitor.source}`) },
    {
      label: t("competitors.checkedOn"),
      value: competitor.checkedOn
        ? (formatDays(format, competitor.checkedOn, null) ?? competitor.checkedOn)
        : notStated,
    },
    {
      label: t("competitors.updatedAt"),
      value: (
        <time dateTime={competitor.updatedAt}>
          {format.dateTime(new Date(competitor.updatedAt), {
            dateStyle: "long",
            timeStyle: "short",
          })}
        </time>
      ),
    },
  ];

  return (
    <PageFrame
      crumbs={[
        { label: t("competitors.title"), href: routes.trainerCompetitors },
        { label: competitor.title },
      ]}
      title={competitor.title}
      meta={
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-muted-foreground font-semibold">{competitor.provider}</span>
          {competitor.source === "notes" ? (
            <Chip tone="attention">{t("competitors.fromNotes")}</Chip>
          ) : null}
        </div>
      }
      headerAside={
        <div className="flex flex-wrap items-center gap-2">
          {competitor.url ? (
            <a
              href={competitor.url}
              target="_blank"
              rel="noopener noreferrer"
              className={buttonClass({ variant: "ghost", size: "sm" })}
            >
              <ExternalLink aria-hidden="true" />
              {t("competitors.openPage")}
            </a>
          ) : null}
          <Link
            href={routes.trainerCompetitorEdit(competitor.id)}
            className={buttonClass({ variant: "outline", size: "sm" })}
          >
            <Pencil aria-hidden="true" />
            {t("common.edit")}
          </Link>
          <ActionButton
            action={removeCompetitor}
            fields={{ id: competitor.id }}
            look="danger"
            label={t("common.deleteNamed", { name: competitor.title })}
            confirm={{
              title: t("competitors.deleteTitle", { name: competitor.title }),
              text: t("competitors.deleteText"),
              confirmLabel: t("common.confirmDelete"),
              cancelLabel: t("common.cancel"),
            }}
          >
            <Trash2 aria-hidden="true" className="size-[18px]" />
            {t("common.delete")}
          </ActionButton>
        </div>
      }
    >
      <section
        aria-labelledby="competitor-details"
        className="border-border bg-card flex flex-col gap-4 rounded-2xl border p-5"
      >
        <h2 id="competitor-details" className="font-heading text-xl">
          {t("competitors.details")}
        </h2>
        <dl className="grid gap-x-8 gap-y-3 text-[0.9375rem] sm:grid-cols-[minmax(10rem,auto)_1fr]">
          {rows.map((row) => (
            <div key={row.label} className="contents">
              <dt className="text-muted-foreground">{row.label}</dt>
              <dd
                lang={row.pt ? "pt-PT" : undefined}
                className="break-words whitespace-pre-wrap max-sm:mb-1"
              >
                {row.value}
              </dd>
            </div>
          ))}
        </dl>
      </section>

      <section
        aria-labelledby="competitor-coverage"
        className="border-border bg-card mt-6 flex flex-col gap-3 rounded-2xl border p-5"
      >
        <h2 id="competitor-coverage" className="font-heading text-xl">
          {t("competitors.coverageTitle")}
        </h2>
        <ul className="flex list-none flex-wrap gap-2">
          {coverageFields.map((name) => {
            const covered = competitor.coverage[name];
            return (
              <li key={name}>
                <Chip
                  tone={covered ? coverageTone[covered] : "neutral"}
                  // Long subject names wrap on narrow phones instead of widening the page.
                  className="py-1 whitespace-normal"
                >
                  {t(`competitors.coverage.${name}`)}:{" "}
                  {t(`competitors.coverageValues.${covered ?? "notStated"}`)}
                </Chip>
              </li>
            );
          })}
        </ul>
      </section>
    </PageFrame>
  );
}
