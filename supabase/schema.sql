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

-- 4. Share links. Each row is a published copy of one board. Nobody can list these: a visitor must already
--    hold the long random code, and only gets the copy, never the owner's name, id or other boards.
create table if not exists public.shares (
  token      text        primary key default replace(gen_random_uuid()::text, '-', ''),
  user_id    uuid        not null default auth.uid() references auth.users (id) on delete cascade,
  board_id   text        not null,
  doc        jsonb       check (octet_length(doc::text) < 2000000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, board_id),
  -- Deleting the board ends its link.
  foreign key (user_id, board_id) references public.boards (user_id, id) on delete cascade
);

alter table public.shares enable row level security;

revoke all on public.shares from anon, authenticated;
grant select, delete on public.shares to authenticated;
-- The code itself is always made by the database, so it can never be a guessable one.
grant insert (board_id), update (doc, updated_at) on public.shares to authenticated;

drop policy if exists "Manage own shares" on public.shares;
create policy "Manage own shares" on public.shares for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

create or replace function public.shared_board(p_token text) returns jsonb
  language sql stable security definer set search_path = ''
as $$ select doc from public.shares where token = p_token $$;

revoke all on function public.shared_board(text) from public;
grant execute on function public.shared_board(text) to anon, authenticated;

-- Copies of the photos on shared boards, in a folder named after the code. Anyone with the full address can open
-- one, but only the person who added them can list, replace or remove them.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('shared', 'shared', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
  set public = excluded.public, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "See own shared photos" on storage.objects;
create policy "See own shared photos" on storage.objects for select to authenticated
  using (bucket_id = 'shared' and owner_id = (select auth.uid())::text);

drop policy if exists "Add shared photos" on storage.objects;
create policy "Add shared photos" on storage.objects for insert to authenticated
  with check (bucket_id = 'shared'
    and (storage.foldername(name))[1] in (select token from public.shares where user_id = (select auth.uid())));

drop policy if exists "Remove own shared photos" on storage.objects;
create policy "Remove own shared photos" on storage.objects for delete to authenticated
  using (bucket_id = 'shared' and owner_id = (select auth.uid())::text);

-- Makes the new tables visible to the website straight away.
notify pgrst, 'reload schema';
