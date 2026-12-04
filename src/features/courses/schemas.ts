import { z } from "zod";
import {
  chosenId,
  longText,
  optionalText,
  requiredDate,
  requiredText,
  slug,
} from "@/lib/validation/rules";
import {
  DESCRIPTION_MAX,
  LOCATION_MAX,
  MAX_REGISTRATIONS_LIMIT,
  PRICE_LIMIT,
  SUMMARY_MAX,
} from "./constants";
import type { CourseInput } from "./operations";

export const courseFields = [
  "slug",
  "area_id",
  "level_id",
  "title_pt",
  "title_en",
  "summary_pt",
  "summary_en",
  "description_pt",
  "description_en",
  "duration_hours",
  "starts_on",
  "location",
  "max_registrations",
  "price",
] as const;

/** Hours as people type them: "8", "7.5" or, in Portuguese, "7,5". Empty means not set. */
const durationHours = z
  .string("required")
  .trim()
  .refine((value) => value === "" || /^\d{1,3}([.,]\d)?$/.test(value), "duration")
  .transform((value) => (value === "" ? null : Number(value.replace(",", "."))))
  .refine((value) => value === null || (value >= 0.5 && value <= 999), "duration");

/** The most registrations a course takes: a whole number from 1 to 10 000. Empty means no limit. */
const maxRegistrations = z
  .string("required")
  .trim()
  .refine((value) => value === "" || /^\d{1,5}$/.test(value), "maxRegistrations")
  .transform((value) => (value === "" ? null : Number(value)))
  .refine(
    (value) => value === null || (value >= 1 && value <= MAX_REGISTRATIONS_LIMIT),
    "maxRegistrations",
  );

/**
 * Euros per person as people type them: "80", "80,50", "80.5" or "80 €". 0 means free; empty
 * means not set yet.
 */
const price = z
  .string("required")
  .trim()
  .transform((value) => value.replace(/\s*€$/, ""))
  .refine((value) => value === "" || /^\d{1,6}([.,]\d{1,2})?$/.test(value), "price")
  .transform((value) => (value === "" ? null : Number(value.replace(",", "."))))
  .refine((value) => value === null || value <= PRICE_LIMIT, "price");

export const courseSchema = z
  .object({
    slug,
    area_id: chosenId,
    level_id: chosenId,
    title_pt: requiredText(160),
    title_en: requiredText(160),
    summary_pt: optionalText(SUMMARY_MAX),
    summary_en: optionalText(SUMMARY_MAX),
    description_pt: longText(DESCRIPTION_MAX),
    description_en: longText(DESCRIPTION_MAX),
    duration_hours: durationHours,
    starts_on: requiredDate,
    location: requiredText(LOCATION_MAX),
    max_registrations: maxRegistrations,
    price,
  })
  .transform((value): CourseInput => ({
    slug: value.slug,
    areaId: value.area_id,
    levelId: value.level_id,
    title: { pt: value.title_pt, en: value.title_en },
    summary: { pt: value.summary_pt, en: value.summary_en },
    description: { pt: value.description_pt, en: value.description_en },
    durationHours: value.duration_hours,
    startsOn: value.starts_on,
    location: value.location,
    maxRegistrations: value.max_registrations,
    price: value.price,
  }));

export const courseStatusSchema = z.enum(["draft", "published", "unlisted"], "choose");
