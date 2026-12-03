import { z } from "zod";
import { today } from "@/lib/dates";
import {
  chosenId,
  email,
  localeChoice,
  optionalId,
  optionalText,
  requiredDate,
  requiredText,
} from "@/lib/validation/rules";
import { MESSAGE_MAX, PHONE_MAX } from "./constants";
import type { InfoRequestInput, RegistrationInput } from "./operations";

// Kept here too, so server code has one place to import from.
export {
  infoRequestFields,
  interestFields,
  MESSAGE_MAX,
  registrationFields,
  TRAP_FIELD,
} from "./constants";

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

/** A date of birth: a real day, from 1900 on and not after today. */
const birthDate = requiredDate.refine(
  (value) => value >= "1900-01-01" && value <= today(),
  "birthDate",
);

/**
 * Digits, spaces, brackets, dots and dashes, and at most one "+" before the first digit
 * ("+351 912 345 678", "(+351) 22-123-4567"): 6 to 15 digits in all.
 */
const phone = z
  .string("required")
  .trim()
  .min(1, "required")
  .max(PHONE_MAX, "tooLong")
  .refine((value) => {
    const digits = value.replace(/\D/g, "").length;
    const plus = value.indexOf("+");
    return (
      /^[\d\s().+-]+$/.test(value) &&
      value.lastIndexOf("+") === plus &&
      (plus === -1 || plus < value.search(/\d/)) &&
      digits >= 6 &&
      digits <= 15
    );
  }, "phone");

/** Registering for a course: the course comes from the page, so it is required. */
export const registrationSchema = z
  .object({
    name: requiredText(200),
    birth_date: birthDate,
    email,
    phone,
    school: optionalText(200),
    course_id: chosenId,
    locale: localeChoice,
    consent,
  })
  .transform((value): RegistrationInput => ({
    courseId: value.course_id,
    name: value.name,
    birthDate: value.birth_date,
    email: value.email,
    phone: value.phone,
    school: value.school || undefined,
    locale: value.locale,
  }));

export const requestStatusSchema = z.enum(["new", "contacted", "invited", "archived"], "choose");
