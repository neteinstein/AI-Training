import { areaColors, defaultLocale, type AreaColor, type Locale } from "@/config/site";
import { parseEmbed, type ParsedEmbed } from "@/lib/embeds/parse";
import { isUuid } from "@/lib/ids";
import { pickLocalized, translationGaps } from "@/lib/i18n/localized";
import { pickResource, resourceIn, resourceLanguages } from "@/lib/i18n/resource";
import { levelStep } from "./catalog-queries";
import { coursesRunBy, runsCourse, type CourseViewer } from "./course-access";
import type { Bilingual } from "./mutations";
import { byEditionOrder, bySortOrder } from "./order";
import type { Client, CourseStatus, MaterialKind, RequestStatus, Tables, UserRole } from "./types";

/**
 * What the back-office reads. These queries are meant for a trainer's client. Row Level
 * Security still decides what comes back, so with anyone else's client they return no more
 * than that person may see anyway (their own profile, the public courses).
 * Editing screens get both languages; lists get the interface language.
 */

type EditionRow = Tables["editions"]["Row"];
type MaterialRow = Tables["materials"]["Row"];
type ProfileRow = Tables["profiles"]["Row"];

function both(row: Record<string, unknown>, field: string): Bilingual {
  const read = (lang: Locale) => {
    const value = row[`${field}_${lang}`];
    return typeof value === "string" ? value : "";
  };
  return { pt: read("pt"), en: read("en") };
}

const toLocale = (value: string | null): Locale => (value === "en" ? "en" : "pt");
const toColor = (value: string): AreaColor =>
  (areaColors as readonly string[]).includes(value) ? (value as AreaColor) : "forest";
const countOf = (rows: { count: number }[] | null | undefined): number => rows?.[0]?.count ?? 0;

function check(what: string, error: { message: string } | null): void {
  if (error) throw new Error(`${what}: ${error.message}`);
}

// ---------------------------------------------------------------------------------------------
// Areas and levels
// ---------------------------------------------------------------------------------------------

export type TrainerArea = {
  id: string;
  slug: string;
  name: Bilingual;
  description: Bilingual;
  color: AreaColor;
  icon: string;
  /** Courses of any status. An area with courses cannot be deleted. */
  courseCount: number;
};

export async function fetchTrainerAreas(client: Client): Promise<TrainerArea[]> {
  const { data, error } = await client
    .from("areas")
    .select("*, courses(count)")
    .order("sort_order")
    .order("slug");
  check("areas", error);
  return (data ?? []).map((row) => ({
    id: row.id,
    slug: row.slug,
    name: both(row, "name"),
    description: both(row, "description"),
    color: toColor(row.color),
    icon: row.icon,
    courseCount: countOf(row.courses),
  }));
}

export type TrainerLevel = {
  id: string;
  slug: string;
  name: Bilingual;
  description: Bilingual;
  step: 1 | 2 | 3;
  courseCount: number;
};

export async function fetchTrainerLevels(client: Client): Promise<TrainerLevel[]> {
  const { data, error } = await client
    .from("levels")
    .select("*, courses(count)")
    .order("sort_order")
    .order("slug");
  check("levels", error);
  const rows = data ?? [];
  return rows.map((row, index) => ({
    id: row.id,
    slug: row.slug,
    name: both(row, "name"),
    description: both(row, "description"),
    step: levelStep(index, rows.length),
    courseCount: countOf(row.courses),
  }));
}

// ---------------------------------------------------------------------------------------------
// Courses
// ---------------------------------------------------------------------------------------------

export type TrainerCourseRow = {
  id: string;
  slug: string;
  status: CourseStatus;
  title: string;
  /** Languages some text of the course has not been translated into. */
  gaps: Locale[];
  area: { id: string; name: string; color: AreaColor; icon: string };
  level: { id: string; name: string; step: 1 | 2 | 3 };
  durationHours: number | null;
  learnerCount: number;
  /** Who teaches it, by name. */
  trainers: string[];
  updatedAt: string;
};

