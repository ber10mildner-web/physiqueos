/**
 * Sport mode, invite codes and the double opt-in newsletter (migration 20261212000000)
 * against an in-process Postgres with a stand-in for Supabase's auth schema.
 */
import { beforeAll, describe, expect, it } from "vitest";
import { PGlite } from "@electric-sql/pglite";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";

const A = "11111111-1111-1111-1111-111111111111";
const B = "22222222-2222-2222-2222-222222222222";
const C = "33333333-3333-3333-3333-333333333333";
let db: PGlite;

async function as<T>(user: string | null, fn: () => Promise<T>): Promise<T> {
  await db.exec(user ? `set role authenticated; select set_config('request.jwt.claim.sub', '${user}', false);` : `set role anon; select set_config('request.jwt.claim.sub', '', false);`);
  try {
    return await fn();
  } finally {
    await db.exec("reset role;");
  }
}

beforeAll(async () => {
  db = new PGlite();
  await db.exec(`
    create role anon nologin; create role authenticated nologin; create role service_role nologin;
    create schema auth;
    create table auth.users (id uuid primary key, email text, raw_user_meta_data jsonb default '{}'::jsonb);
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    grant usage on schema auth to authenticated, anon;
    grant execute on function auth.uid() to authenticated, anon;
  `);
  const dir = path.join(import.meta.dirname, "../supabase/migrations");
  for (const f of readdirSync(dir).filter((x) => x.endsWith(".sql")).sort()) {
    const sql = readFileSync(path.join(dir, f), "utf8").replace("create extension if not exists pgcrypto;", "");
    // storage buckets need Supabase's storage schema; not part of this test
    if (/storage\./.test(sql)) continue;
    await db.exec(sql);
  }
  await db.exec(`insert into auth.users (id, email) values ('${A}', 'Leo@Example.de'), ('${B}', 'b@example.de')`);
}, 120_000);

describe("sport mode", () => {
  it("nutrition tracking is on by default and can be switched off by the user", async () => {
    const r = await db.query<{ nutrition_tracking: boolean }>(`select nutrition_tracking from public.profiles where id = '${A}'`);
    expect(r.rows[0].nutrition_tracking).toBe(true);
    await as(A, () => db.exec(`update public.profiles set nutrition_tracking = false where id = '${A}'`));
    const s = await db.query<{ nutrition_tracking: boolean }>(`select nutrition_tracking from public.profiles where id = '${A}'`);
    expect(s.rows[0].nutrition_tracking).toBe(false);
  });
});

describe("invite friends", () => {
  it("creates one stable code and counts friends who signed up with it", async () => {
    const code = (await as(A, () => db.query<{ c: string }>(`select public.ensure_referral_code() as c`))).rows[0].c;
    expect(code).toMatch(/^[a-z0-9]{7}$/);
    const again = (await as(A, () => db.query<{ c: string }>(`select public.ensure_referral_code() as c`))).rows[0].c;
    expect(again).toBe(code);
    await db.exec(`insert into auth.users (id, email, raw_user_meta_data) values ('${C}', 'c@example.de', '{"src":"freunde","cmp":"r-${code}"}')`);
    const r = (await as(A, () => db.query<{ joined: number; active: number }>(`select * from public.my_referrals()`))).rows[0];
    expect(Number(r.joined)).toBe(1);
    expect(Number(r.active)).toBe(0);
    await db.exec(`insert into public.weight_entries (user_id, entry_date, weight_kg) values ('${C}', '2026-12-12', 70)`);
    expect(Number((await as(A, () => db.query<{ active: number }>(`select * from public.my_referrals()`))).rows[0].active)).toBe(1);
    // B has no code and no friends
    expect(Number((await as(B, () => db.query<{ joined: number }>(`select * from public.my_referrals()`))).rows[0].joined)).toBe(0);
    // nobody can set another user's code or read other profiles
    await as(B, () => db.exec(`update public.profiles set referral_code = 'abcdefg' where id = '${A}'`));
    expect((await db.query<{ referral_code: string }>(`select referral_code from public.profiles where id = '${A}'`)).rows[0].referral_code).toBe(code);
  });
});

describe("newsletter", () => {
  it("needs the confirmation click, and unsubscribe works with the token only", async () => {
    const token = (await as(A, () => db.query<{ t: string }>(`select public.newsletter_subscribe('Ja, schickt mir News') as t`))).rows[0].t;
    const row = (await as(A, () => db.query<{ email: string; confirmed_at: string | null }>(`select email, confirmed_at from public.newsletter_subscribers`))).rows;
    expect(row).toEqual([{ email: "leo@example.de", confirmed_at: null }]);
    // users can't confirm themselves by writing the table
    await expect(as(A, () => db.exec(`update public.newsletter_subscribers set confirmed_at = now()`))).rejects.toThrow(/permission denied/);
    // B sees nothing of A
    expect((await as(B, () => db.query(`select * from public.newsletter_subscribers`))).rows).toEqual([]);
    // not an admin: B can't list recipients
    await expect(as(B, () => db.query(`select * from public.newsletter_recipients()`))).rejects.toThrow(/not allowed/);

    expect((await as(null, () => db.query<{ ok: boolean }>(`select public.newsletter_confirm('00000000-0000-0000-0000-000000000000') as ok`))).rows[0].ok).toBe(false);
    expect((await as(null, () => db.query<{ ok: boolean }>(`select public.newsletter_confirm('${token}') as ok`))).rows[0].ok).toBe(true);

    await db.exec(`insert into public.app_admins (user_id) values ('${A}') on conflict do nothing`);
    const rec = (await as(A, () => db.query<{ email: string }>(`select email from public.newsletter_recipients()`))).rows;
    expect(rec).toEqual([{ email: "leo@example.de" }]);

    expect((await as(null, () => db.query<{ ok: boolean }>(`select public.newsletter_unsubscribe('${token}') as ok`))).rows[0].ok).toBe(true);
    expect((await as(A, () => db.query(`select * from public.newsletter_recipients()`))).rows).toEqual([]);
    // a confirmed link can't bring an unsubscribed address back
    expect((await as(null, () => db.query<{ ok: boolean }>(`select public.newsletter_confirm('${token}') as ok`))).rows[0].ok).toBe(false);

    // ticking the box again starts a new pending subscription with a new token
    const t2 = (await as(A, () => db.query<{ t: string }>(`select public.newsletter_subscribe('Ja') as t`))).rows[0].t;
    expect(t2).not.toBe(token);
    expect((await as(A, () => db.query(`select * from public.newsletter_recipients()`))).rows).toEqual([]);
  });
});

describe("sign-up source", () => {
  it("can't be changed afterwards by the user (no fake invites)", async () => {
    await as(B, () => db.exec(`update public.profiles set signup_source = 'freunde', signup_campaign = 'r-zzzzzzz', referral_code = 'bbbbbbb' where id = '${B}'`));
    const r = (await db.query<{ signup_source: string | null; referral_code: string | null }>(`select signup_source, referral_code from public.profiles where id = '${B}'`)).rows[0];
    expect(r.signup_source).toBeNull();
    // a code can be set when none exists (ensure_referral_code), but not swapped
    expect(r.referral_code).toBe("bbbbbbb");
  });
});
