import "server-only";
import { cache } from "react";
import type {
  CompetitorDelivery,
  CompetitorSector,
  CompetitorSource,
  CompetitorTextField,
  Coverage,
  CoverageField,
} from "@/features/competitors/constants";
import {
  competitorDeliveries,
  competitorSectors,
  competitorTextFields,
  coverageFields,
} from "@/features/competitors/constants";
import { isUuid } from "@/lib/ids";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { Client } from "./types";

/** A competitor as the back-office shows and edits it. */
export type TrainerCompetitor = {
  id: string;
  sector: CompetitorSector;
  provider: string;
  title: string;
  url: string | null;
  source: CompetitorSource;
  checkedOn: string | null;
  hours: number | null;
  delivery: CompetitorDelivery | null;
  location: string | null;
  text: Record<CompetitorTextField, string | null>;
  coverage: Record<CoverageField, Coverage | null>;
  updatedAt: string;
};

type Row = Record<string, unknown> & {
  id: string;
  sector: string;
  provider: string;
  title: string;
  url: string | null;
  source: string;
  checked_on: string | null;
  hours: number | null;
  delivery: string | null;
  location: string | null;
  updated_at: string;
};

const isCoverage = (value: unknown): value is Coverage =>
  value === "yes" || value === "partial" || value === "no";

function toCompetitor(row: Row): TrainerCompetitor {
  return {
    id: row.id,
    sector: competitorSectors.find((sector) => sector === row.sector) ?? "general",
    provider: row.provider,
    title: row.title,
    url: row.url,
    source: row.source === "notes" ? "notes" : "page",
    checkedOn: row.checked_on,
    hours: row.hours === null ? null : Number(row.hours),
    delivery: competitorDeliveries.find((delivery) => delivery === row.delivery) ?? null,
    location: row.location,
    text: Object.fromEntries(
      competitorTextFields.map((name) => [name, (row[name] as string | null) ?? null]),
    ) as Record<CompetitorTextField, string | null>,
    coverage: Object.fromEntries(
      coverageFields.map((name) => [name, isCoverage(row[name]) ? row[name] : null]),
    ) as Record<CoverageField, Coverage | null>,
    updatedAt: row.updated_at,
  };
}

/** Every competitor, by sector, provider and then title. Empty for anyone but a trainer. */
export async function fetchTrainerCompetitors(client: Client): Promise<TrainerCompetitor[]> {
  const { data, error } = await client
    .from("competitors")
    .select("*")
    .order("sector")
    .order("provider")
    .order("title");
  if (error) throw error;
  return (data as Row[]).map(toCompetitor);
}

export async function fetchTrainerCompetitor(
  client: Client,
  id: string,
): Promise<TrainerCompetitor | null> {
  if (!isUuid(id)) return null;
  const { data, error } = await client.from("competitors").select("*").eq("id", id).maybeSingle();
  if (error) throw error;
  return data ? toCompetitor(data as Row) : null;
}

export const getTrainerCompetitors = cache(async () =>
  fetchTrainerCompetitors(await createSupabaseServerClient()),
);
