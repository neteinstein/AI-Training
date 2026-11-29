import { afterAll, beforeAll, describe, expect, test } from "vitest";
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

  test("taking the course away ends access at once", async () => {
    await global.client
      .from("course_trainers")
      .delete()
      .eq("user_id", assigned.id)
      .eq("course_id", catalogue.courses.draft);
    expect(await draftTitle(assigned)).toEqual([]);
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
});