/**
 * The courses the trainer runs, in the order the public site shows them: every course for a
 * global trainer, the ones given to them for an assigned one.
 */
export async function fetchTrainerCourses(
  client: Client,
  viewer: CourseViewer,
  locale: Locale,
): Promise<TrainerCourseRow[]> {
  const [courses, areas, levels, teaching, run] = await Promise.all([
    client.from("courses").select("*, enrollments(count)").order("sort_order").order("slug"),
    client.from("areas").select("*"),
    client.from("levels").select("*").order("sort_order").order("slug"),
    // Only people who are trainers now: a row of someone who is a learner again does not count.
    client
      .from("course_trainers")
      .select("course_id, profiles!course_trainers_user_id_fkey!inner(full_name, email, role)")
      .eq("profiles.role", "trainer"),
    coursesRunBy(client, viewer),
  ]);
  check("courses", courses.error);
  check("areas", areas.error);
  check("levels", levels.error);
  check("course trainers", teaching.error);

  const trainersOf = new Map<string, string[]>();
  for (const row of teaching.data ?? []) {
    const name = row.profiles.full_name || row.profiles.email;
    trainersOf.set(row.course_id, [...(trainersOf.get(row.course_id) ?? []), name]);
  }

  const areaById = new Map((areas.data ?? []).map((row) => [row.id, row]));
  const levelRows = levels.data ?? [];
  const levelById = new Map(
    levelRows.map((row, index) => [row.id, { row, step: levelStep(index, levelRows.length) }]),
  );

  // The database shows anyone signed in the published courses, run or not.
  return (courses.data ?? []).flatMap((row) => {
    if (!runsCourse(run, row.id)) return [];
    const area = areaById.get(row.area_id);
    const level = levelById.get(row.level_id);
    if (!area || !level) return [];
    return [
      {
        id: row.id,
        slug: row.slug,
        status: row.status,
        title: pickLocalized(row, "title", locale),
        gaps: translationGaps(row, ["title", "summary", "description"]),
        area: {
          id: area.id,
          name: pickLocalized(area, "name", locale),
          color: toColor(area.color),
          icon: area.icon,
        },
        level: {
          id: level.row.id,
          name: pickLocalized(level.row, "name", locale),
          step: level.step,
        },
        durationHours: row.duration_hours,
        learnerCount: countOf(row.enrollments),
        trainers: (trainersOf.get(row.id) ?? []).sort((a, b) =>
          a.localeCompare(b, "pt", { sensitivity: "base" }),
        ),
        updatedAt: row.updated_at,
      },
    ];
  });
}

export type TrainerCourse = {
  id: string;
  slug: string;
  status: CourseStatus;
  areaId: string;
  levelId: string;
  title: Bilingual;
  summary: Bilingual;
  /** Markdown. */
  description: Bilingual;
  durationHours: number | null;
  /** YYYY-MM-DD. Null only for courses created before the field existed. */
  startsOn: string | null;
  location: string | null;
  /** The most registrations the course takes, or null for no limit. */
  maxRegistrations: number | null;
  /** Euros per person: 0 for a free course, null while the price is not set. */
  price: number | null;
  isFullyBooked: boolean;
  publishedAt: string | null;
  updatedAt: string;
  learnerCount: number;
};

/**
 * One course, or null when the trainer does not run it: a published course is readable by
 * anyone signed in, but an assigned trainer has no business with one not given to them.
 */
export async function fetchTrainerCourse(
  client: Client,
  viewer: CourseViewer,
  id: string,
): Promise<TrainerCourse | null> {
  if (!isUuid(id)) return null;
  const [{ data: row, error }, run] = await Promise.all([
    client.from("courses").select("*, enrollments(count)").eq("id", id).maybeSingle(),
    coursesRunBy(client, viewer),
  ]);
  check("course", error);
  if (!row || !runsCourse(run, row.id)) return null;
  return {
    id: row.id,
    slug: row.slug,
    status: row.status,
    areaId: row.area_id,
    levelId: row.level_id,
    title: both(row, "title"),
    summary: both(row, "summary"),
    description: both(row, "description"),
    durationHours: row.duration_hours,
    startsOn: row.starts_on,
    location: row.location,
    maxRegistrations: row.max_registrations,
    price: row.price,
    isFullyBooked: row.is_fully_booked,
    publishedAt: row.published_at,
    updatedAt: row.updated_at,
    learnerCount: countOf(row.enrollments),
  };
}

