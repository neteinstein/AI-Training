// Makes the same backup as the back-office's Backup page, from a terminal, with the secret key:
// every table, the uploaded files and the people. The ZIP it writes goes back with
// `npm run restore-backup`. Used for the monthly copy kept in Google Drive (TECH.md, "Backups").
//
// Usage:
//   npm run make-backup -- [--out <folder>] [--without-files] [--without-people]
//
//   --out             where to write the ZIP (default: the current folder)
//   --without-files   leave the uploaded files out
//   --without-people  leave the people out (accounts, enrolments, progress, messages)
//
// Reads NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SECRET_KEY from .env.local. The secret key reads
// past Row Level Security, so nothing a trainer could not see is missed, and nothing is written.
// It prints one line of JSON at the end: the file, its size, md5 and sha256, and what is in it.
import { createHash } from "node:crypto";
import {
  createReadStream,
  createWriteStream,
  readFileSync,
  renameSync,
  rmSync,
  statSync,
} from "node:fs";
import { mkdir } from "node:fs/promises";
import { join, resolve } from "node:path";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import type { ReadableStream as NodeReadableStream } from "node:stream/web";
import { createClient } from "@supabase/supabase-js";
import { backupEntries, backupFileName, filesBytes } from "../src/features/backup/archive";
import { readBackupArchive } from "../src/features/backup/restore";
import { ZIP_SIZE_LIMIT, zipStream } from "../src/features/backup/zip";
import { MATERIALS_BUCKET } from "../src/features/materials/operations";
import { collectBackup } from "../src/lib/dal/backup";
import type { Database } from "../src/lib/supabase/database.types";

const USAGE = "Usage: npm run make-backup -- [--out <folder>] [--without-files] [--without-people]";

function fail(message: string): never {
  console.error(message);
  process.exit(1);
}

function parseArgs(args: string[]) {
  let out = ".";
  const flags = new Set<string>();
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === "--out") {
      const value = args[++i];
      if (!value || value.startsWith("--")) fail(`--out needs a folder.\n${USAGE}`);
      out = value;
    } else if (arg === "--without-files" || arg === "--without-people") {
      flags.add(arg);
    } else {
      fail(`Unknown argument ${arg}.\n${USAGE}`);
    }
  }
  return {
    out: resolve(out),
    includes: { files: !flags.has("--without-files"), people: !flags.has("--without-people") },
  };
}

/** Storage says an object is missing with a 404, as the HTTP status or in the body's code. */
function isNotFound(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const { status, statusCode } = error as { status?: unknown; statusCode?: unknown };
  return status === 404 || statusCode === "404" || statusCode === "NoSuchKey";
}

function digest(path: string, algorithm: "md5" | "sha256"): Promise<string> {
  return new Promise((done, failed) => {
    const hash = createHash(algorithm);
    createReadStream(path)
      .on("data", (chunk) => hash.update(chunk))
      .on("error", failed)
      .on("end", () => done(hash.digest("hex")));
  });
}

async function main() {
  const { out, includes } = parseArgs(process.argv.slice(2));
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
  const secretKey = process.env.SUPABASE_SECRET_KEY ?? "";
  if (!url || !secretKey) {
    fail("NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SECRET_KEY must be set in .env.local.");
  }

  const supabase = createClient<Database>(url, secretKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  console.error(`Reading ${url}`);
  const data = await collectBackup(supabase, { people: includes.people });
  if (includes.files && filesBytes(data) > ZIP_SIZE_LIMIT) {
    fail("The uploaded files add up to more than a ZIP can hold. Run again with --without-files.");
  }

  const createdAt = new Date();
  const missing: string[] = [];
  const archive = zipStream(
    backupEntries(data, {
      createdAt,
      createdBy: { id: "make-backup", email: "npm run make-backup" },
      site: url,
      includes,
      async openFile(storagePath) {
        const { data: contents, error } = await supabase.storage
          .from(MATERIALS_BUCKET)
          .download(storagePath)
          .asStream();
        if (!error && contents) return contents;
        if (isNotFound(error)) {
          missing.push(storagePath);
          return null;
        }
        throw error ?? new Error(`Storage sent no contents for ${storagePath}`);
      },
    }),
  );

  // Written under a temporary name and renamed once complete, so a backup that stopped half-way
  // never looks like a finished one.
  await mkdir(out, { recursive: true });
  const file = join(out, backupFileName(createdAt));
  const partial = `${file}.partial`;
  try {
    await pipeline(
      Readable.fromWeb(archive as unknown as NodeReadableStream<Uint8Array>),
      createWriteStream(partial, { mode: 0o600 }),
    );
  } catch (error) {
    rmSync(partial, { force: true });
    throw error;
  }

  // Opened again the way a restore opens it, before it is called a backup.
  const { manifest } = readBackupArchive(readFileSync(partial));
  renameSync(partial, file);

  const [md5, sha256] = await Promise.all([digest(file, "md5"), digest(file, "sha256")]);
  const rows = Object.values(manifest.tables).reduce((total, count) => total + count, 0);
  console.error(
    `Wrote ${file}: ${Object.keys(manifest.tables).length} tables, ${rows} rows, ` +
      `${manifest.files.length} files${missing.length ? `, ${missing.length} missing from storage` : ""}.`,
  );
  console.log(
    JSON.stringify({
      file,
      bytes: statSync(file).size,
      md5,
      sha256,
      createdAt: manifest.createdAt,
      includes: manifest.includes,
      tables: manifest.tables,
      files: manifest.files.length,
      missingFiles: manifest.missingFiles,
    }),
  );
}

main().catch((error: unknown) => fail(error instanceof Error ? error.message : String(error)));
