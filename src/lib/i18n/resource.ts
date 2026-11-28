import { locales, type Locale } from "@/config/site";

/** The columns of a material that hold its resource, in both languages. */
export type ResourceColumns = {
  url: string | null;
  url_en: string | null;
  storage_path: string | null;
  storage_path_en: string | null;
  file_name: string | null;
  file_name_en: string | null;
  mime_type: string | null;
  mime_type_en: string | null;
  size_bytes: number | null;
  size_bytes_en: number | null;
};

/** One language's version of a file, video, document or link. */
export type Resource = {
  url: string | null;
  storagePath: string | null;
  fileName: string | null;
  mimeType: string | null;
  sizeBytes: number | null;
};

/**
 * What a material holds in one language. Portuguese is the default and lives in the plain
 * columns (`url`, `storage_path`, ...); English has its own, ending in `_en`.
 */
export function resourceIn(row: ResourceColumns, lang: Locale): Resource {
  return lang === "pt"
    ? {
        url: row.url,
        storagePath: row.storage_path,
        fileName: row.file_name,
        mimeType: row.mime_type,
        sizeBytes: row.size_bytes,
      }
    : {
        url: row.url_en,
        storagePath: row.storage_path_en,
        fileName: row.file_name_en,
        mimeType: row.mime_type_en,
        sizeBytes: row.size_bytes_en,
      };
}

const isThere = (resource: Resource) => resource.url !== null || resource.storagePath !== null;

/** The languages a material has a resource in, Portuguese first. */
export function resourceLanguages(row: ResourceColumns): Locale[] {
  return locales.filter((lang) => isThere(resourceIn(row, lang)));
}

export type PickedResource = Resource & {
  /** Language the resource is in. */
  lang: Locale;
  /** True when the requested language has none and the other one is shown instead. */
  isFallback: boolean;
};

/**
 * The resource to show someone using `locale`: theirs when it exists, else the other
 * language's. Null when the material has no resource at all.
 */
export function pickResource(row: ResourceColumns, locale: Locale): PickedResource | null {
  for (const lang of [locale, ...locales.filter((candidate) => candidate !== locale)]) {
    const resource = resourceIn(row, lang);
    if (isThere(resource)) return { ...resource, lang, isFallback: lang !== locale };
  }
  return null;
}