/** An edition to choose from. Days are written "2027-01-31". */
export type EditionOption = {
  id: string;
  name: string;
  startsOn: string | null;
  endsOn: string | null;
  /** Where the course's new learners go when nothing else is chosen. */
  isDefault: boolean;
};

const toEditionOption = (row: EditionRow, locale: Locale): EditionOption => ({
  id: row.id,
  name: pickLocalized(row, "name", locale),
  startsOn: row.starts_on,
  endsOn: row.ends_on,
  isDefault: row.is_default,
});

export type CourseOption = {
  id: string;
  title: string;
  status: CourseStatus;
  areaName: string;
  /** In display order. A course always has at least one. */
  editions: EditionOption[];
};

/**
 * Courses to choose from when inviting or enrolling someone, each with its editions. Every
 * course the client may read, published ones included: for a global trainer's pages only.
 */
export async function fetchCourseOptions(client: Client, locale: Locale): Promise<CourseOption[]> {
  const [courses, editions] = await Promise.all([
    client
      .from("courses")
      .select("id, status, title_pt, title_en, sort_order, slug, areas(name_pt, name_en)")
      .order("sort_order")
      .order("slug"),
    client.from("editions").select("*"),
  ]);
  check("courses", courses.error);
  check("editions", editions.error);

  const byCourse = new Map<string, EditionRow[]>();
  for (const row of [...(editions.data ?? [])].sort(byEditionOrder)) {
    byCourse.set(row.course_id, [...(byCourse.get(row.course_id) ?? []), row]);
  }
  return (courses.data ?? []).map((row) => ({
    id: row.id,
    status: row.status,
    title: pickLocalized(row, "title", locale),
    areaName: pickLocalized(row.areas, "name", locale),
    editions: (byCourse.get(row.id) ?? []).map((edition) => toEditionOption(edition, locale)),
  }));
}

// ---------------------------------------------------------------------------------------------
// Editions
// ---------------------------------------------------------------------------------------------

export type TrainerEdition = {
  id: string;
  name: Bilingual;
  /** Days as "2027-01-31". */
  startsOn: string | null;
  endsOn: string | null;
  /** Shown on the public page of the course. */
  isListed: boolean;
  /** Where the course's new learners go when no edition is named. */
  isDefault: boolean;
  /** An edition with learners cannot be deleted. */
  learnerCount: number;
  /** Materials only this edition shows. */
  ownMaterials: number;
  /** Materials of the course this edition does not show. */
  hiddenMaterials: number;
};

/** A course's editions, in display order, with what each holds. */
export async function fetchCourseEditions(
  client: Client,
  courseId: string,
): Promise<TrainerEdition[]> {
  if (!isUuid(courseId)) return [];
  const [editions, enrolled] = await Promise.all([
    client
      .from("editions")
      .select("*, edition_hidden_materials(material_id)")
      .eq("course_id", courseId),
    client.from("enrollments").select("edition_id").eq("course_id", courseId),
  ]);
  check("editions", editions.error);
  check("enrollments", enrolled.error);
  const rows = [...(editions.data ?? [])].sort(byEditionOrder);

  // Materials are counted apart: an edition relates to materials in two ways (its own, and
  // the ones it hides), and a query that embeds one in the other would have to choose.
  const own = new Map<string, number>();
  if (rows.length > 0) {
    const { data, error } = await client
      .from("materials")
      .select("edition_id")
      .in(
        "edition_id",
        rows.map((row) => row.id),
      );
    check("materials", error);
    for (const row of data ?? []) {
      if (row.edition_id) own.set(row.edition_id, (own.get(row.edition_id) ?? 0) + 1);
    }
  }
  const learners = new Map<string, number>();
  for (const row of enrolled.data ?? []) {
    learners.set(row.edition_id, (learners.get(row.edition_id) ?? 0) + 1);
  }

  return rows.map((row) => ({
    id: row.id,
    name: both(row, "name"),
    startsOn: row.starts_on,
    endsOn: row.ends_on,
    isListed: row.is_listed,
    isDefault: row.is_default,
    learnerCount: learners.get(row.id) ?? 0,
    ownMaterials: own.get(row.id) ?? 0,
    hiddenMaterials: row.edition_hidden_materials.length,
  }));
}

