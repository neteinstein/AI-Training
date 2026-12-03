import "server-only";
import { getMessages } from "next-intl/server";

type Messages = Awaited<ReturnType<typeof getMessages>>;

/**
 * The translations Client Components read with useTranslations. Server Components read the full
 * set from the server config, so only these go into the page (serialised into its RSC payload
 * and HTML). Sending everything (about 50 KB per language) cost CPU time on every request.
 *
 * Add a namespace here when a Client Component starts using it. The back-office adds "Trainer"
 * in its own layout.
 */
const CLIENT_NAMESPACES = [
  "Common",
  "Languages",
  "Theme",
  "Error",
  "Auth",
  "Catalog",
  "Materials",
  "Request",
  "Register",
  "Account",
] as const;

export async function getClientMessages(...extra: string[]): Promise<Messages> {
  const all = (await getMessages()) as Record<string, unknown>;
  const picked: Record<string, unknown> = {};
  for (const namespace of [...CLIENT_NAMESPACES, ...extra]) {
    if (namespace in all) picked[namespace] = all[namespace];
  }
  // From the home page, only the parts Client Components read: the course list's own strings
  // (catalogue browser) and the hero's (hero exchange).
  const home = all.Home as Record<string, unknown> | undefined;
  if (home) picked.Home = { courses: home.courses, orbit: home.orbit };
  return picked as Messages;
}
