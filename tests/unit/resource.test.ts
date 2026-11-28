import { describe, expect, test } from "vitest";
import { pickResource, resourceLanguages, type ResourceColumns } from "@/lib/i18n/resource";

const empty: ResourceColumns = {
  url: null,
  url_en: null,
  storage_path: null,
  storage_path_en: null,
  file_name: null,
  file_name_en: null,
  mime_type: null,
  mime_type_en: null,
  size_bytes: null,
  size_bytes_en: null,
};

describe("a material's resource in two languages", () => {
  test("readers get their own language when it exists", () => {
    const row = { ...empty, url: "https://example.org/pt", url_en: "https://example.org/en" };
    expect(pickResource(row, "pt")).toMatchObject({
      url: "https://example.org/pt",
      lang: "pt",
      isFallback: false,
    });
    expect(pickResource(row, "en")).toMatchObject({
      url: "https://example.org/en",
      lang: "en",
      isFallback: false,
    });
    expect(resourceLanguages(row)).toEqual(["pt", "en"]);
  });

  test("when theirs is missing they get the other one, flagged", () => {
    const portugueseOnly = { ...empty, url: "https://example.org/pt" };
    expect(pickResource(portugueseOnly, "en")).toMatchObject({ lang: "pt", isFallback: true });
    const englishOnly = { ...empty, url_en: "https://example.org/en" };
    expect(pickResource(englishOnly, "pt")).toMatchObject({ lang: "en", isFallback: true });
    expect(resourceLanguages(englishOnly)).toEqual(["en"]);
  });

  test("a stored file counts as a resource, with its own name and type", () => {
    const row = {
      ...empty,
      storage_path_en: "c/e.pdf",
      file_name_en: "Slides.pdf",
      mime_type_en: "application/pdf",
      size_bytes_en: 10,
    };
    expect(pickResource(row, "en")).toEqual({
      url: null,
      storagePath: "c/e.pdf",
      fileName: "Slides.pdf",
      mimeType: "application/pdf",
      sizeBytes: 10,
      lang: "en",
      isFallback: false,
    });
  });

  test("a material with no resource has none to pick", () => {
    expect(pickResource(empty, "pt")).toBeNull();
    expect(resourceLanguages(empty)).toEqual([]);
  });
});