// ---------------------------------------------------------------------------------------------
// Course content
// ---------------------------------------------------------------------------------------------

export type StoredFile = { name: string; mimeType: string; sizeBytes: number };

export type BuilderMaterial = {
  id: string;
  kind: MaterialKind;
  title: Bilingual;
  description: Bilingual;
  /** Languages the material's video, document, file or link exists in; empty for text. */
  languages: Locale[];
  isPublished: boolean;
  /** Only trainers see it; learners never do, published or not. */
  trainerOnly: boolean;
  /** The address of each language's version as stored, for videos, documents and links. */
  urls: Bilingual;
  /** Frame details of the default version, when it is a supported video or Google document. */
  embed: ParsedEmbed | null;
  /** The default version's file (the other language's when it has no Portuguese one). */
  file: StoredFile | null;
  /** Each language's file, for uploads. */
  files: Record<Locale, StoredFile | null>;
  /** Languages the title, description or text has not been translated into. */
  gaps: Locale[];
  /** The one edition that shows the material; null when every edition of the course does. */
  editionId: string | null;
  /** Editions that do not show this material of the course. */
  hiddenIn: string[];
};

export type BuilderModule = {
  id: string;
  title: Bilingual;
  description: Bilingual;
  gaps: Locale[];
  materials: BuilderMaterial[];
};

function storedFile(row: MaterialRow, lang: Locale): StoredFile | null {
  const resource = resourceIn(row, lang);
  return row.kind === "file" && resource.fileName
    ? {
        name: resource.fileName,
        mimeType: resource.mimeType ?? "application/octet-stream",
        sizeBytes: resource.sizeBytes ?? 0,
      }
    : null;
}

function toBuilderMaterial(row: MaterialRow, hiddenIn: string[] = []): BuilderMaterial {
  const shown = pickResource(row, defaultLocale);
  const files = { pt: storedFile(row, "pt"), en: storedFile(row, "en") };
  return {
    id: row.id,
    kind: row.kind,
    title: both(row, "title"),
    description: both(row, "description"),
    languages: resourceLanguages(row),
    isPublished: row.is_published,
    trainerOnly: row.trainer_only,
    urls: { pt: row.url ?? "", en: row.url_en ?? "" },
    embed:
      (row.kind === "video" || row.kind === "embed") && shown?.url
        ? parseEmbed(row.kind, shown.url)
        : null,
    file: row.kind === "file" ? (files[shown?.lang ?? "pt"] ?? null) : null,
    files,
    gaps: translationGaps(row, ["title", "description", "body"]),
    editionId: row.edition_id,
    hiddenIn,
  };
}

/**
 * A course's modules with all their materials, in order: hidden ones included, and those of
 * every edition, each saying which edition shows it and which ones hide it.
 */
export async function fetchCourseBuilder(
  client: Client,
  courseId: string,
): Promise<BuilderModule[]> {
  if (!isUuid(courseId)) return [];
  const [modules, editions] = await Promise.all([
    client.from("modules").select("*, materials(*)").eq("course_id", courseId),
    client
      .from("editions")
      .select("id, edition_hidden_materials(material_id)")
      .eq("course_id", courseId),
  ]);
  check("modules", modules.error);
  check("editions", editions.error);

  const hiddenIn = new Map<string, string[]>();
  for (const edition of editions.data ?? []) {
    for (const { material_id } of edition.edition_hidden_materials) {
      hiddenIn.set(material_id, [...(hiddenIn.get(material_id) ?? []), edition.id]);
    }
  }
  return [...(modules.data ?? [])].sort(bySortOrder).map((module) => ({
    id: module.id,
    title: both(module, "title"),
    description: both(module, "description"),
    gaps: translationGaps(module, ["title", "description"]),
    materials: [...module.materials]
      .sort(bySortOrder)
      .map((row) => toBuilderMaterial(row, hiddenIn.get(row.id))),
  }));
}

