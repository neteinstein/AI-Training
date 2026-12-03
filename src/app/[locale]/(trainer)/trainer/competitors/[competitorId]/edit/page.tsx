import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { PageFrame } from "@/components/trainer/page-frame";
import { CompetitorForm } from "@/features/competitors/competitor-form";
import { fetchTrainerCompetitor } from "@/lib/dal/competitors";
import { requireGlobalTrainer } from "@/lib/dal/session";
import { routes } from "@/lib/routes";
import { createSupabaseServerClient } from "@/lib/supabase/server";

type Props = PageProps<"/[locale]/trainer/competitors/[competitorId]/edit">;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Trainer.competitors");
  return { title: t("edit") };
}

export default async function EditCompetitorPage({ params }: Props) {
  const { competitorId } = await params;
  await requireGlobalTrainer(await getLocale());
  const t = await getTranslations("Trainer.competitors");
  const competitor = await fetchTrainerCompetitor(await createSupabaseServerClient(), competitorId);
  if (!competitor) notFound();

  return (
    <PageFrame
      crumbs={[
        { label: t("title"), href: routes.trainerCompetitors },
        { label: competitor.title, href: routes.trainerCompetitor(competitor.id) },
        { label: t("edit") },
      ]}
      title={t("edit")}
      narrow
    >
      <CompetitorForm competitor={competitor} />
    </PageFrame>
  );
}
