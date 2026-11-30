import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { answerConversation, sendCourseMessage } from "@/features/conversations/operations";
import { fetchTrainerCourse, fetchTrainerCourses } from "@/lib/dal/trainer-queries";
import {
  admin,
  createCatalogue,
  createUser,
  deleteCatalogue,
  deleteUsers,
  defaultEdition,
  enroll,
  ensureKeeperTrainer,
  type Catalogue,
  type TestUser,
} from "./helpers";

/**
 * Two kinds of trainer: a global one runs everything; an assigned one ("Pontual") only the
 * courses a global trainer gave them, and starts with none.
 */
let catalogue: Catalogue;
let global: TestUser;
let assigned: TestUser;
let learner: TestUser;

beforeAll(async () => {
  await ensureKeeperTrainer();
  catalogue = await createCatalogue();
  global = await createUser("trainer", "gil");
  assigned = await createUser("trainer", "simao", {}, "assigned");
  learner = await createUser("learner", "lara");
  await enroll(learner.id, [catalogue.courses.published, catalogue.courses.draft]);
});

afterAll(async () => {
  await admin().from("course_trainers").delete().in("user_id", [assigned?.id, global?.id]);
  await deleteCatalogue(catalogue);
  await deleteUsers([global, assigned, learner]);
});

const asGlobal = () => ({ id: global.id, trainerScope: "global" as const });
const asAssigned = () => ({ id: assigned.id, trainerScope: "assigned" as const });
const listed = async () =>
  (await fetchTrainerCourses(assigned.client, asAssigned(), "pt")).map((course) => course.id);

const draftTitle = async (user: TestUser) =>
  (await user.client.from("courses").select("id").eq("id", catalogue.courses.draft)).data ?? [];