export type EditableMaterial = BuilderMaterial & {
  moduleId: string;
  courseId: string;
  /** Markdown, for text pages. */
  body: Bilingual;
};

/** One material with everything its edit form needs. */
export async function fetchEditableMaterial(
  client: Client,
  id: string,
): Promise<EditableMaterial | null> {
  if (!isUuid(id)) return null;
  const { data: row, error } = await client
    .from("materials")
    .select("*, modules(course_id)")
    .eq("id", id)
    .maybeSingle();
  check("material", error);
  if (!row) return null;
  return {
    ...toBuilderMaterial(row),
    moduleId: row.module_id,
    courseId: row.modules.course_id,
    body: both(row, "body"),
  };
}

// ---------------------------------------------------------------------------------------------
// People
// ---------------------------------------------------------------------------------------------

export type Person = {
  id: string;
  email: string;
  fullName: string;
  /** Invited, but the invitation has not been accepted yet. */
  isPending: boolean;
};

const toPerson = (
  row: Pick<ProfileRow, "id" | "email" | "full_name" | "email_confirmed_at">,
): Person => ({
  id: row.id,
  email: row.email,
  fullName: row.full_name,
  isPending: row.email_confirmed_at === null,
});

const byName = (a: Person, b: Person) =>
  (a.fullName || a.email).localeCompare(b.fullName || b.email, "pt", { sensitivity: "base" });

export type CourseLearner = Person & { role: UserRole; enrolledAt: string; editionId: string };

/** The people enrolled in a course, by name. */
export async function fetchCourseLearners(
  client: Client,
  courseId: string,
): Promise<CourseLearner[]> {
  if (!isUuid(courseId)) return [];
  const { data, error } = await client
    .from("enrollments")
    .select(
      "created_at, edition_id, profiles!enrollments_user_id_fkey(id, email, full_name, role, email_confirmed_at)",
    )
    .eq("course_id", courseId);
  check("enrollments", error);
  return (data ?? [])
    .map((row) => ({
      ...toPerson(row.profiles),
      role: row.profiles.role,
      enrolledAt: row.created_at,
      editionId: row.edition_id,
    }))
    .sort(byName);
}

export type LearnerProgress = {
  /** Materials opened, out of those the learner's edition shows. */
  done: number;
  total: number;
  lastActivityAt: string | null;
};

/**
 * How far each learner of a course is, by user id. Worked out in the database, against what
 * each one's edition shows. Only trainers get an answer: for anyone else the map is empty.
 */
export async function fetchCourseProgress(
  client: Client,
  courseId: string,
): Promise<Map<string, LearnerProgress>> {
  if (!isUuid(courseId)) return new Map();
  const { data, error } = await client.rpc("course_progress", { target_course_id: courseId });
  check("progress", error);
  return new Map(
    (data ?? []).map((row) => [
      row.user_id,
      {
        done: row.done_materials,
        total: row.total_materials,
        lastActivityAt: row.last_activity_at,
      },
    ]),
  );
}

export type MaterialProgress = {
  /** The first time the learner opened it; null when they have not. */
  openedAt: string | null;
  lastOpenedAt: string | null;
  isDone: boolean;
};

/**
 * One learner of a course, material by material: an entry for every material their edition
 * shows, opened or not. Only trainers get an answer.
 */
