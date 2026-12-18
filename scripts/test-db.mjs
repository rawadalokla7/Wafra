import { PGlite } from '@electric-sql/pglite'
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
// Emulate Supabase identity functions only. The policies and grants run in actual Postgres.
const db = new PGlite()
const a = '00000000-0000-4000-8000-000000000001',
  b = '00000000-0000-4000-8000-000000000002'
try {
  await db.exec(`create role anon; create role authenticated;
create schema auth;
create table auth.users(id uuid primary key);
create table auth.mfa_factors(user_id uuid,status text);
insert into auth.users values ('${a}'), ('${b}');
create function auth.uid() returns uuid language sql stable as $$ select current_setting('mock.uid')::uuid $$;
create function auth.jwt() returns jsonb language sql stable as $$ select jsonb_build_object('aal',current_setting('mock.aal')) $$;
grant usage on schema auth to authenticated;`)
  await db.exec(readFileSync('supabase/migrations/202612180001_finance_books.sql', 'utf8'))
  const book = JSON.stringify({
    version: 1,
    wallets: [{ id: 'main', unit: 'SAR', name: '', start: 0 }],
    entries: [],
    limits: {},
    targets: [],
    primary: 'main',
    owner: '',
    quiet: false,
  })
  const insert = (user) =>
    db.query('insert into public.finance_books(user_id,revision,book) values ($1,1,$2) returning revision', [
      user,
      book,
    ])
  const read = async () =>
    (await db.query('select user_id from public.finance_books')).rows.map((x) => x.user_id)
  await db.exec('set role anon')
  await assert.rejects(read, /permission denied/)
  await db.exec(`set role authenticated;set mock.uid='${a}';set mock.aal='aal1'`)
  await assert.rejects(() => insert(b), /row-level security/)
  await insert(a)
  assert.deepEqual(await read(), [a])
  await db.exec(`set mock.uid='${b}'`)
  assert.deepEqual(await read(), [])
  await insert(b)
  assert.deepEqual(await read(), [b])
  const r = await db.query('update public.finance_books set revision=2 where user_id=$1', [a])
  assert.equal(r.affectedRows, 0)
  await assert.rejects(() => db.exec('update public.finance_books set revision=3'), /Revision conflict/)
  await db.exec('update public.finance_books set revision=2')
  await assert.rejects(() => db.exec('delete from public.finance_books'), /permission denied/)
  await db.exec(`reset role; insert into auth.mfa_factors values ('${b}','verified');set role authenticated`)
  assert.deepEqual(await read(), [])
  await db.exec("set mock.aal='aal2'")
  assert.deepEqual(await read(), [b])
  console.log(
    'PASS Postgres · guest denied, owner-only read/insert/update, version guard, MFA, deletion denied',
  )
} finally {
  await db.close()
}
