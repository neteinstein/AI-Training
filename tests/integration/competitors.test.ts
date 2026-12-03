import { afterAll, beforeAll, describe, expect, test } from "vitest";
import {
  createCompetitor,
  deleteCompetitor,
  updateCompetitor,
  type CompetitorInput,
} from "@/features/competitors/operations";
import { fetchTrainerCompetitor, fetchTrainerCompetitors } from "@/lib/dal/competitors";
import {
  admin,
  createUser,
  deleteUsers,
  ensureKeeperTrainer,
  runId,
  visitor,
  type TestUser,
} from "./helpers";

let learner: TestUser;
let trainer: TestUser;
let competitorId: string;

const blankText = {
  format: null,
  workload: null,
  schedule: null,
  price: null,
  funding: null,
  certification: null,
  audience: null,
  topics: null,
  approach: null,
  assessment: null,
  next_edition: null,
};

const input: CompetitorInput = {
  sector: "education",
  provider: `Provider ${runId}`,
  title: "IA na Saúde",
  url: "https://example.test/course",
  source: "page",
  checkedOn: "2026-11-30",
  hours: 7.5,
  delivery: "b_learning",
  location: "Porto e online",
  text: { ...blankText, price: "199 €", topics: "Prompts · Privacidade" },
  coverage: {
    covers_data_protection: "yes",
    covers_ai_act: null,
    covers_medical_devices: "no",
    covers_patient_communication: "partial",
    covers_hands_on_prompting: "yes",
    covers_workflow: null,
  },
};

beforeAll(async () => {
  await ensureKeeperTrainer();
  learner = await createUser("learner", "learner-competitors");
  trainer = await createUser("trainer", "trainer-competitors");
});

afterAll(async () => {
  await admin().from("competitors").delete().like("provider", `%${runId}%`);
  await deleteUsers([learner, trainer]);
});

describe("competitors", () => {
  test("the migration brings the courses found on 30 November 2026", async () => {
    const { count } = await admin()
      .from("competitors")
      .select("id", { count: "exact", head: true })
      .eq("checked_on", "2026-11-30")
      .eq("provider", "NobleProg");
    expect(count).toBe(15);
  });

  test("and the teacher and lawyer courses found on 2 December 2026", async () => {
    const count = async (sector: string) =>
      (
        await admin()
          .from("competitors")
          .select("id", { count: "exact", head: true })
          .eq("checked_on", "2026-12-02")
          .eq("sector", sector)
      ).count;
    expect(await count("education")).toBe(15);
    expect(await count("law")).toBe(17);
  });

  test("and the general AI courses found on 3 December 2026", async () => {
    const { count } = await admin()
      .from("competitors")
      .select("id", { count: "exact", head: true })
      .eq("checked_on", "2026-12-03")
      .eq("sector", "general");
    expect(count).toBe(23);
  });

  test("a trainer adds one, reads it back and edits it", async () => {
    const created = await createCompetitor(trainer.client, input);
    expect(created.ok).toBe(true);
    competitorId = created.ok ? created.id : "";

    const read = await fetchTrainerCompetitor(trainer.client, competitorId);
    expect(read).toMatchObject({
      provider: input.provider,
      hours: 7.5,
      delivery: "b_learning",
      location: "Porto e online",
      source: "page",
      checkedOn: "2026-11-30",
      text: { price: "199 €", topics: "Prompts · Privacidade", format: null },
      coverage: { covers_data_protection: "yes", covers_ai_act: null },
    });

    const updated = await updateCompetitor(trainer.client, competitorId, {
      ...input,
      hours: null,
      source: "notes",
      text: { ...input.text, price: null },
    });
    expect(updated.ok).toBe(true);
    const again = await fetchTrainerCompetitor(trainer.client, competitorId);
    expect(again).toMatchObject({ hours: null, source: "notes", text: { price: null } });

    const list = await fetchTrainerCompetitors(trainer.client);
    expect(list.some((competitor) => competitor.id === competitorId)).toBe(true);
  });

  test("the database refuses an address that is not a web address", async () => {
    const result = await createCompetitor(trainer.client, { ...input, url: "ftp://x" });
    expect(result).toEqual({ ok: false, reason: "invalid" });
  });

  test("a learner and a visitor can neither see nor change competitors", async () => {
    expect(await fetchTrainerCompetitors(learner.client)).toEqual([]);
    expect(await fetchTrainerCompetitor(learner.client, competitorId)).toBeNull();
    expect((await createCompetitor(learner.client, input)).ok).toBe(false);
    expect(await updateCompetitor(learner.client, competitorId, input)).toEqual({
      ok: false,
      reason: "not_found",
    });
    expect(await deleteCompetitor(learner.client, competitorId)).toBe("not_found");

    const read = await visitor().from("competitors").select("id");
    expect(read.error?.code).toBe("42501");
  });

  test("a trainer deletes one", async () => {
    expect(await deleteCompetitor(trainer.client, competitorId)).toBe("deleted");
    expect(await deleteCompetitor(trainer.client, competitorId)).toBe("not_found");
  });
});
