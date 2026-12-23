-- Vision Board Scrapbook: accounts, boards and photos.
-- Paste into Supabase > SQL Editor and press Run. Safe to run more than once.

-- 1. Boards. Each row belongs to one signed-in person.
create table if not exists public.boards (
  user_id    uuid        not null default auth.uid() references auth.users (id) on delete cascade,
  id         text        not null check (char_length(id) between 1 and 64),
  doc        jsonb       not null check (octet_length(doc::text) < 2000000),
  rev        integer     not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);

alter table public.boards enable row level security;

revoke all on public.boards from anon, authenticated;
grant select, insert, update, delete on public.boards to authenticated;

drop policy if exists "Read own boards" on public.boards;
create policy "Read own boards" on public.boards for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Add own boards" on public.boards;
create policy "Add own boards" on public.boards for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Change own boards" on public.boards;
create policy "Change own boards" on public.boards for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

drop policy if exists "Delete own boards" on public.boards;
create policy "Delete own boards" on public.boards for delete to authenticated
  using ((select auth.uid()) = user_id);

-- 2. Photos. A private bucket; every file sits in a folder named after its owner.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('photos', 'photos', false, 10485760, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
  set public = excluded.public, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Read own photos" on storage.objects;
create policy "Read own photos" on storage.objects for select to authenticated
  using (bucket_id = 'photos' and (storage.foldername(name))[1] = (select auth.uid())::text);

drop policy if exists "Add own photos" on storage.objects;
create policy "Add own photos" on storage.objects for insert to authenticated
  with check (bucket_id = 'photos' and (storage.foldername(name))[1] = (select auth.uid())::text);

drop policy if exists "Delete own photos" on storage.objects;
create policy "Delete own photos" on storage.objects for delete to authenticated
  using (bucket_id = 'photos' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- 3. Lets people delete their own account. Their boards go with it.
create or replace function public.delete_my_account() returns void
  language sql security definer set search_path = ''
as $$ delete from auth.users where id = (select auth.uid()) $$;

revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;

-- Makes the new table visible to the website straight away.
notify pgrst, 'reload schema';
