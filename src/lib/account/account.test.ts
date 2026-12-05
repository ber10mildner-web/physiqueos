import { describe, expect, it } from "vitest";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { isDeleteConfirmation } from "./confirm";
import { EXPORT_TABLES, exportFileName } from "./export";

describe("delete confirmation", () => {
  it("accepts the German and English word in any case", () => {
    expect(isDeleteConfirmation("LÖSCHEN")).toBe(true);
    expect(isDeleteConfirmation(" löschen ")).toBe(true);
    expect(isDeleteConfirmation("delete")).toBe(true);
  });
  it("rejects anything else", () => {
    expect(isDeleteConfirmation("")).toBe(false);
    expect(isDeleteConfirmation("loeschen")).toBe(false);
    expect(isDeleteConfirmation("ja")).toBe(false);
  });
});

describe("data export", () => {
  const sql = readdirSync(join(__dirname, "../../../supabase/migrations"))
    .filter((f) => f.endsWith(".sql"))
    .map((f) => readFileSync(join(__dirname, "../../../supabase/migrations", f), "utf8"))
    .join("\n");
  const userTables = [...sql.matchAll(/create table (?:if not exists )?public\.(\w+) \(([\s\S]*?)\n\);/g)]
    .filter(([, , body]) => /references auth\.users/.test(body))
    .map(([, name]) => name);

  it("covers every table that holds user data", () => {
    const exported = EXPORT_TABLES.map((t) => t.table);
    expect(userTables.length).toBeGreaterThan(20);
    expect(userTables.filter((t) => !exported.includes(t))).toEqual([]);
  });

  it("deletes everything with the user (all user tables cascade)", () => {
    const refs = [...sql.matchAll(/references auth\.users\s*\(id\)([^,\n]*)/g)].map(([, rest]) => rest);
    expect(refs.length).toBeGreaterThan(20);
    expect(refs.every((r) => /on delete cascade/.test(r))).toBe(true);
  });

  it("never exports secrets", () => {
    const cols = (t: string) => EXPORT_TABLES.find((x) => x.table === t)?.columns ?? "*";
    expect(cols("api_tokens")).not.toMatch(/token_hash|\*/);
    expect(cols("garmin_connections")).not.toMatch(/enc_tokens|\*/);
    expect(cols("strava_connections")).not.toMatch(/enc_tokens|\*/);
    expect(cols("push_subscriptions")).not.toMatch(/p256dh|auth|\*/);
  });

  it("names the file by date", () => {
    expect(exportFileName("2026-11-30")).toBe("visely-export-2026-11-30.json");
  });
});
