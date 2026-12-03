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
import { cn } from "@/lib/utils";

type Props = PageProps<"/[locale]/trainer/competitors">;

/**
 * A colour per sector, on the All tab: a bar at the start of each row and a key above the
 * table. Health and education use the colours of the demo areas for doctors and teachers.
 * Written out in full so Tailwind can see every class name.
 */
const sectorBar: Record<CompetitorSector, string> = {
  health: "shadow-[inset_4px_0_0_var(--area-ocean)]",
  education: "shadow-[inset_4px_0_0_var(--area-ochre)]",
  law: "shadow-[inset_4px_0_0_var(--area-plum)]",
  general: "shadow-[inset_4px_0_0_var(--area-forest)]",
};

const sectorSwatch: Record<CompetitorSector, string> = {
  health: "bg-area-ocean",
  education: "bg-area-ochre",
  law: "bg-area-plum",
  general: "bg-area-forest",
};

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

  // Fixed shares of the width, so the table fits a laptop screen and long texts wrap.
  const widths = ["29%", "9%", "9%", "12%", "11%", "11%", "9.5%", "9.5%"];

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
        <>
          {current === null ? (
            // What each colour at the start of a row means. Screen readers hear the sector in
            // each row instead.
            <ul aria-hidden="true" className="flex list-none flex-wrap gap-x-5 gap-y-1 text-sm">
              {sectors.map((sector) => (
                <li key={sector} className="flex items-center gap-2">
                  <span className={cn("size-3 rounded-sm", sectorSwatch[sector])} />
                  {t(`competitors.sectors.${sector}`)}
                </li>
              ))}
            </ul>
          ) : null}
          {/* The table scrolls sideways inside its card on narrow screens, never the page. */}
          <div
            role="region"
            aria-label={t("competitors.tableLabel")}
            tabIndex={0}
            // "relative" keeps the screen-reader-only labels inside the scrolling box.
            className="border-border bg-card relative overflow-x-auto rounded-2xl border"
          >
            <table className="w-full min-w-[56rem] table-fixed border-collapse text-left text-[0.9375rem]">
              <colgroup>
                {widths.map((width, index) => (
                  <col key={index} style={{ width }} />
                ))}
              </colgroup>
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
                  <th scope="col" className="px-2 py-3">
                    <span className="sr-only">{t("competitors.open")}</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {competitors.map((competitor) => (
                  <tr key={competitor.id} className="border-muted align-top not-first:border-t">
                    <th
                      scope="row"
                      className={cn(
                        "px-4 py-3 text-left font-normal",
                        current === null && sectorBar[competitor.sector],
                      )}
                    >
                      <span className="text-muted-foreground block text-[0.8125rem] font-semibold break-words">
                        {competitor.provider}
                      </span>
                      <span lang="pt-PT" className="block leading-snug font-semibold break-words">
                        {competitor.title}
                      </span>
                      {current === null ? (
                        <span className="sr-only">
                          {t("competitors.sectorOf", {
                            name: t(`competitors.sectors.${competitor.sector}`),
                          })}
                        </span>
                      ) : null}
                    </th>
                    <td className="px-3 py-3 break-words">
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
                        {format.dateTime(new Date(competitor.updatedAt), { dateStyle: "short" })}
                      </time>
                    </td>
                    <td className="px-2 py-2.5 text-right">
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
        </>
      )}
    </PageFrame>
  );
}
