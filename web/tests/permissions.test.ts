// Runs the real migration files in PGlite (a small Postgres inside the test) with two made-up users.
// It checks our SQL. It does not prove anything about the live Supabase project.
import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { beforeAll, describe, expect, it } from "vitest";

const A = "00000000-0000-0000-0000-00000000000a";
const B = "00000000-0000-0000-0000-00000000000b";
const CV = "10000000-0000-0000-0000-000000000001";
const MATCH = "20000000-0000-0000-0000-000000000001";
const SESSION = "30000000-0000-0000-0000-000000000001";

const DENIED = "42501"; // no grant, or RLS refused the new row
const BAD_LINK = "23503"; // foreign key refused

const TABLES = [
  "profiles", "cv_documents", "match_results", "interview_sessions", "interview_questions", "applications", "ai_usage",
];
const ownerColumn = (table: string) => (table === "profiles" ? "id" : "user_id");
const migration = (name: string) => readFileSync(`supabase/migrations/${name}.sql`, "utf8");

// The parts of Supabase that our migrations need.
const SUPABASE_PARTS = `
  create role anon nologin; create role authenticated nologin;
  create schema auth; create schema storage;
  create table auth.users (id uuid primary key, raw_user_meta_data jsonb default '{}');
  create function auth.uid() returns uuid language sql stable
    as $$ select nullif(current_setting('request.uid', true), '')::uuid $$;
  create table storage.buckets (id text primary key, name text, public bool, file_size_limit bigint, allowed_mime_types text[]);
  create table storage.objects (id uuid primary key default gen_random_uuid(), bucket_id text, name text);
  alter table storage.objects enable row level security;
  create function storage.foldername(name text) returns text[] language sql immutable
    as $$ select (string_to_array(name, '/'))[1:array_length(string_to_array(name, '/'), 1) - 1] $$;
  grant usage on schema auth, storage, public to anon, authenticated;
  grant select, insert, update, delete on storage.objects to anon, authenticated;`;

let db: PGlite;

// Run SQL as a logged-in user (or a visitor when user is null). Returns the row count or the error code.
async function as(user: string | null, sql: string): Promise<number | string> {
  try {
    return await db.transaction(async (tx) => {
      await tx.exec(`set local role ${user ? "authenticated" : "anon"}; set local request.uid = '${user ?? ""}'`);
      const result = await tx.query(sql);
      return result.rows.length || (result.affectedRows ?? 0);
    });
  } catch (error) {
    return (error as { code: string }).code;
  }
}

async function allRows() {
  const lists = await Promise.all(TABLES.map((t) => db.query(`select * from ${t} order by 1`)));
  return lists.map((l) => l.rows);
}

let rowsBefore: unknown;
let rowsAfter: unknown;
let rowsAfter0003: Record<string, unknown>[][];

beforeAll(async () => {
  db = new PGlite();
  await db.exec(SUPABASE_PARTS);
  await db.exec(migration("0001_init"));
  // User A already has data before 0002 runs.
  await db.exec(`
    insert into auth.users (id) values ('${A}'), ('${B}');
    insert into cv_documents (id, user_id, file_path, file_name, extracted_text) values ('${CV}', '${A}', 'p', 'f', 't');
    insert into match_results (id, user_id, cv_id, job_description, score, result) values ('${MATCH}', '${A}', '${CV}', 'j', 50, '{}');
    insert into interview_sessions (id, user_id, match_id, role, difficulty, interview_type) values ('${SESSION}', '${A}', '${MATCH}', 'r', 'd', 't');
    insert into interview_questions (user_id, session_id, position, question) values ('${A}', '${SESSION}', 1, 'q');
    insert into applications (user_id, match_id, company, role) values ('${A}', '${MATCH}', 'c', 'r');
    insert into ai_usage (user_id, kind) values ('${A}', 'cv_match');`);
  rowsBefore = await allRows();
  await db.exec(migration("0002_grants_and_ownership"));
  rowsAfter = await allRows();
  await db.exec(migration("0003_cv_review"));
  rowsAfter0003 = (await allRows()) as Record<string, unknown>[][];
}, 60_000);

