import type { Locale } from "@/config/site";
import { inviteUsers, type InviteMode, type InviteResult } from "@/features/users/operations";
import type { Client, RequestStatus } from "@/lib/dal/types";
import { isUuid } from "@/lib/ids";

/**
 * Stores an information request from the public form.
 *
 * It runs with the secret-key client, because visitors have no write access to the table.
 * The limits below keep a flood of submissions from filling the back-office: they are checked
 * against the table itself, so they need no extra infrastructure and hold across servers.
 */

export const MAX_REQUESTS_PER_EMAIL_PER_DAY = 3;
export const MAX_REQUESTS_PER_HOUR = 30;

export type InfoRequestInput = {
  name: string;
  email: string;
  organisation?: string;
  courseId?: string;
  /** The field the request is about: set by the "courses coming soon" cards. */
  areaId?: string;
  message?: string;
  locale: Locale;
};

export type SubmitResult = "stored" | "rate_limited" | "failed";

/** A registration for a course, from the course's registration form. */
export type RegistrationInput = {
  courseId: string;
  name: string;
  /** YYYY-MM-DD. */
  birthDate: string;
  email: string;
  phone: string;
  school?: string;
  locale: Locale;
};

/** "full": every place is taken. "closed": the course is not on the public site. */
export type RegistrationResult = SubmitResult | "full" | "closed";

/** The limits every public form shares, counted over requests and registrations together. */
async function withinLimits(
  admin: Client,
  email: string,
): Promise<"ok" | "rate_limited" | "failed"> {
  const now = Date.now();
  const dayAgo = new Date(now - 24 * 60 * 60 * 1000).toISOString();
  const hourAgo = new Date(now - 60 * 60 * 1000).toISOString();

  const [sameEmail, everyone] = await Promise.all([
    admin
      .from("info_requests")
      .select("id", { count: "exact", head: true })
      .eq("email", email)
      .gte("created_at", dayAgo),
    admin
      .from("info_requests")
      .select("id", { count: "exact", head: true })
      .gte("created_at", hourAgo),
  ]);
  if (sameEmail.error || everyone.error) return "failed";
  if ((sameEmail.count ?? 0) >= MAX_REQUESTS_PER_EMAIL_PER_DAY) return "rate_limited";
  if ((everyone.count ?? 0) >= MAX_REQUESTS_PER_HOUR) return "rate_limited";
  return "ok";
}

export async function submitInfoRequest(
  admin: Client,
  input: InfoRequestInput,
): Promise<SubmitResult> {
  const email = input.email.trim().toLowerCase();
  const limits = await withinLimits(admin, email);
  if (limits !== "ok") return limits;

  // Only keep a course reference that points at a course on the public site.
  let courseId: string | null = null;
  if (input.courseId) {
    const { data } = await admin
      .from("courses")
      .select("id")
      .eq("id", input.courseId)
      .eq("status", "published")
      .maybeSingle();
    courseId = data?.id ?? null;
  }

  // And only a field that exists.
  let areaId: string | null = null;
  if (input.areaId) {
    const { data } = await admin.from("areas").select("id").eq("id", input.areaId).maybeSingle();
    areaId = data?.id ?? null;
  }

  const { error } = await admin.from("info_requests").insert({
    name: input.name.trim(),
    email,
    organisation: input.organisation?.trim() || null,
    course_id: courseId,
    area_id: areaId,
    message: input.message?.trim() || null,
    locale: input.locale,
  });
  return error ? "failed" : "stored";
}

/**
 * Stores a registration, with the secret-key client. The database counts the places and stores
 * it in one step (add_course_registration), so two people cannot both take the last place.
 */
export async function submitRegistration(
  admin: Client,
  input: RegistrationInput,
): Promise<RegistrationResult> {
  if (!isUuid(input.courseId)) return "closed";
  const email = input.email.trim().toLowerCase();
  const limits = await withinLimits(admin, email);
  if (limits !== "ok") return limits;

  const { data, error } = await admin.rpc("add_course_registration", {
    p_course_id: input.courseId,
    p_name: input.name,
    p_email: email,
    p_birth_date: input.birthDate,
    p_phone: input.phone,
    p_school: input.school ?? "",
    p_locale: input.locale,
  });
  if (error) return "failed";
  if (data === "stored" || data === "full" || data === "closed") return data;
  return "failed";
}

/**
 * Marks a request as new, contacted, invited or archived, with the trainer's own client.
 * Anything but "new" records who handled it and when.
 */
export async function setRequestStatus(
  trainer: Client,
  id: string,
  status: RequestStatus,
  handledBy: string,
): Promise<boolean> {
  if (!isUuid(id)) return false;
  const handled = status !== "new";
  const { data, error } = await trainer
    .from("info_requests")
    .update({
      status,
      handled_by: handled ? handledBy : null,
      handled_at: handled ? new Date().toISOString() : null,
    })
    .eq("id", id)
    .select("id")
    .maybeSingle();
  return !error && Boolean(data);
}

export async function deleteRequest(trainer: Client, id: string): Promise<boolean> {
  if (!isUuid(id)) return false;
  const { data, error } = await trainer.from("info_requests").delete().eq("id", id).select("id");
  return !error && data.length > 0;
}

/**
 * Invites the person who sent a request, using the name, address and language they gave, and
 * marks the request as invited. Returns null when the request cannot be read (it does not
 * exist, or the caller is not a trainer).
 */
export async function inviteFromRequest(
  admin: Client,
  trainer: Client,
  input: {
    requestId: string;
    courseIds: string[];
    /** The edition to join, per course. A course without one here means its default edition. */
    editionIds?: Record<string, string>;
    mode: InviteMode;
    invitedBy: string;
  },
): Promise<InviteResult | null> {
  if (!isUuid(input.requestId)) return null;
  const { data: request } = await trainer
    .from("info_requests")
    .select("id, name, email, locale")
    .eq("id", input.requestId)
    .maybeSingle();
  if (!request) return null;

  const [result] = await inviteUsers(admin, trainer, {
    emails: [request.email],
    fullName: request.name,
    locale: request.locale === "en" ? "en" : "pt",
    role: "learner",
    courseIds: input.courseIds,
    editionIds: input.editionIds,
    mode: input.mode,
    invitedBy: input.invitedBy,
  });
  if (!result) return null;
  if (result.outcome !== "failed") {
    await setRequestStatus(trainer, request.id, "invited", input.invitedBy);
  }
  return result;
}