export async function fetchLearnerProgress(
  client: Client,
  courseId: string,
  userId: string,
): Promise<Map<string, MaterialProgress>> {
  if (!isUuid(courseId) || !isUuid(userId)) return new Map();
  const { data, error } = await client.rpc("learner_progress", {
    target_course_id: courseId,
    target_user_id: userId,
  });
  check("progress", error);
  return new Map(
    (data ?? []).map((row) => [
      row.material_id,
      {
        openedAt: row.opened_at,
        lastOpenedAt: row.last_opened_at,
        isDone: row.completed_at !== null,
      },
    ]),
  );
}

/** A trainer to choose from, saying whether they teach the course in question. */
export type TrainerOption = Person & { teaches: boolean };

/**
 * Every trainer, by name, each saying whether they teach the course. With no course (a new
 * one), nobody does yet.
 */
export async function fetchTrainerOptions(
  client: Client,
  courseId?: string,
): Promise<TrainerOption[]> {
  const [trainers, teaching] = await Promise.all([
    client
      .from("profiles")
      .select("id, email, full_name, email_confirmed_at")
      .eq("role", "trainer"),
    courseId && isUuid(courseId)
      ? client.from("course_trainers").select("user_id").eq("course_id", courseId)
      : { data: [], error: null },
  ]);
  check("profiles", trainers.error);
  check("course trainers", teaching.error);
  const teachers = new Set((teaching.data ?? []).map((row) => row.user_id));
  return (trainers.data ?? [])
    .map((row) => ({ ...toPerson(row), teaches: teachers.has(row.id) }))
    .sort(byName);
}

/** A consultant to choose from, saying whether they consult the course in question. */
export type ConsultantOption = Person & { consults: boolean };

/**
 * Every consultant, by name, each saying whether they were given the course to review. Only a
 * global trainer reads who consults every course, so this is for their eyes.
 */
export async function fetchConsultantOptions(
  client: Client,
  courseId: string,
): Promise<ConsultantOption[]> {
  if (!isUuid(courseId)) return [];
  const [consultants, consulting] = await Promise.all([
    client
      .from("profiles")
      .select("id, email, full_name, email_confirmed_at")
      .eq("role", "consultant"),
    client.from("course_consultants").select("user_id").eq("course_id", courseId),
  ]);
  check("profiles", consultants.error);
  check("course consultants", consulting.error);
  const given = new Set((consulting.data ?? []).map((row) => row.user_id));
  return (consultants.data ?? [])
    .map((row) => ({ ...toPerson(row), consults: given.has(row.id) }))
    .sort(byName);
}

/** Learners who could be added to a course: everyone with an account who is not in it yet. */
export type CourseTrainer = Person & {
  scope: "global" | "assigned";
  /** A global trainer always has the course; an assigned one only when given it. */
  hasCourse: boolean;
};

/**
 * Every trainer, and whether they run this course: global trainers always do, the others only
 * when a global trainer has given it to them. Only a global trainer reads everyone's courses,
 * so this is for their eyes.
 */
export async function fetchCourseTrainers(
  client: Client,
  courseId: string,
): Promise<CourseTrainer[]> {
  if (!isUuid(courseId)) return [];
  const [trainers, given] = await Promise.all([
    client
      .from("profiles")
      .select("id, email, full_name, email_confirmed_at, trainer_scope")
      .eq("role", "trainer"),
    client.from("course_trainers").select("user_id").eq("course_id", courseId),
  ]);
  check("profiles", trainers.error);
  check("course_trainers", given.error);
  const withCourse = new Set((given.data ?? []).map((row) => row.user_id));
  return (trainers.data ?? [])
    .map((row) => ({
      ...toPerson(row),
      scope: row.trainer_scope,
      hasCourse: row.trainer_scope === "global" || withCourse.has(row.id),
    }))
    .sort((a, b) => (a.scope === b.scope ? byName(a, b) : a.scope === "global" ? -1 : 1));
}

