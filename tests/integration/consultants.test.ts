import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { deleteFeedback, leaveFeedback, resolveFeedback } from "@/features/feedback/operations";
import { fetchCourseFeedback, fetchMyFeedback } from "@/lib/dal/feedback-queries";
import { fetchCourseContent, fetchCoursesToPreview } from "@/lib/dal/learner-queries";
import {
  BUCKET,
  admin,
  createCatalogue,
  createUser,
  deleteCatalogue,
  deleteUsers,
  enroll,
  ensureKeeperTrainer,
  runId,
  type Catalogue,
  type TestUser,
} from "./helpers";

/**
 * Consultants read the content of the courses a global trainer gives them, as the trainers of
 * those courses do, change none of it, see nothing about people, and write feedback that the
 * trainers of the course read and resolve.
 */
let catalogue: Catalogue;
let trainer: TestUser;
let consultant: TestUser;
let otherConsultant: TestUser;
let learner: TestUser;
let quiz: string;
let filePath: string;
let otherFilePath: string;

beforeAll(async () => {
  await ensureKeeperTrainer();
  catalogue = await createCatalogue();
  trainer = await createUser("trainer", "cs-trainer");
  consultant = await createUser("consultant", "cs-consultant");
  otherConsultant = await createUser("consultant", "cs-other-consultant");
  learner = await createUser("learner", "cs-learner");
  await enroll(learner.id, [catalogue.courses.published]);

  const service = admin();
  const made = await service
    .from("materials")
    .insert({
      module_id: catalogue.modules.draft,
      kind: "quiz",
      title_pt: "Questionário do rascunho",
      is_published: true,
    })
    .select("id")
    .single();
  if (made.error) throw new Error(`Quiz failed: ${made.error.message}`);
  quiz = made.data.id;
  const saved = await trainer.client.rpc("save_quiz", {
    target_material_id: quiz,
    questions: [
      {
        prompt_pt: "Quanto é 2 + 2?",
        options: [
          { label_pt: "4", correct: true },
          { label_pt: "5", correct: false },
        ],
      },
    ],
  });
  if (saved.error) throw new Error(`Saving the quiz failed: ${saved.error.message}`);

  const pdf = new TextEncoder().encode("%PDF-1.4 consultant test");
  filePath = `${catalogue.courses.draft}/consultant-${runId}.pdf`;
  otherFilePath = `${catalogue.courses.other}/consultant-${runId}.pdf`;
  for (const path of [filePath, otherFilePath]) {
    const upload = await service.storage
      .from(BUCKET)
      .upload(path, pdf, { contentType: "application/pdf" });
    if (upload.error) throw new Error(`Upload failed: ${upload.error.message}`);
  }
});

afterAll(async () => {
  await admin().storage.from(BUCKET).remove([filePath, otherFilePath]);
  await deleteCatalogue(catalogue);
  await deleteUsers([trainer, consultant, otherConsultant, learner]);
});

const asConsultant = () => ({ id: consultant.id, role: "consultant" as const, trainerScope: null });

const give = (courseId: string, user: TestUser = consultant) =>
  trainer.client
    .from("course_consultants")
    .insert({ course_id: courseId, user_id: user.id, created_by: trainer.id });