describe("0002 migration", () => {
  it("keeps every existing row unchanged", () => {
    expect(rowsAfter).toEqual(rowsBefore);
  });

  it.each(TABLES)("%s: the owner can read, another user sees nothing, a visitor is refused", async (table) => {
    const ownRows = `select * from ${table} where ${ownerColumn(table)} = '${A}'`;
    expect(await as(A, ownRows)).toBe(1);
    expect(await as(B, ownRows)).toBe(0);
    expect(await as(null, ownRows)).toBe(DENIED);
  });

  it.each(["cv_documents", "match_results", "interview_sessions", "interview_questions", "applications"])(
    "%s: another user cannot change, delete or take over rows",
    async (table) => {
      expect(await as(B, `update ${table} set user_id = '${B}'`)).toBe(0);
      expect(await as(B, `delete from ${table}`)).toBe(0);
      expect(await as(A, `update ${table} set user_id = '${B}'`)).toBe(DENIED);
    },
  );

  it("a user cannot create a row for someone else", async () => {
    expect(await as(B, `insert into applications (user_id, company, role) values ('${A}', 'c', 'r')`)).toBe(DENIED);
  });

  it("a user cannot link to another user's rows", async () => {
    const link = (sql: string) => as(B, sql);
    expect(await link(`insert into interview_questions (session_id, position, question) values ('${SESSION}', 2, 'x')`)).toBe(BAD_LINK);
    expect(await link(`insert into applications (company, role, match_id) values ('c', 'r', '${MATCH}')`)).toBe(BAD_LINK);
    expect(await link(`insert into interview_sessions (role, difficulty, interview_type, match_id) values ('r', 'd', 't', '${MATCH}')`)).toBe(BAD_LINK);
    expect(await link(`insert into match_results (cv_id, job_description, score, result) values ('${CV}', 'j', 1, '{}')`)).toBe(BAD_LINK);
  });

  it("a user can edit profile details but not the plan", async () => {
    expect(await as(A, `update profiles set full_name = 'Test' where id = '${A}'`)).toBe(1);
    expect(await as(B, `update profiles set full_name = 'Hacked' where id = '${A}'`)).toBe(0);
    expect(await as(A, "update profiles set plan = 'pro'")).toBe(DENIED);
  });

  it("a user can add usage rows but cannot reset them", async () => {
    expect(await as(A, "insert into ai_usage (kind) values ('start_attempt'), ('answer_attempt')")).toBe(2);
    expect(await as(A, "delete from ai_usage")).toBe(DENIED);
    expect(await as(A, "update ai_usage set created_at = now() - interval '1 year'")).toBe(DENIED);
  });

  it("CV files are private to their owner", async () => {
    expect(await as(A, `insert into storage.objects (bucket_id, name) values ('cvs', '${A}/cv.pdf')`)).toBe(1);
    expect(await as(B, `insert into storage.objects (bucket_id, name) values ('cvs', '${A}/bad.pdf')`)).toBe(DENIED);
    expect(await as(B, "select * from storage.objects")).toBe(0);
  });

  it("deleting a CV or match keeps the linked rows; deleting an interview removes its questions", async () => {
    expect(await as(A, `delete from cv_documents where id = '${CV}'`)).toBe(1);
    expect(await as(A, "select * from match_results where cv_id is null")).toBe(1);
    expect(await as(A, `delete from match_results where id = '${MATCH}'`)).toBe(1);
    expect(await as(A, "select * from applications where match_id is null")).toBe(1);
    expect(await as(A, `delete from interview_sessions where id = '${SESSION}'`)).toBe(1);
    expect(await as(A, "select * from interview_questions")).toBe(0);
  });

  it("a second run is refused and changes nothing", async () => {
    const before = await allRows();
    await expect(db.exec(migration("0002_grants_and_ownership"))).rejects.toThrow(/already exists/);
    await db.exec("rollback");
    expect(await allRows()).toEqual(before);
    expect(await as(B, `select * from profiles where id = '${B}'`)).toBe(1);
  });
});

// Runs last, because the tests above delete rows.
describe("0003 migration", () => {
  const NEW_CV = "10000000-0000-0000-0000-000000000002";
  const insert = (columns: string, values: string) =>
    as(A, `insert into cv_documents (file_path, file_name, extracted_text, ${columns}) values ('p', 'f', 't', ${values})`);

  it("only adds three columns: every old value stays the same", () => {
    const old = rowsAfter as Record<string, unknown>[][];
    const expected = old.map((rows, i) =>
      TABLES[i] === "cv_documents" ? rows.map((row) => ({ ...row, parsed: null, reviewed_at: null, text_source: "text" })) : rows,
    );
    expect(rowsAfter0003).toEqual(expected);
  });

  it("the owner can review a CV; another user and a visitor cannot see or change it", async () => {
    expect(await insert("id, parsed", `'${NEW_CV}', '{"skills":["React"]}'`)).toBe(1);
    const review = `update cv_documents set parsed = '{"skills":[]}', reviewed_at = now() where id = '${NEW_CV}'`;
    const read = `select parsed, reviewed_at, text_source from cv_documents where id = '${NEW_CV}'`;
    expect([await as(A, review), await as(A, read)]).toEqual([1, 1]);
    expect([await as(B, review), await as(B, read)]).toEqual([0, 0]);
    expect([await as(null, review), await as(null, read)]).toEqual([DENIED, DENIED]);
  });

  it("refuses wrong values", async () => {
    const REFUSED = "23514"; // a check failed
    expect(await insert("parsed", "'[1]'")).toBe(REFUSED);
    expect(await insert("reviewed_at", "now()")).toBe(REFUSED);
    expect(await insert("text_source", "'guess'")).toBe(REFUSED);
  });

  it("a second run is refused and changes nothing", async () => {
    const before = await allRows();
    await expect(db.exec(migration("0003_cv_review"))).rejects.toThrow(/already exists/);
    await db.exec("rollback");
    expect(await allRows()).toEqual(before);
  });
});
