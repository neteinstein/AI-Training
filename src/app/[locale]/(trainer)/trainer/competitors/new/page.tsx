import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { PageFrame } from "@/components/trainer/page-frame";
import { CompetitorForm } from "@/features/competitors/competitor-form";
import { competitorSectors } from "@/features/competitors/constants";
import { requireGlobalTrainer } from "@/lib/dal/session";
import { routes } from "@/lib/routes";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Trainer.competitors");
  return { title: t("new") };
}

type Props = PageProps<"/[locale]/trainer/competitors/new">;

export default async function NewCompetitorPage({ searchParams }: Props) {
  const asked = await searchParams;
  await requireGlobalTrainer(await getLocale());
  const sector = competitorSectors.find((option) => option === asked.sector) ?? "health";
  const t = await getTranslations("Trainer.competitors");

  return (
    <PageFrame
      crumbs={[{ label: t("title"), href: routes.trainerCompetitors }, { label: t("new") }]}
      title={t("new")}
      narrow
    >
      <CompetitorForm defaultSector={sector} />
    </PageFrame>
  );
}
