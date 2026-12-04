import { htmlLang, type Locale } from "@/config/site";

/**
 * A course price in euros, as the reader's language writes it: "80 €" in Portuguese, "€80" in
 * English, with cents only when there are some ("80,50 €"). Formatted for pt-PT, not plain
 * "pt", which writes "€ 80" the Brazilian way.
 */
export function formatPrice(locale: Locale, euros: number): string {
  const cents = Number.isInteger(euros) ? 0 : 2;
  return new Intl.NumberFormat(htmlLang[locale], {
    style: "currency",
    currency: "EUR",
    minimumFractionDigits: cents,
    maximumFractionDigits: cents,
  }).format(euros);
}
