import { describe, expect, it } from "vitest";
import { isProbePath } from "@/lib/security/probe-paths";

describe("isProbePath", () => {
  it.each([
    "/.env",
    "/.env.mailjet",
    "/.git/config",
    "/.svn/format",
    "/.github/workflows/ci.yml",
    "/.semaphore/semaphore.yml",
    "/settings.toml",
    "/buildkite.yml",
    "/.appveyor.yml",
    "/pt/wp-json/batch/v1",
    "/wp-login.php",
    "/wp-admin/",
    "/xmlrpc.php",
    "/index.php",
    "/cgi-bin/test",
    "/%2Eenv",
  ])("blocks %s", (path) => {
    expect(isProbePath(path)).toBe(true);
  });

  it.each([
    "/",
    "/pt",
    "/en/courses",
    "/pt/courses/teachers-feb-2027",
    "/pt/learn/courses/teachers-feb-2027/materials/0b1f2c3d-aaaa-4bbb-8ccc-123456789abc",
    "/pt/trainer/courses/0b1f2c3d-aaaa-4bbb-8ccc-123456789abc/editions",
    "/api/trainer/backup",
    "/sitemap.xml",
    "/robots.txt",
    "/_next/static/chunks/app.js",
    "/pdfjs/pdf.worker.min.mjs",
    "/.well-known/security.txt",
    "/.well-known",
  ])("lets %s through", (path) => {
    expect(isProbePath(path)).toBe(false);
  });
});
