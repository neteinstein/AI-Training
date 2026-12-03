import { ChevronRight, Plus } from "lucide-react";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { getFormatter, getLocale, getTranslations } from "next-intl/server";
import { PageFrame, TabLinks } from "@/components/trainer/page-frame";
import { EmptyState } from "@/components/trainer/rows";
import { buttonClass } from "@/components/ui/button";
import { competitorSectors, type CompetitorSector } from "@/features/competitors/constants";
import { Link } from "@/i18n/navigation";
import { getTrainerCompetitors } from "@/lib/dal/competitors";
import { requireGlobalTrainer } from "@/lib/dal/session";
import { routes } from "@/lib/routes";

type Props = PageProps<"/[locale]/trainer/competitors">;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Trainer.competitors");
  return { title: t("title") };
}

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

  /** A cell's text, cut to a few lines; the course's own page shows all of it. */
  const cell = (value: string | null, lang?: string): ReactNode =>
    value ? (
      <span lang={lang} className="line-clamp-3 break-words">
        {value}
      </span>
    ) : (
      <span className="text-muted-foreground">
        <span aria-hidden="true">{t("competitors.notStated")}</span>
        <span className="sr-only">{t("competitors.notStatedLabel")}</span>
      </span>
    );

  const columns = [
    t("competitors.fields.format"),
    t("competitors.fields.workload"),
    t("competitors.fields.price"),
    t("competitors.location"),
    t("competitors.fields.certification"),
    t("competitors.updatedAt"),
  ];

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
        // The table scrolls sideways inside its card on narrow screens, never the page.
        <div
          role="region"
          aria-label={t("competitors.tableLabel")}
          tabIndex={0}
          // "relative" keeps the screen-reader-only labels inside the scrolling box.
          className="border-border bg-card relative overflow-x-auto rounded-2xl border"
        >
          <table className="w-full min-w-[60rem] border-collapse text-left text-[0.9375rem]">
            <thead>
              <tr className="border-border text-muted-foreground border-b text-[0.8125rem]">
                <th scope="col" className="px-4 py-3 font-semibold">
                  {t("competitors.name")}
                </th>
                {columns.map((label) => (
                  <th key={label} scope="col" className="px-3 py-3 font-semibold">
                    {label}
                  </th>
                ))}
                <th scope="col" className="px-4 py-3">
                  <span className="sr-only">{t("competitors.open")}</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {competitors.map((competitor) => (
                <tr key={competitor.id} className="border-muted align-top not-first:border-t">
                  <th scope="row" className="w-[26%] px-4 py-3 text-left font-normal">
                    <span className="text-muted-foreground block text-[0.8125rem] font-semibold break-words">
                      {competitor.provider}
                    </span>
                    <span lang="pt-PT" className="block leading-snug font-semibold break-words">
                      {competitor.title}
                    </span>
                  </th>
                  <td className="px-3 py-3 whitespace-nowrap">
                    {competitor.delivery
                      ? t(`competitors.deliveries.${competitor.delivery}`)
                      : cell(null)}
                  </td>
                  <td className="px-3 py-3">
                    {competitor.hours !== null ? (
                      <span className="whitespace-nowrap">
                        {t("competitors.hoursValue", { hours: competitor.hours })}
                      </span>
                    ) : (
                      cell(competitor.text.workload, "pt-PT")
                    )}
                  </td>
                  <td className="px-3 py-3">{cell(competitor.text.price, "pt-PT")}</td>
                  <td className="px-3 py-3">{cell(competitor.location, "pt-PT")}</td>
                  <td className="px-3 py-3">{cell(competitor.text.certification, "pt-PT")}</td>
                  <td className="px-3 py-3 whitespace-nowrap">
                    <time dateTime={competitor.updatedAt}>
                      {format.dateTime(new Date(competitor.updatedAt), { dateStyle: "medium" })}
                    </time>
                  </td>
                  <td className="px-4 py-2.5 text-right">
                    <Link
                      href={routes.trainerCompetitor(competitor.id)}
                      aria-label={t("competitors.openNamed", { name: competitor.title })}
                      className={buttonClass({ variant: "outline", size: "sm" })}
                    >
                      {t("competitors.open")}
                      <ChevronRight aria-hidden="true" />
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </PageFrame>
  );
}
