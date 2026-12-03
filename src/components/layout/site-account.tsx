"use client";

import { useTranslations } from "next-intl";
import { useEffect, useState, type ReactNode } from "react";
import type { Me } from "@/app/api/me/route";
import { buttonClass } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { homeForRole } from "@/lib/routes";
import { UserMenu } from "./user-menu";

/** Supabase keeps the session in cookies named sb-<project>-auth-token (split as .0, .1, ...). */
function hasSessionCookie() {
  return document.cookie.split(";").some((cookie) => /^\s*sb-[^=]*-auth-token/.test(cookie));
}

// The bar and the phone menu ask at once: one request answers both.
let pending: Promise<Me | null> | null = null;

function fetchMe(): Promise<Me | null> {
  pending ??= fetch("/api/me", { credentials: "same-origin" })
    .then((response) => (response.ok ? (response.json() as Promise<Me | null>) : null))
    .catch(() => null)
    .finally(() => {
      pending = null;
    });
  return pending;
}

/**
 * Who is signed in, or null. The public pages are the same for everyone (they are
 * prerendered), so the browser asks once the page has loaded, and only when there is a session
 * cookie to ask about.
 */
function useSignedInUser(): Me | null {
  const [me, setMe] = useState<Me | null>(null);

  useEffect(() => {
    if (!hasSessionCookie()) return;
    let active = true;
    void fetchMe().then((result) => {
      if (active) setMe(result);
    });
    return () => {
      active = false;
    };
  }, []);

  return me;
}

/**
 * The account corner of the public header. A visitor sees `signedOut` (the sign-in link);
 * someone signed in gets the account menu in the bar, or a link to their own area in the phone
 * menu.
 */
export function SiteAccount({
  signedOut,
  signedIn,
}: {
  signedOut: ReactNode;
  signedIn: "menu" | "link";
}) {
  const t = useTranslations("Account");
  const me = useSignedInUser();
  if (!me) return signedOut;

  const home = {
    href: homeForRole(me.role),
    label: me.role === "trainer" ? t("mode.trainer") : t("learnerArea"),
  };
  if (signedIn === "link") {
    return (
      <Link href={home.href} className={buttonClass({ variant: "outline" })}>
        {home.label}
      </Link>
    );
  }
  return <UserMenu name={me.name} email={me.email} home={home} />;
}
