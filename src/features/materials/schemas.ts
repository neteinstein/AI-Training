import { z } from "zod";
import { parseDocumentUrl, parseExternalLink, parseVideoUrl } from "@/lib/embeds/parse";
import { longText, optionalId, optionalText } from "@/lib/validation/rules";
import { BODY_MAX, TITLE_MAX } from "./constants";
import type { FileMaterialInput, MaterialInput, ModuleInput } from "./operations";

/**
 * Modules and materials need text in at least one language: trainers are not made to
 * translate everything, and the interface falls back to the language that exists.
 */
const inOneLanguage =
  <First extends string, Second extends string>(first: First, second: Second) =>
  (value: Record<First | Second, string>) =>
    value[first].trim() !== "" || value[second].trim() !== "";

export const moduleFields = ["title_pt", "title_en", "description_pt", "description_en"] as const;

export const moduleSchema = z
  .object({
    title_pt: optionalText(TITLE_MAX),
    title_en: optionalText(TITLE_MAX),
    description_pt: optionalText(1000),
    description_en: optionalText(1000),
  })
  .refine(inOneLanguage("title_pt", "title_en"), { path: ["title_pt"], message: "oneLanguage" })
  .transform((value): ModuleInput => ({
    title: { pt: value.title_pt, en: value.title_en },
    description: { pt: value.description_pt, en: value.description_en },
  }));

/** Fields every kind of material has. `is_published` and `trainer_only` come from switches. */
export const detailFields = [
  "title_pt",
  "title_en",
  "description_pt",
  "description_en",
  "edition_id",
] as const;

const details = {
  title_pt: optionalText(TITLE_MAX),
  title_en: optionalText(TITLE_MAX),
  description_pt: optionalText(1000),
  description_en: optionalText(1000),
  // "" means every edition of the course; otherwise the one edition that shows the material.
  edition_id: optionalId,
  is_published: z.boolean("required"),
  // Absent means no: what every material was before the option existed.
  trainer_only: z.boolean("required").default(false),
};

type Details = {
  title_pt: string;
  title_en: string;
  description_pt: string;
  description_en: string;
  edition_id: string | null;
  is_published: boolean;
  trainer_only: boolean;
};

const toDetails = (value: Details) => ({
  title: { pt: value.title_pt, en: value.title_en },
  description: { pt: value.description_pt, en: value.description_en },
  editionId: value.edition_id,
  isPublished: value.is_published,
  trainerOnly: value.trainer_only,
});

const titled = { path: ["title_pt"], message: "oneLanguage" };

/**
 * An address field checked by the same parser that later builds the frame or the link. Each
 * language has its own, and either may be left empty (see `inOneLanguage` below).
 */
const address = (accepts: (value: string) => unknown, message: string) =>
  z
    .string("required")
    .trim()
    .max(2000, "tooLong")
    .refine((value) => value === "" || accepts(value) !== null, message);

/** The names of the address fields. */
export const urlFields = ["url_pt", "url_en"] as const;

const withUrl = <Kind extends "video" | "embed" | "link">(
  kind: Kind,
  accepts: (value: string) => unknown,
  message: string,
) =>
  z
    .object({ ...details, url_pt: address(accepts, message), url_en: address(accepts, message) })
    .refine(inOneLanguage("title_pt", "title_en"), titled)
    .refine(inOneLanguage("url_pt", "url_en"), { path: ["url_pt"], message: "oneLanguage" })
    .transform((value): MaterialInput => ({
      kind,
      url: { pt: value.url_pt, en: value.url_en },
      ...toDetails(value),
    }));

export const materialSchemas = {
  video: withUrl("video", parseVideoUrl, "videoUrl"),
  embed: withUrl("embed", parseDocumentUrl, "documentUrl"),
  link: withUrl("link", parseExternalLink, "url"),
  page: z
    .object({ ...details, body_pt: longText(BODY_MAX), body_en: longText(BODY_MAX) })
    .refine(inOneLanguage("title_pt", "title_en"), titled)
    .refine(inOneLanguage("body_pt", "body_en"), { path: ["body_pt"], message: "oneLanguage" })
    .transform((value): MaterialInput => ({
      kind: "page",
      body: { pt: value.body_pt, en: value.body_en },
      ...toDetails(value),
    })),
  // The questions of a quiz travel apart and have a schema of their own.
  quiz: z
    .object(details)
    .refine(inOneLanguage("title_pt", "title_en"), titled)
    .transform((value): MaterialInput => ({ kind: "quiz", ...toDetails(value) })),
} as const;

export type EditableKind = keyof typeof materialSchemas;

export function isEditableKind(value: unknown): value is EditableKind {
  return typeof value === "string" && Object.hasOwn(materialSchemas, value);
}

/** Title and settings of an uploaded file (the file itself is handled separately). */
export const fileDetailsSchema = z
  .object(details)
  .refine(inOneLanguage("title_pt", "title_en"), titled)
  .transform(toDetails);

/** The fields that carry an uploaded file of each language, and what it was called. */
export const uploadFields = [
  "storage_path_pt",
  "original_name_pt",
  "storage_path_en",
  "original_name_en",
] as const;

const upload = {
  storage_path_pt: z.string("required"),
  original_name_pt: z.string("required").max(300, "tooLong"),
  storage_path_en: z.string("required"),
  original_name_en: z.string("required").max(300, "tooLong"),
};

/** A new uploaded file: where the browser put it, and what it was called. */
export const fileMaterialSchema = z
  .object({ ...details, ...upload, module_id: z.string("required").min(1, "required") })
  .refine(inOneLanguage("title_pt", "title_en"), titled)
  .refine(inOneLanguage("storage_path_pt", "storage_path_en"), {
    path: ["storage_path_pt"],
    message: "fileRequired",
  })
  .transform((value): FileMaterialInput => ({
    moduleId: value.module_id,
    files: {
      ...(value.storage_path_pt
        ? {
            pt: {
              storagePath: value.storage_path_pt,
              originalName: value.original_name_pt || value.storage_path_pt,
            },
          }
        : {}),
      ...(value.storage_path_en
        ? {
            en: {
              storagePath: value.storage_path_en,
              originalName: value.original_name_en || value.storage_path_en,
            },
          }
        : {}),
    },
    ...toDetails(value),
  }));
