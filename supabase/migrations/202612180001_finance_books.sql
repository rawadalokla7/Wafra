-- Apply only to the new, dedicated Wafra project.
begin;
create schema if not exists wafra_private;
revoke all on schema wafra_private from public, anon, authenticated;
grant usage on schema wafra_private to authenticated;

-- An enrolled TOTP factor must be verified before reading or writing.
create or replace function wafra_private.session_allowed()
returns boolean language sql stable security definer set search_path = ''
as $$
  select auth.uid() is not null and (
    (auth.jwt()->>'aal') = 'aal2' or not exists(
      select 1 from auth.mfa_factors as f
      where f.user_id = auth.uid() and f.status = 'verified'
    )
  );
$$;
revoke all on function wafra_private.session_allowed() from public, anon;
grant execute on function wafra_private.session_allowed() to authenticated;

create table public.finance_books (
 user_id uuid primary key references auth.users(id) on delete cascade,
 revision integer not null check (revision>0),
 book jsonb not null check (
   jsonb_typeof(book)='object' and book ?& array['version','wallets','entries','targets','limits','primary','owner','quiet']
   and book->'version'='1'::jsonb
   and jsonb_typeof(book->'wallets')='array'
   and jsonb_typeof(book->'entries')='array'
   and jsonb_typeof(book->'targets')='array'
   and jsonb_typeof(book->'limits')='object'
   and octet_length(book::text)<=3000000
 ),
 updated_at timestamptz not null default now()
);
create function wafra_private.check_version() returns trigger
language plpgsql set search_path='' as $$
begin
  if (tg_op='INSERT' and new.revision<>1) or
     (tg_op='UPDATE' and new.revision<>old.revision+1) then
    raise exception 'Revision conflict';
  end if;
  new.updated_at := now();
  return new;
end $$;
revoke all on function wafra_private.check_version() from public,anon,authenticated;
create trigger check_book_version before insert or update on public.finance_books
for each row execute function wafra_private.check_version();

alter table public.finance_books enable row level security;
revoke all on public.finance_books from public, anon, authenticated;
grant select,insert(user_id,revision,book),update(revision,book) on public.finance_books to authenticated;
create policy read_own on public.finance_books for select to authenticated
using (user_id=(select auth.uid()) and (select wafra_private.session_allowed()));
create policy add_own on public.finance_books for insert to authenticated
with check (user_id=(select auth.uid()) and (select wafra_private.session_allowed()));
create policy change_own on public.finance_books for update to authenticated
using (user_id=(select auth.uid()) and (select wafra_private.session_allowed()))
with check (user_id=(select auth.uid()) and (select wafra_private.session_allowed()));
commit;
