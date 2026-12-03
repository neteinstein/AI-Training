import { z } from "zod";
import {
  chosenId,
  email,
  localeChoice,
  optionalId,
  optionalText,
  requiredText,
} from "@/lib/validation/rules";
import { MESSAGE_MAX } from "./constants";
import type { InfoRequestInput } from "./operations";

// Kept here too, so server code has one place to import from.
export { infoRequestFields, interestFields, MESSAGE_MAX, TRAP_FIELD } from "./constants";

// The form's checkbox: without it we may not write back.
const consent = z.boolean("consent").refine((value) => value, "consent");

export const infoRequestSchema = z
  .object({
    name: requiredText(200),
    email,
    organisation: optionalText(200),
    course_id: optionalId,
    message: optionalText(MESSAGE_MAX),
    locale: localeChoice,
    consent,
  })
  .transform((value): InfoRequestInput => ({
    name: value.name,
    email: value.email,
    organisation: value.organisation || undefined,
    courseId: value.course_id ?? undefined,
    message: value.message || undefined,
    locale: value.locale,
  }));

/** Interest in a field that has no course yet: the field is the point, so it is required. */
export const interestSchema = z
  .object({
    name: requiredText(200),
    email,
    area_id: chosenId,
    message: optionalText(MESSAGE_MAX),
    locale: localeChoice,
    consent,
  })
  .transform((value): InfoRequestInput => ({
    name: value.name,
    email: value.email,
    areaId: value.area_id,
    message: value.message || undefined,
    locale: value.locale,
  }));

export const requestStatusSchema = z.enum(["new", "contacted", "invited", "archived"], "choose");
