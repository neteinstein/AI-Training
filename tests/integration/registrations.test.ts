import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { submitRegistration } from "@/features/requests/operations";
import {
  admin,
  createCatalogue,
  createUser,
  deleteCatalogue,
  deleteUsers,
  ensureKeeperTrainer,
  runId,
  visitor,
  type Catalogue,
  type TestUser,
} from "./helpers";

let catalogue: Catalogue;
let trainer: TestUser;
let course: string;

const emailOf = (n: number) => `registo-${n}-${runId}@example.test`;

/** Straight to the database function, past the form's rate limits. */
function register(n: number, courseId = course) {
  return admin().rpc("add_course_registration", {
    p_course_id: courseId,
    p_name: ` Pessoa ${n} `,
    p_email: ` Registo-${n}-${runId}@Example.test `,
    p_birth_date: "1985-03-02",
    p_phone: " +351 912 345 678 ",
    p_school: n === 1 ? " Escola Básica de Ramalde " : "",
    p_locale: "pt",
  });
}

async function fullyBooked(courseId = course) {
  // As a visitor sees it: the flag comes with the rest of a published course.
  const { data, error } = await visitor()
    .from("courses")
    .select("is_fully_booked")
    .eq("id", courseId)
    .single();
  expect(error).toBeNull();
  return data!.is_fully_booked;
}

async function registrationId(n: number) {
  const { data } = await admin()
    .from("info_requests")
    .select("id")
    .eq("email", emailOf(n))
    .single();
  return data!.id;
}

beforeAll(async () => {
  await ensureKeeperTrainer();
  catalogue = await createCatalogue();
  course = catalogue.courses.published;
  trainer = await createUser("trainer", "trainer-registrations");
  const { error } = await admin().from("courses").update({ max_registrations: 2 }).eq("id", course);
  if (error) throw new Error(`Setting the maximum failed: ${error.message}`);
});

afterAll(async () => {
  await admin().from("info_requests").delete().like("email", `registo-%-${runId}@example.test`);
  await deleteCatalogue(catalogue);
  await deleteUsers([trainer]);
});

describe("registering for a course", () => {
  test("nobody but the server can register through the API", async () => {
    const asVisitor = await visitor().rpc("add_course_registration", {
      p_course_id: course,
      p_name: "x",
      p_email: "x@example.test",
      p_birth_date: "1985-03-02",
      p_phone: "912345678",
      p_school: "",
      p_locale: "pt",
    });
    expect(asVisitor.error?.code).toBe("42501");

    const asTrainer = await trainer.client.rpc("add_course_registration", {
      p_course_id: course,
      p_name: "x",
      p_email: "x@example.test",
      p_birth_date: "1985-03-02",
      p_phone: "912345678",
      p_school: "",
      p_locale: "pt",
    });
    expect(asTrainer.error?.code).toBe("42501");
  });

  test("the form's operation stores a registration as a request about the course", async () => {
    const result = await submitRegistration(admin(), {
      courseId: course,
      name: "Pessoa 1",
      birthDate: "1985-03-02",
      email: emailOf(1),
      phone: "+351 912 345 678",
      school: "Escola Básica de Ramalde",
      locale: "pt",
    });
    expect(result).toBe("stored");

    const { data } = await trainer.client
      .from("info_requests")
      .select("kind, course_id, name, email, birth_date, phone, organisation, status, locale")
      .eq("email", emailOf(1))
      .single();
    expect(data).toEqual({
      kind: "registration",
      course_id: course,
      name: "Pessoa 1",
      email: emailOf(1),
      birth_date: "1985-03-02",
      phone: "+351 912 345 678",
      organisation: "Escola Básica de Ramalde",
      status: "new",
      locale: "pt",
    });
    expect(await fullyBooked()).toBe(false);
  });

  test("the database tidies what it stores", async () => {
    expect((await register(2)).data).toBe("stored");
    const { data } = await admin()
      .from("info_requests")
      .select("name, email, phone, organisation")
      .eq("email", emailOf(2))
      .single();
    expect(data).toEqual({
      name: "Pessoa 2",
      email: emailOf(2),
      phone: "+351 912 345 678",
      organisation: null,
    });
  });

  test("once every place is taken, the course is fully booked and turns registrations away", async () => {
    expect(await fullyBooked()).toBe(true);
    expect((await register(3)).data).toBe("full");
    const { count } = await admin()
      .from("info_requests")
      .select("id", { count: "exact", head: true })
      .eq("course_id", course)
      .eq("kind", "registration");
    expect(count).toBe(2);
  });

  test("archiving a registration gives its place back", async () => {
    const { error } = await trainer.client
      .from("info_requests")
      .update({ status: "archived" })
      .eq("id", await registrationId(1));
    expect(error).toBeNull();
    expect(await fullyBooked()).toBe(false);

    expect((await register(4)).data).toBe("stored");
    expect(await fullyBooked()).toBe(true);
  });

  test("changing the maximum is reflected at once", async () => {
    const setMax = async (max: number | null) => {
      const { error } = await trainer.client
        .from("courses")
        .update({ max_registrations: max })
        .eq("id", course);
      expect(error).toBeNull();
    };
    await setMax(3);
    expect(await fullyBooked()).toBe(false);
    await setMax(1);
    expect(await fullyBooked()).toBe(true);
    await setMax(null);
    expect(await fullyBooked()).toBe(false);
    await setMax(2);
    expect(await fullyBooked()).toBe(true);
  });

  test("deleting a registration gives its place back too", async () => {
    const { error } = await trainer.client
      .from("info_requests")
      .delete()
      .eq("id", await registrationId(4));
    expect(error).toBeNull();
    expect(await fullyBooked()).toBe(false);
  });

  test("two people cannot both take the last place", async () => {
    const results = await Promise.all([register(5), register(6), register(7)]);
    expect(results.map((result) => result.error)).toEqual([null, null, null]);
    expect(results.map((result) => result.data).sort()).toEqual(["full", "full", "stored"]);
    expect(await fullyBooked()).toBe(true);
  });

  test("nobody can mark a course fully booked by hand", async () => {
    const other = catalogue.courses.other;
    const { error } = await trainer.client
      .from("courses")
      .update({ is_fully_booked: true })
      .eq("id", other);
    expect(error).toBeNull();
    expect(await fullyBooked(other)).toBe(false);
  });

  test("only a published course takes registrations", async () => {
    expect((await register(8, catalogue.courses.draft)).data).toBe("closed");
    expect((await register(8, catalogue.courses.unlisted)).data).toBe("closed");
    expect((await register(8, "00000000-0000-4000-8000-000000000000")).data).toBe("closed");
  });

  test("a registration needs a date of birth and a phone number", async () => {
    const { error } = await admin()
      .from("info_requests")
      .insert({
        kind: "registration",
        course_id: catalogue.courses.other,
        name: "Sem dados",
        email: emailOf(9),
        locale: "pt",
      });
    expect(error?.code).toBe("23514");
  });
});