export async function fetchPeopleNotEnrolled(client: Client, courseId: string): Promise<Person[]> {
  if (!isUuid(courseId)) return [];
  const [people, enrolled] = await Promise.all([
    client
      .from("profiles")
      .select("id, email, full_name, email_confirmed_at")
      .eq("role", "learner"),
    client.from("enrollments").select("user_id").eq("course_id", courseId),
  ]);
  check("profiles", people.error);
  check("enrollments", enrolled.error);
  const taken = new Set((enrolled.data ?? []).map((row) => row.user_id));
  return (people.data ?? [])
    .filter((row) => !taken.has(row.id))
    .map(toPerson)
    .sort(byName);
}

export type TrainerUserRow = Person & {
  role: UserRole;
  /** For a trainer: every course ("global"), or only those given ("assigned"). */
  trainerScope: "global" | "assigned" | null;
  locale: Locale;
  /** The courses a learner is in, or a consultant was given to review. */
  courseCount: number;
  createdAt: string;
};

type ProfileWithCount = ProfileRow & {
  enrollments: { count: number }[];
  course_consultants: { count: number }[];
};

const toUserRow = (row: ProfileWithCount): TrainerUserRow => ({
  ...toPerson(row),
  role: row.role,
  trainerScope: row.role === "trainer" ? row.trainer_scope : null,
  locale: toLocale(row.locale),
  courseCount: countOf(row.role === "consultant" ? row.course_consultants : row.enrollments),
  createdAt: row.created_at,
});

const PROFILE_WITH_COUNT =
  "*, enrollments!enrollments_user_id_fkey(count), course_consultants!course_consultants_user_id_fkey(count)" as const;

/** Everyone with an account or a pending invitation, newest first. */
export async function fetchTrainerUsers(client: Client): Promise<TrainerUserRow[]> {
  const { data, error } = await client
    .from("profiles")
    .select(PROFILE_WITH_COUNT)
    .order("created_at", { ascending: false })
    .order("email");
  check("profiles", error);
  return (data ?? []).map(toUserRow);
}

export type TrainerUser = TrainerUserRow & {
  courseIds: string[];
  /** The edition the person is in, for each of those courses. */
  editionByCourse: Record<string, string>;
  /** For a trainer: the courses a global trainer has given them. */
  givenCourseIds: string[];
  /** For a consultant: the courses a global trainer has given them to review. */
  consultedCourseIds: string[];
};

export async function fetchTrainerUser(client: Client, id: string): Promise<TrainerUser | null> {
  if (!isUuid(id)) return null;
  const [profile, enrollments, given, consulted] = await Promise.all([
    client.from("profiles").select(PROFILE_WITH_COUNT).eq("id", id).maybeSingle(),
    client.from("enrollments").select("course_id, edition_id").eq("user_id", id),
    client.from("course_trainers").select("course_id").eq("user_id", id),
    client.from("course_consultants").select("course_id").eq("user_id", id),
  ]);
  check("profile", profile.error);
  check("enrollments", enrollments.error);
  check("course_trainers", given.error);
  check("course_consultants", consulted.error);
  if (!profile.data) return null;
  const rows = enrollments.data ?? [];
  return {
    ...toUserRow(profile.data),
    courseIds: rows.map((row) => row.course_id),
    editionByCourse: Object.fromEntries(rows.map((row) => [row.course_id, row.edition_id])),
    givenCourseIds: (given.data ?? []).map((row) => row.course_id),
    consultedCourseIds: (consulted.data ?? []).map((row) => row.course_id),
  };
}

// ---------------------------------------------------------------------------------------------
// Information requests
// ---------------------------------------------------------------------------------------------

export type TrainerRequest = {
  id: string;
  /** "registration": sent from a course's registration form; "info": any other request. */
  kind: "info" | "registration";
  name: string;
  email: string;
  /** For a registration: the school, when given. */
  organisation: string;
  /** Registrations only: YYYY-MM-DD. */
  birthDate: string | null;
  /** Registrations only. */
  phone: string | null;
  message: string;
  /** Language the person used on the site: invitations to them default to it. */
  locale: Locale;
  status: RequestStatus;
  course: { id: string; title: string } | null;
  /** The field the person is interested in, from a "courses coming soon" card. */
  area: { id: string; name: string } | null;
  createdAt: string;
  handledAt: string | null;
  /** The account that already exists for this address, if any. */
  account: { id: string; isPending: boolean } | null;
};

