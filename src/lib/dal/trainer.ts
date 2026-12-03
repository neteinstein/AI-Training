import "server-only";
import { cache } from "react";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getCurrentUser } from "./session";
import { fetchTrainerAreas, fetchTrainerCourse, fetchTrainerLevels } from "./trainer-queries";

/**
 * Back-office reads that several parts of one page need (the course header and the form under
 * it, for instance). Each runs once per request, with the visitor's own client.
 */

/** A course the visitor runs, or null: every page of a course answers "not found" then. */
export const getTrainerCourse = cache(async (id: string) => {
  const user = await getCurrentUser();
  return user ? fetchTrainerCourse(await createSupabaseServerClient(), user, id) : null;
});

export const getTrainerAreas = cache(async () =>
  fetchTrainerAreas(await createSupabaseServerClient()),
);

export const getTrainerLevels = cache(async () =>
  fetchTrainerLevels(await createSupabaseServerClient()),
);
