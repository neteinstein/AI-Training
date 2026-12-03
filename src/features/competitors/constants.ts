/**
 * The shape of a competitor record, shared by the form (a Client Component) and the server.
 * Kept free of the validation library, which must not reach the browser.
 */

/** Free-text fields, in the order the form and the list show them. */
export const competitorTextFields = [
  "format",
  "workload",
  "schedule",
  "price",
  "funding",
  "certification",
  "audience",
  "topics",
  "approach",
  "assessment",
  "next_edition",
] as const;

export type CompetitorTextField = (typeof competitorTextFields)[number];

/** Subjects a course may or may not say it covers. */
export const coverageFields = [
  "covers_data_protection",
  "covers_ai_act",
  "covers_medical_devices",
  "covers_patient_communication",
  "covers_hands_on_prompting",
  "covers_workflow",
] as const;

export type CoverageField = (typeof coverageFields)[number];

/** "" in a form means "not stated". */
export const coverageValues = ["yes", "partial", "no"] as const;

export type Coverage = (typeof coverageValues)[number];

/** Which kind of professional a course is for; "general" is for anyone, whatever their work. */
export const competitorSectors = ["health", "education", "law", "general"] as const;

export type CompetitorSector = (typeof competitorSectors)[number];

/** How a course is delivered. "" in a form means "not stated". */
export const competitorDeliveries = ["e_learning", "b_learning", "in_person"] as const;

export type CompetitorDelivery = (typeof competitorDeliveries)[number];

export const competitorSources = ["page", "notes"] as const;

export type CompetitorSource = (typeof competitorSources)[number];

export const COMPETITOR_TEXT_MAX = 2000;
