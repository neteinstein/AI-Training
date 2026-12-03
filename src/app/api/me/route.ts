import { NextResponse } from "next/server";
import { getCurrentUser, type CurrentUser } from "@/lib/dal/session";

/**
 * Who is signed in, for the public site's header. The public pages are prerendered, so they
 * cannot read the session themselves; the header asks here once it is in the browser, and only
 * when a session cookie is there.
 */
export type Me = { name: string; email: string; role: CurrentUser["role"] };

const headers = { "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex" };

export async function GET() {
  const user = await getCurrentUser();
  const me: Me | null = user ? { name: user.fullName, email: user.email, role: user.role } : null;
  return NextResponse.json(me, { headers });
}
