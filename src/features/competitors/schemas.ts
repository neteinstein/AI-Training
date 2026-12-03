import { z } from "zod";
import { isIsoDate } from "@/lib/dates";
import { optionalText, requiredText } from "@/lib/validation/rules";
import {
  COMPETITOR_TEXT_MAX,
  competitorDeliveries,
  competitorSectors,
  competitorSources,
  competitorTextFields,
  coverageFields,
  coverageValues,
  type CompetitorTextField,
  type Coverage,
  type CoverageField,
} from "./constants";
import type { CompetitorInput } from "./operations";

/** Field names of the competitor form, in the order they appear. */
export const competitorFields = [
  "sector",
  "provider",
  "title",
  "url",
  "source",
  "checked_on",
  "hours",
  "delivery",
  "location",
  ...competitorTextFields,
  ...coverageFields,
] as const;

/** An address that starts with http:// or https://; empty means none. */
const optionalUrl = z
  .string("required")
  .trim()
  .max(2000, "tooLong")
  .refine((value) => value === "" || /^https?:\/\/\S+$/i.test(value), "url");

/** A day, or empty. */
const optionalDate = z
  .string("required")
  .trim()
  .refine((value) => value === "" || isIsoDate(value), "date");

/** Hours as people type them: "8", "7.5" or "7,5". Empty means not stated. */
const optionalHours = z
  .string("required")
  .trim()
  .refine((value) => value === "" || /^\d{1,4}([.,]\d)?$/.test(value), "duration")
  .transform((value) => (value === "" ? null : Number(value.replace(",", "."))))
  .refine((value) => value === null || (value >= 0.5 && value <= 999), "duration");

const coverage = z.enum(["", ...coverageValues], "choose");

const textShape = Object.fromEntries(
  competitorTextFields.map((name) => [name, optionalText(COMPETITOR_TEXT_MAX)]),
) as Record<CompetitorTextField, ReturnType<typeof optionalText>>;

const coverageShape = Object.fromEntries(coverageFields.map((name) => [name, coverage])) as Record<
  CoverageField,
  typeof coverage
>;

export const competitorSchema = z
  .object({
    sector: z.enum(competitorSectors, "choose"),
    provider: requiredText(200),
    title: requiredText(300),
    url: optionalUrl,
    source: z.enum(competitorSources, "choose"),
    checked_on: optionalDate,
    hours: optionalHours,
    delivery: z.enum(["", ...competitorDeliveries], "choose"),
    location: optionalText(COMPETITOR_TEXT_MAX),
    ...textShape,
    ...coverageShape,
  })
  .transform((value): CompetitorInput => ({
    sector: value.sector,
    provider: value.provider,
    title: value.title,
    url: value.url || null,
    source: value.source,
    checkedOn: value.checked_on || null,
    hours: value.hours,
    delivery: value.delivery || null,
    location: value.location || null,
    text: Object.fromEntries(
      competitorTextFields.map((name) => [name, value[name] || null]),
    ) as Record<CompetitorTextField, string | null>,
    coverage: Object.fromEntries(
      coverageFields.map((name) => [name, (value[name] || null) as Coverage | null]),
    ) as Record<CoverageField, Coverage | null>,
  }));
