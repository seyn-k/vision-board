/// <reference types="node" />
import { readFileSync } from 'node:fs'
import { PGlite } from '@electric-sql/pglite'
import { beforeAll, describe, expect, it } from 'vitest'

/* ---------- The database script, run in a real Postgres ---------- */
const ANA = '00000000-0000-0000-0000-00000000000a', BEN = '00000000-0000-0000-0000-00000000000b'
describe('database privacy rules', () => {
  let db: PGlite
  /** Runs one statement the way Supabase does for a visitor. */
  const as = (who: string | null, sql: string) => db.transaction(async (tx) => {
    await tx.exec(`set local role ${who ? 'authenticated' : 'anon'}; select set_config('test.uid', '${who ?? ''}', true);`)
    return (await tx.query(sql)).rows
  })
  const put = (owner: string, id: string) => `insert into public.boards (user_id, id, doc) values ('${owner}', '${id}', '{"name":"x"}')`
  const file = (owner: string) => `insert into storage.objects (bucket_id, name) values ('photos', '${owner}/pic')`

  beforeAll(async () => {
    db = new PGlite()
    // The parts Supabase provides, with its default open grants, so only our rules do the protecting.
    await db.exec(`
      create role anon; create role authenticated;
      create schema auth; create schema storage;
      grant usage on schema public, auth, storage to anon, authenticated;
      alter default privileges in schema public grant all on tables to anon, authenticated;
      alter default privileges in schema public grant execute on functions to anon, authenticated;
      create table auth.users (id uuid primary key);
      create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('test.uid', true), '')::uuid $$;
      create table storage.buckets (id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
      create table storage.objects (bucket_id text, name text, owner_id text default current_setting('test.uid', true));
      alter table storage.objects enable row level security;
      grant all on storage.objects to anon, authenticated;
      create function storage.foldername(name text) returns text[] language sql immutable as $$ select (string_to_array(name, '/'))[1:array_length(string_to_array(name, '/'), 1) - 1] $$;
      insert into auth.users values ('${ANA}'), ('${BEN}');`)
    const script = readFileSync('supabase/schema.sql', 'utf8')
    await db.exec(script)
    await db.exec(script) // It promises to be safe to run twice.
    await as(ANA, put(ANA, 'one')); await as(ANA, file(ANA))
  }, 60_000)

  it('shows people only their own boards and photos', async () => {
    expect(await as(ANA, 'select id from public.boards')).toHaveLength(1)
    expect(await as(BEN, 'select id from public.boards')).toHaveLength(0)
    expect(await as(ANA, 'select name from storage.objects')).toHaveLength(1)
    expect(await as(BEN, 'select name from storage.objects')).toHaveLength(0)
  })
  it('stops people changing, deleting or planting things in another account', async () => {
    expect(await as(BEN, `update public.boards set doc = '{}' returning id`)).toHaveLength(0)
    expect(await as(BEN, 'delete from public.boards returning id')).toHaveLength(0)
    expect(await as(BEN, 'delete from storage.objects returning name')).toHaveLength(0)
    await expect(as(BEN, put(ANA, 'planted'))).rejects.toThrow(/row-level security/)
    await expect(as(BEN, file(ANA))).rejects.toThrow(/row-level security/)
    await expect(as(ANA, `update public.boards set user_id = '${BEN}'`)).rejects.toThrow(/row-level security/)
  })
  it('gives visitors who are not signed in nothing', async () => {
    await expect(as(null, 'select * from public.boards')).rejects.toThrow(/permission denied/)
    await expect(as(null, 'select public.delete_my_account()')).rejects.toThrow(/permission denied/)
    expect(await as(null, 'select * from storage.objects')).toHaveLength(0)
  })
  it('lets a visitor open a shared board only with its code', async () => {
    const [{ token }] = await as(ANA, `insert into public.shares (board_id) values ('one') returning token`) as { token: string }[]
    expect(token).toMatch(/^[0-9a-f]{32}$/)
    const see = (who: string | null, t: string) => as(who, `select public.shared_board('${t}') as b`)
    expect(await see(null, token)).toEqual([{ b: null }]) // Nothing is published yet.
    await as(ANA, `update public.shares set doc = '{"name":"copy"}' where board_id = 'one'`)
    expect(await see(null, token)).toEqual([{ b: { name: 'copy' } }])
    expect(await see(BEN, token)).toEqual([{ b: { name: 'copy' } }])
    expect(await see(null, '%')).toEqual([{ b: null }])

    // Nobody else can find, change or end it, and the code cannot be chosen.
    await expect(as(null, 'select * from public.shares')).rejects.toThrow(/permission denied/)
    expect(await as(BEN, 'select token from public.shares')).toHaveLength(0)
    expect(await as(BEN, `update public.shares set doc = '{}' returning board_id`)).toHaveLength(0)
    expect(await as(BEN, 'delete from public.shares returning board_id')).toHaveLength(0)
    await expect(as(ANA, `insert into public.shares (token, board_id) values ('easy', 'one')`)).rejects.toThrow(/permission denied/)
    await expect(as(ANA, `update public.shares set token = 'easy'`)).rejects.toThrow(/permission denied/)
    await expect(as(BEN, `insert into public.shares (board_id) values ('one')`)).rejects.toThrow(/foreign key/)

    const photo = (t: string) => `insert into storage.objects (bucket_id, name) values ('shared', '${t}/pic')`
    await as(ANA, photo(token))
    await expect(as(BEN, photo(token))).rejects.toThrow(/row-level security/)
    await expect(as(ANA, photo('elsewhere'))).rejects.toThrow(/row-level security/)
    await expect(as(null, photo(token))).rejects.toThrow(/row-level security/)
    expect(await as(null, 'select name from storage.objects')).toHaveLength(0)
    expect(await as(BEN, 'select name from storage.objects')).toHaveLength(0)
    expect(await as(BEN, 'delete from storage.objects returning name')).toHaveLength(0)

    // Turned off, or its board deleted: the link stops at once, and its owner can still clear the photos.
    await as(ANA, put(ANA, 'two'))
    const [two] = await as(ANA, `insert into public.shares (board_id) values ('two') returning token`) as { token: string }[]
    await as(ANA, `update public.shares set doc = '{"name":"two"}' where board_id = 'two'`)
    await as(ANA, `delete from public.boards where id = 'two'`)
    expect(await see(null, two.token)).toEqual([{ b: null }])
    await as(ANA, `delete from public.shares where board_id = 'one'`)
    expect(await see(null, token)).toEqual([{ b: null }])
    expect(await as(ANA, `delete from storage.objects where bucket_id = 'shared' returning name`)).toHaveLength(1)
  })
  it('deletes only the account of the person asking', async () => {
    await as(BEN, 'select public.delete_my_account()')
    expect((await db.query('select id from auth.users')).rows).toEqual([{ id: ANA }])
    expect((await db.query('select id from public.boards')).rows).toHaveLength(1)
  })
})