describe("consultants: what they may open", () => {
  test("a consultant with no course reads no draft and is given nothing", async () => {
    const { data } = await consultant.client
      .from("courses")
      .select("id")
      .eq("id", catalogue.courses.draft);
    expect(data).toEqual([]);
    expect(await fetchCoursesToPreview(consultant.client, asConsultant(), "pt")).toEqual([]);
  });

  test("a consultant cannot give themselves a course; a global trainer can", async () => {
    const { error } = await consultant.client
      .from("course_consultants")
      .insert({ course_id: catalogue.courses.draft, user_id: consultant.id });
    expect(error).not.toBeNull();

    expect((await give(catalogue.courses.draft)).error).toBeNull();
    expect((await give(catalogue.courses.published)).error).toBeNull();
    expect((await give(catalogue.courses.draft, otherConsultant)).error).toBeNull();
  });

  test("they read everything of the content of their courses, hidden materials included", async () => {
    const { data: courses } = await consultant.client
      .from("courses")
      .select("id")
      .eq("id", catalogue.courses.draft);
    expect(courses).toEqual([{ id: catalogue.courses.draft }]);

    const { data: materials } = await consultant.client
      .from("materials")
      .select("id")
      .in("id", [catalogue.materials.draft, catalogue.materials.hidden, quiz]);
    expect(materials?.map((row) => row.id).sort()).toEqual(
      [catalogue.materials.draft, catalogue.materials.hidden, quiz].sort(),
    );

    const listed = await fetchCoursesToPreview(consultant.client, asConsultant(), "pt");
    expect(listed.map((course) => course.id).sort()).toEqual(
      [catalogue.courses.draft, catalogue.courses.published].sort(),
    );
    const content = await fetchCourseContent(
      consultant.client,
      asConsultant(),
      `course-draft-${runId}`,
      "pt",
    );
    expect(content?.modules.flatMap((module) => module.materials.map((m) => m.id)).sort()).toEqual(
      [catalogue.materials.draft, quiz].sort(),
    );
    expect(content?.progress).toBeNull();
    expect(content?.editions.length).toBeGreaterThan(0);
  });

  test("not the courses they were not given", async () => {
    const { data: modules } = await consultant.client
      .from("modules")
      .select("id")
      .eq("id", catalogue.modules.other);
    expect(modules).toEqual([]);
    expect(
      await fetchCourseContent(consultant.client, asConsultant(), `course-other-${runId}`, "pt"),
    ).toBeNull();
  });

  test("they read the stored files of their courses, and only those", async () => {
    const own = await consultant.client.storage.from(BUCKET).download(filePath);
    expect(own.error).toBeNull();
    const other = await consultant.client.storage.from(BUCKET).download(otherFilePath);
    expect(other.error).not.toBeNull();
  });

  test("they change nothing", async () => {
    const moved = await consultant.client
      .from("modules")
      .update({ sort_order: 5 })
      .eq("id", catalogue.modules.draft)
      .select("id");
    expect(moved.data).toEqual([]);
    const course = await consultant.client
      .from("courses")
      .update({ title_pt: "Mudado" })
      .eq("id", catalogue.courses.draft)
      .select("id");
    expect(course.data).toEqual([]);
    const material = await consultant.client.from("materials").insert({
      module_id: catalogue.modules.draft,
      kind: "page",
      title_pt: "Novo",
      body_pt: "Texto",
    });
    expect(material.error).not.toBeNull();
    const removed = await consultant.client
      .from("materials")
      .delete()
      .eq("id", catalogue.materials.draft)
      .select("id");
    expect(removed.data).toEqual([]);
    const upload = await consultant.client.storage
      .from(BUCKET)
      .upload(`${catalogue.courses.draft}/new-${runId}.pdf`, new Uint8Array([1]), {
        contentType: "application/pdf",
      });
    expect(upload.error).not.toBeNull();
    const saved = await consultant.client.rpc("save_quiz", {
      target_material_id: quiz,
      questions: [
        { prompt_pt: "?", options: [{ label_pt: "a", correct: true }, { label_pt: "b" }] },
      ],
    });
    expect(saved.error?.code).toBe("42501");
  });

  test("they see nothing about people", async () => {
    const { data: enrolments } = await consultant.client
      .from("enrollments")
      .select("user_id")
      .eq("course_id", catalogue.courses.published);
    expect(enrolments).toEqual([]);
    const { data: profiles } = await consultant.client.from("profiles").select("id");
    expect(profiles).toEqual([{ id: consultant.id }]);
    const progress = await consultant.client.rpc("course_progress", {
      target_course_id: catalogue.courses.published,
    });
    expect(progress.data ?? []).toEqual([]);
  });

  test("they try a quiz and see the answers, and nothing is kept", async () => {
    const { data: keys } = await consultant.client.from("quiz_question_keys").select("question_id");
    expect(keys).toEqual([]);
    const { data: questions } = await consultant.client
      .from("quiz_questions")
      .select("id, quiz_options(id, label_pt)")
      .eq("material_id", quiz);
    expect(questions).toHaveLength(1);
    const right = questions![0].quiz_options.find((option) => option.label_pt === "4")!;

    const { data, error } = await consultant.client.rpc("submit_quiz", {
      target_material_id: quiz,
      answers: { [questions![0].id]: [right.id] },
    });
    expect(error).toBeNull();
    expect(data).toMatchObject({ attempt_id: null, correct_count: 1, question_count: 1 });

    const { data: attempts } = await admin()
      .from("quiz_attempts")
      .select("id")
      .eq("user_id", consultant.id);
    expect(attempts).toEqual([]);
  });

  test("enrolling a consultant gives them the course to review instead", async () => {
    await enroll(consultant.id, [catalogue.courses.unlisted]);
    const service = admin();
    const { data: enrolments } = await service
      .from("enrollments")
      .select("course_id")
      .eq("user_id", consultant.id);
    expect(enrolments).toEqual([]);
    const { data: given } = await service
      .from("course_consultants")
      .select("course_id")
      .eq("user_id", consultant.id)
      .eq("course_id", catalogue.courses.unlisted);
    expect(given).toEqual([{ course_id: catalogue.courses.unlisted }]);
  });
});

