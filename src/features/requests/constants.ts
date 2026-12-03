/**
 * Values the request form needs in the browser. This file must not import the validation
 * library: anything a Client Component imports ends up in the browser bundle.
 */

export const infoRequestFields = ["name", "email", "organisation", "course_id", "message"] as const;

/** The "register your interest" form of a field with no course yet. */
export const interestFields = ["name", "email", "area_id", "message"] as const;

/** The registration form of a course. The school is optional. */
export const registrationFields = [
  "name",
  "birth_date",
  "email",
  "phone",
  "school",
  "course_id",
] as const;

/** The longest phone number the form and the database accept, spaces and signs included. */
export const PHONE_MAX = 40;

/**
 * Name of the form's hidden trap field. People never see it; programs that fill in every field
 * do, and their submission is quietly dropped.
 */
export const TRAP_FIELD = "website";

export const MESSAGE_MAX = 4000;
