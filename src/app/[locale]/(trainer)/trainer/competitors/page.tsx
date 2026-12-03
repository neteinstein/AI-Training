import { ExternalLink, Pencil, Plus, Trash2 } from "lucide-react";
import type { Metadata } from "next";
import { getFormatter, getLocale, getTranslations } from "next-intl/server";
import { ActionButton } from "@/components/trainer/action-button";
import { Chip } from "@/components/trainer/chips";
import { actionLooks } from "@/components/trainer/looks";
import { PageFrame, TabLinks } from "@/components/trainer/page-frame";
import { EmptyState } from "@/components/trainer/rows";
import { buttonClass } from "@/components/ui/button";
import { removeCompetitor } from "@/features/competitors/actions";
import {
  competitorSectors,
  competitorTextFields,
  coverageFields,
  type CompetitorSector,
} from "@/features/competitors/constants";
import { Link } from "@/i18n/navigation";
import { getTrainerCompetitors } from "@/lib/dal/competitors";
import { formatDays } from "@/lib/dates";
import { requireGlobalTrainer } from "@/lib/dal/session";
import { routes } from "@/lib/routes";

type Props = PageProps<"/[locale]/trainer/competitors">;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Trainer.competitors");
  return { title: t("title") };
}

const coverageTone = { yes: "good", partial: "attention", no: "neutral" } as const;

export default async function CompetitorsPage({ searchParams }: Props) {
  const asked = await searchParams;
  const locale = await getLocale();
  await requireGlobalTrainer(locale);
  const [t, format, everything] = await Promise.all([
    getTranslations("Trainer"),
    getFormatter(),
    getTrainerCompetitors(),
  ]);

  // One tab per sector that has courses, in the order sectors are listed everywhere.
  const sectors = competitorSectors.filter((sector) =>
    everything.some((competitor) => competitor.sector === sector),
  );
  const current = competitorSectors.find((sector) => sector === asked.sector) ?? null;
  const competitors = current
    ? everything.filter((competitor) => competitor.sector === current)
    : everything;
  const inSector = (sector: CompetitorSector) =>
    everything.filter((competitor) => competitor.sector === sector).length;

  return (
    <PageFrame
      crumbs={[{ label: t("competitors.title") }]}
      title={t("competitors.title")}
      meta={<p className="text-muted-foreground max-w-[44em]">{t("competitors.lead")}</p>}
      headerAside={
        <Link href={routes.trainerCompetitorNewIn(current)} className={buttonClass({ size: "sm" })}>
          <Plus aria-hidden="true" />
          {t("competitors.new")}
        </Link>
      }
      tabs={
        sectors.length > 1 ? (
          <TabLinks
            label={t("competitors.tabsLabel")}
            tabs={[
              {
                href: routes.trainerCompetitors,
                label: t("competitors.all", { count: everything.length }),
                current: current === null,
              },
              ...sectors.map((sector) => ({
                href: routes.trainerCompetitorsIn(sector),
                label: t("competitors.sectorTab", {
                  name: t(`competitors.sectors.${sector}`),
                  count: inSector(sector),
                }),
                current: current === sector,
              })),
            ]}
          />
        ) : null
      }
    >
      {competitors.length === 0 ? (
        <EmptyState>{t("competitors.empty")}</EmptyState>
      ) : (
        <ul className="flex list-none flex-col gap-4">
          {competitors.map((competitor) => (
            <li
              key={competitor.id}
              className="border-border bg-card flex flex-col gap-3 rounded-2xl border p-5"
            >
              <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
                <div className="flex min-w-0 flex-col gap-0.5">
                  <span className="text-muted-foreground text-sm font-semibold break-words">
                    {competitor.provider}
                  </span>
                  <h2 lang="pt-PT" className="font-heading text-xl leading-tight break-words">
                    {competitor.title}
                  </h2>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {competitor.hours !== null ? (
                    <Chip>{t("competitors.hoursValue", { hours: competitor.hours })}</Chip>
                  ) : null}
                  {competitor.source === "notes" ? (
                    <Chip tone="attention">{t("competitors.fromNotes")}</Chip>
                  ) : null}
                </div>
              </div>

              <dl className="grid gap-x-8 gap-y-2 text-[0.9375rem] sm:grid-cols-[minmax(10rem,auto)_1fr]">
                {competitorTextFields.map((name) =>
                  competitor.text[name] ? (
                    <div key={name} className="contents">
                      <dt className="text-muted-foreground">{t(`competitors.fields.${name}`)}</dt>
                      <dd lang="pt-PT" className="break-words whitespace-pre-wrap">
                        {competitor.text[name]}
                      </dd>
                    </div>
                  ) : null,
                )}
              </dl>

              <div className="flex flex-col gap-2">
                <h3 className="text-sm font-semibold">{t("competitors.coverageTitle")}</h3>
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
              </div>

              <div className="border-muted flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t pt-3">
                <span className="text-muted-foreground text-[0.8125rem]">
                  {competitor.checkedOn
                    ? t("competitors.checkedOnValue", {
                        date: formatDays(format, competitor.checkedOn, null) ?? "",
                      })
                    : null}
                </span>
                <div className="flex flex-wrap items-center gap-1">
                  {competitor.url ? (
                    <a
                      href={competitor.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`${actionLooks.text} no-underline`}
                    >
                      <ExternalLink aria-hidden="true" className="size-[18px]" />
                      {t("competitors.openPage")}
                    </a>
                  ) : null}
                  <Link
                    href={routes.trainerCompetitor(competitor.id)}
                    aria-label={t("common.editNamed", { name: competitor.title })}
                    className={`${actionLooks.text} no-underline`}
                  >
                    <Pencil aria-hidden="true" className="size-[18px]" />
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
              </div>
            </li>
          ))}
        </ul>
      )}
    </PageFrame>
  );
}