/** Information requests, newest first, optionally only those in one state. */
export async function fetchTrainerRequests(
  client: Client,
  locale: Locale,
  options: { status?: RequestStatus; limit?: number } = {},
): Promise<TrainerRequest[]> {
  let query = client
    .from("info_requests")
    .select("*, courses(id, title_pt, title_en), areas(id, name_pt, name_en)")
    .order("created_at", { ascending: false })
    .limit(options.limit ?? 500);
  if (options.status) query = query.eq("status", options.status);
  const { data, error } = await query;
  check("requests", error);
  const rows = data ?? [];

  const emails = [...new Set(rows.map((row) => row.email))];
  const accounts = new Map<string, { id: string; isPending: boolean }>();
  if (emails.length > 0) {
    const { data: profiles, error: profilesError } = await client
      .from("profiles")
      .select("id, email, email_confirmed_at")
      .in("email", emails);
    check("profiles", profilesError);
    for (const profile of profiles ?? []) {
      accounts.set(profile.email, {
        id: profile.id,
        isPending: profile.email_confirmed_at === null,
      });
    }
  }

  return rows.map((row) => ({
    id: row.id,
    kind: row.kind === "registration" ? "registration" : "info",
    name: row.name,
    email: row.email,
    organisation: row.organisation ?? "",
    birthDate: row.birth_date,
    phone: row.phone,
    message: row.message ?? "",
    locale: toLocale(row.locale),
    status: row.status,
    course: row.courses
      ? { id: row.courses.id, title: pickLocalized(row.courses, "title", locale) }
      : null,
    area: row.areas ? { id: row.areas.id, name: pickLocalized(row.areas, "name", locale) } : null,
    createdAt: row.created_at,
    handledAt: row.handled_at,
    account: accounts.get(row.email) ?? null,
  }));
}

// ---------------------------------------------------------------------------------------------
// Dashboard
// ---------------------------------------------------------------------------------------------

export type Dashboard = {
  courses: Record<CourseStatus, number>;
  /** Learners who have accepted their invitation. */
  activeLearners: number;
  pendingInvitations: number;
  newRequests: number;
  latestRequests: TrainerRequest[];
  pendingPeople: TrainerUserRow[];
};

/**
 * Platform-wide figures, for a global trainer. The courses are every course the client may
 * read, published ones included, so an assigned trainer is sent to their courses instead.
 */
export async function fetchDashboard(client: Client, locale: Locale): Promise<Dashboard> {
  const [courses, learners, pending, pendingPeople, newRequests, latestRequests] =
    await Promise.all([
      client.from("courses").select("status"),
      client
        .from("profiles")
        .select("id", { count: "exact", head: true })
        .eq("role", "learner")
        .not("email_confirmed_at", "is", null),
      client
        .from("profiles")
        .select("id", { count: "exact", head: true })
        .is("email_confirmed_at", null),
      client
        .from("profiles")
        .select(PROFILE_WITH_COUNT)
        .is("email_confirmed_at", null)
        .order("created_at", { ascending: false })
        .limit(5),
      client.from("info_requests").select("id", { count: "exact", head: true }).eq("status", "new"),
      fetchTrainerRequests(client, locale, { status: "new", limit: 5 }),
    ]);
  check("courses", courses.error);
  check("learners", learners.error);
  check("pending", pending.error);
  check("pending people", pendingPeople.error);
  check("requests", newRequests.error);

  const byStatus: Record<CourseStatus, number> = { draft: 0, published: 0, unlisted: 0 };
  for (const row of courses.data ?? []) byStatus[row.status] += 1;

  return {
    courses: byStatus,
    activeLearners: learners.count ?? 0,
    pendingInvitations: pending.count ?? 0,
    newRequests: newRequests.count ?? 0,
    latestRequests,
    pendingPeople: (pendingPeople.data ?? []).map(toUserRow),
  };
}
