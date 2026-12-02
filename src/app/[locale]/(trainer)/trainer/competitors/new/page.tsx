import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { PageFrame } from "@/components/trainer/page-frame";
import { CompetitorForm } from "@/features/competitors/competitor-form";
import { requireTrainer } from "@/lib/dal/session";
import { routes } from "@/lib/routes";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Trainer.competitors");
  return { title: t("new") };
}

export default async function NewCompetitorPage() {
  await requireTrainer(await getLocale());
  const t = await getTranslations("Trainer.competitors");

  return (
    <PageFrame
      crumbs={[{ label: t("title"), href: routes.trainerCompetitors }, { label: t("new") }]}
      title={t("new")}
      narrow
    >
      <CompetitorForm />
    </PageFrame>
  );
}