describe("consultants: feedback", () => {
  let onCourse: string;
  let onMaterial: string;

  test("a consultant writes about their course, or one of its materials", async () => {
    expect(
      await leaveFeedback(consultant.client, catalogue.courses.draft, null, "  Falta um resumo. "),
    ).toBe("sent");
    expect(
      await leaveFeedback(
        consultant.client,
        catalogue.courses.draft,
        catalogue.materials.draft,
        "Esta página tem um erro.",
      ),
    ).toBe("sent");

    const mine = await fetchMyFeedback(
      consultant.client,
      consultant.id,
      catalogue.courses.draft,
      "pt",
    );
    expect(mine.map((item) => item.body).sort()).toEqual(
      ["Esta página tem um erro.", "Falta um resumo."].sort(),
    );
    onCourse = mine.find((item) => item.material === null)!.id;
    onMaterial = mine.find((item) => item.material !== null)!.id;
    expect(mine.find((item) => item.id === onMaterial)?.material).toEqual({
      id: catalogue.materials.draft,
      title: "Página draft",
    });
  });

  test("not about a course they do not consult, nor a material of another course", async () => {
    expect(await leaveFeedback(consultant.client, catalogue.courses.other, null, "Olá")).toBe(
      "not_found",
    );
    expect(
      await leaveFeedback(
        consultant.client,
        catalogue.courses.draft,
        catalogue.materials.visible,
        "Olá",
      ),
    ).toBe("not_found");
    expect(await leaveFeedback(consultant.client, catalogue.courses.draft, null, "   ")).toBe(
      "invalid",
    );
    expect(await leaveFeedback(learner.client, catalogue.courses.published, null, "Olá")).toBe(
      "denied",
    );
    expect(await leaveFeedback(trainer.client, catalogue.courses.draft, null, "Olá")).toBe(
      "denied",
    );
  });

  test("a consultant reads only their own; the trainers of the course read it all", async () => {
    expect(
      await fetchMyFeedback(otherConsultant.client, consultant.id, catalogue.courses.draft, "pt"),
    ).toEqual([]);
    const { data: learnerReads } = await learner.client.from("course_feedback").select("id");
    expect(learnerReads).toEqual([]);

    const all = await fetchCourseFeedback(trainer.client, catalogue.courses.draft, "pt");
    expect(all.map((item) => item.id).sort()).toEqual([onCourse, onMaterial].sort());
    expect(all[0].author).toEqual({ id: consultant.id, name: "cs-consultant" });
  });

  test("only a trainer of the course resolves it; then its author can no longer take it back", async () => {
    const { error } = await consultant.client.rpc("resolve_course_feedback", {
      target_feedback_id: onCourse,
      resolved: true,
    });
    expect(error?.code).toBe("42501");

    expect(await resolveFeedback(trainer.client, onCourse, true)).toBe(true);
    expect(await resolveFeedback(trainer.client, onCourse, true)).toBe(false);
    expect(await fetchCourseFeedback(trainer.client, catalogue.courses.draft, "pt")).toHaveLength(
      1,
    );
    const mine = await fetchMyFeedback(
      consultant.client,
      consultant.id,
      catalogue.courses.draft,
      "pt",
    );
    expect(mine.find((item) => item.id === onCourse)?.resolvedAt).not.toBeNull();

    expect(await deleteFeedback(consultant.client, onCourse)).toBe("not_found");
    expect(await resolveFeedback(trainer.client, onCourse, false)).toBe(true);
    expect(await deleteFeedback(otherConsultant.client, onCourse)).toBe("not_found");
    expect(await deleteFeedback(consultant.client, onCourse)).toBe("deleted");
    expect(await deleteFeedback(trainer.client, onMaterial)).toBe("deleted");
  });
});

describe("consultants: when the role changes", () => {
  test("someone who stops being a consultant reads nothing of their courses", async () => {
    const service = admin();
    const { error } = await service
      .from("profiles")
      .update({ role: "learner" })
      .eq("id", otherConsultant.id);
    expect(error).toBeNull();
    const { data } = await otherConsultant.client
      .from("courses")
      .select("id")
      .eq("id", catalogue.courses.draft);
    expect(data).toEqual([]);
    // In no course, they start a year of their own.
    const { data: profile } = await service
      .from("profiles")
      .select("unenrolled_at")
      .eq("id", otherConsultant.id)
      .single();
    expect(profile?.unenrolled_at).not.toBeNull();
  });
});
