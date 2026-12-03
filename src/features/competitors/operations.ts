import { PG } from "@/lib/dal/mutations";
import type { Client } from "@/lib/dal/types";
import { isUuid } from "@/lib/ids";
import type {
  CompetitorDelivery,
  CompetitorSector,
  CompetitorSource,
  CompetitorTextField,
  Coverage,
  CoverageField,
} from "./constants";

/**
 * Competitors: other courses on the same subjects, kept for trainers to compare against.
 *
 * Every function runs with the caller's own client, so Row Level Security decides whether
 * the change happens: for anyone but a trainer nothing is read or written.
 */

export type CompetitorInput = {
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
};

export type SaveResult =
  { ok: true; id: string } | { ok: false; reason: "invalid" | "not_found" | "failed" };

export type DeleteResult = "deleted" | "not_found" | "failed";

function columns(input: CompetitorInput) {
  return {
    sector: input.sector,
    provider: input.provider,
    title: input.title,
    url: input.url,
    source: input.source,
    checked_on: input.checkedOn,
    hours: input.hours,
    delivery: input.delivery,
    location: input.location,
    ...input.text,
    ...input.coverage,
  };
}

function saveFailure(error: { code?: string }): SaveResult {
  if (error.code === PG.check || error.code === PG.notNull) return { ok: false, reason: "invalid" };
  return { ok: false, reason: "failed" };
}

export async function createCompetitor(
  client: Client,
  input: CompetitorInput,
): Promise<SaveResult> {
  const { data, error } = await client
    .from("competitors")
    .insert(columns(input))
    .select("id")
    .single();
  if (error || !data) return saveFailure(error ?? {});
  return { ok: true, id: data.id };
}

export async function updateCompetitor(
  client: Client,
  id: string,
  input: CompetitorInput,
): Promise<SaveResult> {
  if (!isUuid(id)) return { ok: false, reason: "not_found" };
  const { data, error } = await client
    .from("competitors")
    .update(columns(input))
    .eq("id", id)
    .select("id");
  if (error) return saveFailure(error);
  return data.length > 0 ? { ok: true, id } : { ok: false, reason: "not_found" };
}

export async function deleteCompetitor(client: Client, id: string): Promise<DeleteResult> {
  if (!isUuid(id)) return "not_found";
  const { data, error } = await client.from("competitors").delete().eq("id", id).select("id");
  if (error) return "failed";
  return data.length > 0 ? "deleted" : "not_found";
}
