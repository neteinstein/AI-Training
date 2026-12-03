import { act, cleanup, render, screen } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import type { ReactNode } from "react";
import { afterEach, describe, expect, test, vi } from "vitest";
import { SiteAccount } from "@/components/layout/site-account";
import en from "../../messages/en.json";

// The navigation helpers need the Next.js router; a plain link is all these tests look at.
vi.mock("@/i18n/navigation", () => ({
  Link: ({ href, children, ...props }: { href: string; children: ReactNode }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));
vi.mock("@/features/auth/sign-out-button", () => ({ SignOutButton: () => null }));

const signIn = <a href="#login">Sign in</a>;

function header() {
  return render(
    <NextIntlClientProvider locale="en" messages={en}>
      <SiteAccount signedIn="menu" signedOut={signIn} />
      <SiteAccount signedIn="link" signedOut={signIn} />
    </NextIntlClientProvider>,
  );
}

function signedInAs(me: unknown) {
  document.cookie = "sb-project-auth-token.0=base64-abc; path=/";
  const fetchMock = vi.fn(async () => Response.json(me));
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  document.cookie = "sb-project-auth-token.0=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/";
});

describe("the public header's account corner", () => {
  test("a visitor without a session sees the sign-in link, and nothing is asked", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    header();
    await act(async () => {});
    expect(screen.getAllByRole("link", { name: "Sign in" })).toHaveLength(2);
    expect(screen.queryByRole("button", { name: "Account" })).toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  test("someone signed in gets the account menu instead, asked for once", async () => {
    const fetchMock = signedInAs({ name: "Ana", email: "ana@example.org", role: "trainer" });
    header();
    expect(await screen.findByRole("button", { name: "Account" })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Sign in" })).toBeNull();
    expect(screen.getByRole("link", { name: "Trainer mode" })).toHaveAttribute("href", "/trainer");
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  test("a session the server no longer accepts leaves the sign-in link", async () => {
    signedInAs(null);
    header();
    await act(async () => {});
    expect(screen.getAllByRole("link", { name: "Sign in" })).toHaveLength(2);
    expect(screen.queryByRole("button", { name: "Account" })).toBeNull();
  });
});
