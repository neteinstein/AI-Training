/**
 * Every path in the app, without the language prefix (the navigation helpers in
 * src/i18n/navigation.ts add it).
 */
/** "?edition=…" (or "&edition=…" after other parameters), or nothing. */
const editionQuery = (editionId: string | null | undefined, first = true) =>
  editionId ? `${first ? "?" : "&"}edition=${editionId}` : "";

/**
 * "?lang=en&inline=1" and the like, or nothing. Portuguese is the default version of a
 * material's file or link, so only another language is named.
 */
const resourceQuery = (lang?: string, inline = false) => {
  const parts = [lang && lang !== "pt" ? `lang=${lang}` : "", inline ? "inline=1" : ""].filter(
    Boolean,
  );
  return parts.length > 0 ? `?${parts.join("&")}` : "";
};

/** Sections of the home page that other pages link to. */
export const homeSections = {
  courses: "courses",
  howItWorks: "how-it-works",
  faq: "faq",
  contact: "contact",
} as const;

export const routes = {
  home: "/",
  homeSection: (section: keyof typeof homeSections) => `/#${homeSections[section]}`,
  /** The request form on the home page, with a course already chosen. */
  requestInfo: (courseId?: string) =>
    `/${courseId ? `?course=${courseId}` : ""}#${homeSections.contact}`,
  coursesIn: (areaSlug: string) => `/courses?area=${areaSlug}`,
  courses: "/courses",
  course: (slug: string) => `/courses/${slug}`,
  /** The registration form of a published course. */
  courseRegister: (slug: string) => `/courses/${slug}/register`,
  privacy: "/privacy",

  login: "/login",
  forgotPassword: "/forgot-password",
  authConfirm: "/auth/confirm",
  setPassword: "/auth/set-password",

  learn: "/learn",
  /** `previewEdition` is for trainers: the edition whose view of the course they look at. */
  learnCourse: (slug: string, previewEdition?: string | null) =>
    `/learn/courses/${slug}${editionQuery(previewEdition)}`,
  learnMaterial: (slug: string, materialId: string, previewEdition?: string | null) =>
    `/learn/courses/${slug}/materials/${materialId}${editionQuery(previewEdition)}`,
  /** A learner's conversation with the trainers of one of their courses. */
  learnConversation: (slug: string) => `/learn/courses/${slug}/messages`,
  account: "/learn/account",
  /** Not under a language: it answers with a file, not a page. `?inline=1` opens it in the browser. */
  materialDownload: (materialId: string, lang?: string, inline = false) =>
    `/api/materials/${materialId}/download${resourceQuery(lang, inline)}`,
  /** Also not under a language: it sends the browser on to the site a link material points to. */
  materialOpen: (materialId: string, lang?: string) =>
    `/api/materials/${materialId}/open${resourceQuery(lang)}`,

  trainer: "/trainer",
  trainerAreas: "/trainer/areas",
  trainerAreaNew: "/trainer/areas/new",
  trainerArea: (areaId: string) => `/trainer/areas/${areaId}`,
  trainerLevels: "/trainer/levels",
  trainerLevelNew: "/trainer/levels/new",
  trainerLevel: (levelId: string) => `/trainer/levels/${levelId}`,
  trainerCourses: "/trainer/courses",
  trainerCourseNew: "/trainer/courses/new",
  trainerCourse: (courseId: string) => `/trainer/courses/${courseId}`,
  /** The content tab: the whole course, or with `editionId` what one edition shows. */
  trainerCourseContent: (courseId: string, editionId?: string | null) =>
    `/trainer/courses/${courseId}/content${editionQuery(editionId)}`,
  /** The content tab, with one module open and scrolled to. */
  trainerCourseModule: (courseId: string, moduleId: string, editionId?: string | null) =>
    `/trainer/courses/${courseId}/content?module=${moduleId}${editionQuery(editionId, false)}#module-${moduleId}`,
  trainerCourseEditions: (courseId: string) => `/trainer/courses/${courseId}/editions`,
  trainerEditionNew: (courseId: string) => `/trainer/courses/${courseId}/editions/new`,
  trainerEdition: (courseId: string, editionId: string) =>
    `/trainer/courses/${courseId}/editions/${editionId}`,
  trainerCourseLearners: (courseId: string) => `/trainer/courses/${courseId}/learners`,
  /** What the course's consultants wrote about its content. `show: "all"` also lists what was dealt with. */
  trainerCourseFeedback: (courseId: string, show?: "all") =>
    `/trainer/courses/${courseId}/feedback${show ? `?show=${show}` : ""}`,
  /** What one learner of the course has opened. */
  trainerLearnerProgress: (courseId: string, userId: string) =>
    `/trainer/courses/${courseId}/learners/${userId}`,
  trainerModuleNew: (courseId: string) => `/trainer/courses/${courseId}/content/modules/new`,
  trainerModule: (courseId: string, moduleId: string) =>
    `/trainer/courses/${courseId}/content/modules/${moduleId}`,
  /** With `editionId`: a material for that edition only, added from its view of the content. */
  trainerMaterialNew: (
    courseId: string,
    moduleId: string,
    kind: string,
    editionId?: string | null,
  ) =>
    `/trainer/courses/${courseId}/content/materials/new?module=${moduleId}&kind=${kind}${editionQuery(editionId, false)}`,
  /** With `editionId`: opened from that edition's view of the content, and going back to it. */
  trainerMaterial: (courseId: string, materialId: string, editionId?: string | null) =>
    `/trainer/courses/${courseId}/content/materials/${materialId}${editionQuery(editionId)}`,
  trainerUsers: "/trainer/users",
  trainerUserInvite: "/trainer/users/invite",
  trainerUser: (userId: string) => `/trainer/users/${userId}`,
  trainerRequests: "/trainer/requests",
  trainerRequestsIn: (status: string) => `/trainer/requests?status=${status}`,
  trainerInviteTo: (courseId: string) => `/trainer/users/invite?course=${courseId}`,
  /** What learners wrote to their trainers: by default, what the trainer asking has to answer. */
  trainerConversations: "/trainer/messages",
  /**
   * The same list, narrowed or widened. `show: "all"` also lists what needs no answer.
   * `course` is "all" for every course, or the id of one; without it, the trainer's own.
   */
  trainerConversationsWith: (filter: { show?: string | null; course?: string | null }) => {
    const query = [
      filter.show ? `show=${filter.show}` : "",
      filter.course ? `course=${filter.course}` : "",
    ].filter(Boolean);
    return `/trainer/messages${query.length > 0 ? `?${query.join("&")}` : ""}`;
  },
  trainerConversation: (conversationId: string) => `/trainer/messages/${conversationId}`,
  trainerBackup: "/trainer/backup",
  trainerCompetitors: "/trainer/competitors",
  trainerCompetitorsIn: (sector: string) => `/trainer/competitors?sector=${sector}`,
  trainerCompetitorNew: "/trainer/competitors/new",
  /** A new competitor, starting in the sector being looked at (none: health). */
  trainerCompetitorNewIn: (sector: string | null) =>
    sector ? `/trainer/competitors/new?sector=${sector}` : "/trainer/competitors/new",
  trainerCompetitor: (competitorId: string) => `/trainer/competitors/${competitorId}`,
  trainerCompetitorEdit: (competitorId: string) => `/trainer/competitors/${competitorId}/edit`,
  /** Not under a language: the backup page's form posts here and gets a ZIP file back. */
  backupDownload: "/api/trainer/backup",
} as const;

/**
 * Where a signed-in user lands, by role. A consultant looks at their courses where learners do,
 * as a trainer does in trainee mode.
 */
export function homeForRole(role: "learner" | "trainer" | "consultant"): string {
  return role === "trainer" ? routes.trainer : routes.learn;
}