describe("trainer access", () => {
  test("a new trainer is assigned and runs no course", async () => {
    const { data } = await admin()
      .from("profiles")
      .select("trainer_scope")
      .eq("id", assigned.id)
      .single();
    expect(data?.trainer_scope).toBe("assigned");
    expect(await draftTitle(assigned)).toEqual([]);
    const { data: enrolments } = await assigned.client
      .from("enrollments")
      .select("user_id")
      .eq("course_id", catalogue.courses.draft);
    expect(enrolments).toEqual([]);
    // Their list of courses is empty, published courses and all.
    expect(await listed()).toEqual([]);
  });

  test("an assigned trainer cannot give themselves a course or change their access", async () => {
    const { error } = await assigned.client
      .from("course_trainers")
      .insert({ course_id: catalogue.courses.draft, user_id: assigned.id });
    expect(error).not.toBeNull();

    const { error: scopeError } = await assigned.client.rpc("set_trainer_scope", {
      target: assigned.id,
      new_scope: "global",
    });
    expect(scopeError?.code).toBe("42501");
  });

  test("a global trainer gives a course, and the assigned trainer runs only that one", async () => {
    const { error } = await global.client
      .from("course_trainers")
      .insert({ course_id: catalogue.courses.draft, user_id: assigned.id, created_by: global.id });
    expect(error).toBeNull();

    expect(await draftTitle(assigned)).toEqual([{ id: catalogue.courses.draft }]);
    const { data: learners } = await assigned.client
      .from("enrollments")
      .select("user_id, course_id");
    expect(learners).toEqual([{ user_id: learner.id, course_id: catalogue.courses.draft }]);

    // Edits the course given, not another one.
    const given = await assigned.client
      .from("modules")
      .update({ sort_order: 5 })
      .eq("id", catalogue.modules.draft)
      .select("id");
    expect(given.data).toHaveLength(1);
    const other = await assigned.client
      .from("modules")
      .update({ sort_order: 5 })
      .eq("id", catalogue.modules.published)
      .select("id");
    expect(other.data).toEqual([]);
  });

  test("the back-office lists and opens only the courses given, though published ones are readable", async () => {
    // The database shows anyone signed in a published course, run or not: the back-office has
    // to narrow it down itself.
    const { data: readable } = await assigned.client
      .from("courses")
      .select("id")
      .eq("id", catalogue.courses.published);
    expect(readable).toEqual([{ id: catalogue.courses.published }]);

    expect(await listed()).toEqual([catalogue.courses.draft]);
    expect(
      await fetchTrainerCourse(assigned.client, asAssigned(), catalogue.courses.published),
    ).toBeNull();
    expect(
      await fetchTrainerCourse(assigned.client, asAssigned(), catalogue.courses.draft),
    ).toMatchObject({ id: catalogue.courses.draft, status: "draft" });

    // A global trainer runs every course, whatever its status.
    const all = (await fetchTrainerCourses(global.client, asGlobal(), "pt")).map(
      (course) => course.id,
    );
    expect(all).toEqual(expect.arrayContaining(Object.values(catalogue.courses)));
    for (const id of Object.values(catalogue.courses)) {
      expect(await fetchTrainerCourse(global.client, asGlobal(), id)).toMatchObject({ id });
    }
  });

  test("an assigned trainer sees nothing platform-wide", async () => {
    const { data: requests } = await assigned.client.from("info_requests").select("id");
    expect(requests).toEqual([]);
    const { error } = await assigned.client
      .from("areas")
      .insert({ slug: `nope-${Date.now()}`, name_pt: "x", name_en: "x" });
    expect(error).not.toBeNull();
    const { error: courseError } = await assigned.client.from("courses").insert({
      slug: `nope-${Date.now()}`,
      title_pt: "x",
      title_en: "x",
      area_id: catalogue.areaId,
      level_id: catalogue.levelId,
    });
    expect(courseError).not.toBeNull();
  });

  test("enrolling a trainer gives them the course instead", async () => {
    const { error } = await global.client.from("enrollments").insert({
      user_id: assigned.id,
      course_id: catalogue.courses.other,
      edition_id: await defaultEdition(catalogue.courses.other),
    });
    expect(error).toBeNull();
    const { data: enrolled } = await admin()
      .from("enrollments")
      .select("course_id")
      .eq("user_id", assigned.id);
    expect(enrolled).toEqual([]);
    const { data: given } = await admin()
      .from("course_trainers")
      .select("course_id")
      .eq("user_id", assigned.id)
      .eq("course_id", catalogue.courses.other);
    expect(given).toHaveLength(1);
  });

  test("an assigned trainer cannot change anyone's role, nor enrol in a course not given", async () => {
    const { error } = await assigned.client.rpc("set_user_role", {
      target: learner.id,
      new_role: "trainer",
    });
    expect(error?.code).toBe("42501");

    const outside = await assigned.client.from("enrollments").insert({
      user_id: learner.id,
      course_id: catalogue.courses.unlisted,
      edition_id: await defaultEdition(catalogue.courses.unlisted),
    });
    expect(outside.error).not.toBeNull();

    // Nor hand a course to a trainer: enrolling one is giving them the course.
    const trainerIn = await assigned.client.from("enrollments").insert({
      user_id: global.id,
      course_id: catalogue.courses.draft,
      edition_id: await defaultEdition(catalogue.courses.draft),
    });
    expect(trainerIn.error?.code).toBe("42501");
  });

  test("an assigned trainer reads and answers only the conversations of courses given", async () => {
    expect(await sendCourseMessage(learner.client, catalogue.courses.published, "Olá")).toBe(
      "sent",
    );
    const { data: conversation } = await admin()
      .from("conversations")
      .select("id")
      .eq("course_id", catalogue.courses.published)
      .eq("learner_id", learner.id)
      .single();

    const hidden = await assigned.client.from("conversations").select("id");
    expect(hidden.data).toEqual([]);
    expect(await answerConversation(assigned.client, conversation!.id, "Não")).toBe("denied");

    await admin()
      .from("course_trainers")
      .insert({ course_id: catalogue.courses.published, user_id: assigned.id });
    const given = await assigned.client.from("conversations").select("id");
    expect(given.data).toEqual([{ id: conversation!.id }]);
    expect(await answerConversation(assigned.client, conversation!.id, "Sim")).toBe("sent");
    await admin()
      .from("course_trainers")
      .delete()
      .eq("course_id", catalogue.courses.published)
      .eq("user_id", assigned.id);
  });

  test("taking the course away ends access at once", async () => {
    await global.client
      .from("course_trainers")
      .delete()
      .eq("user_id", assigned.id)
      .eq("course_id", catalogue.courses.draft);
    expect(await draftTitle(assigned)).toEqual([]);
    // What is left is the published course given by enrolling them; the other one stays out.
    expect(await listed()).toEqual([catalogue.courses.other]);
    expect(
      await fetchTrainerCourse(assigned.client, asAssigned(), catalogue.courses.draft),
    ).toBeNull();
  });

  test("there is always a global trainer", async () => {
    const { count } = await admin()
      .from("profiles")
      .select("id", { count: "exact", head: true })
      .eq("role", "trainer")
      .eq("trainer_scope", "global");
    expect(count ?? 0).toBeGreaterThan(0);
    // Making the assigned one global and back works; the guard only stops the very last one.
    const up = await global.client.rpc("set_trainer_scope", {
      target: assigned.id,
      new_scope: "global",
    });
    expect(up.error).toBeNull();
    const down = await global.client.rpc("set_trainer_scope", {
      target: assigned.id,
      new_scope: "assigned",
    });
    expect(down.error).toBeNull();
  });

  test("someone who stops being a trainer loses global access with the role", async () => {
    await global.client.rpc("set_trainer_scope", { target: assigned.id, new_scope: "global" });
    const { error } = await global.client.rpc("set_user_role", {
      target: assigned.id,
      new_role: "learner",
    });
    expect(error).toBeNull();
    const { data } = await admin()
      .from("profiles")
      .select("role, trainer_scope")
      .eq("id", assigned.id)
      .single();
    expect(data).toEqual({ role: "learner", trainer_scope: "assigned" });
  });
});
