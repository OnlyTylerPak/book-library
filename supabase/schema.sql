-- Book Library schema. Paste into the Supabase SQL Editor and run once.
-- The app never runs migrations; this file is the record of what the database should look like.

-- Series ---------------------------------------------------------------
create table if not exists public.series (
  id          bigint generated always as identity primary key,
  created_at  timestamptz not null default now(),
  name        text not null unique,
  total_books int check (total_books > 0) -- books in the whole series, set by hand; null = not set
);

-- Books ----------------------------------------------------------------
create table if not exists public.books (
  id             bigint generated always as identity primary key,
  created_at     timestamptz not null default now(),
  title          text not null,
  author         text,
  series_id      bigint references public.series(id) on delete set null,
  series_number  numeric,
  subseries_id   bigint references public.series(id) on delete set null, -- optional second, smaller series
  subseries_number numeric,
  publisher      text,
  year           int,
  isbn           text unique,
  format         text check (format in ('Hardcover', 'Paperback', 'Mass market', 'Ebook', 'Audiobook')),
  pages          int,
  value          numeric(8,2),
  cover_path     text,
  plot           text,
  genres         text[] not null default '{}',
  owned          boolean not null default true,
  read           boolean not null default false,
  rating         smallint not null default 0 check (rating between 0 and 5)
);

create index if not exists books_series_id_idx on public.books (series_id);
create index if not exists books_subseries_id_idx on public.books (subseries_id);

-- Row-level security -----------------------------------------------------
-- Private library: only a signed-in user can read or write.
-- (For a public read-only library, drop `to authenticated` from the two "read" policies.)
alter table public.series enable row level security;
alter table public.books  enable row level security;

drop policy if exists "series read"  on public.series;
drop policy if exists "series write" on public.series;
drop policy if exists "books read"   on public.books;
drop policy if exists "books write"  on public.books;

create policy "series read"  on public.series for select to authenticated using (true);
create policy "series write" on public.series for all to authenticated using (true) with check (true);
create policy "books read"   on public.books  for select to authenticated using (true);
create policy "books write"  on public.books  for all to authenticated using (true) with check (true);

-- Cover storage ----------------------------------------------------------
-- The bucket is public so cover images load (and cache offline) by URL, but listing its
-- files needs a session. File names include a random suffix, so covers can't be guessed.
insert into storage.buckets (id, name, public)
values ('covers', 'covers', true)
on conflict (id) do nothing;

drop policy if exists "covers read"   on storage.objects;
drop policy if exists "covers insert" on storage.objects;
drop policy if exists "covers update" on storage.objects;
drop policy if exists "covers delete" on storage.objects;

create policy "covers read"   on storage.objects for select to authenticated using (bucket_id = 'covers');
create policy "covers insert" on storage.objects for insert to authenticated with check (bucket_id = 'covers');
create policy "covers update" on storage.objects for update to authenticated using (bucket_id = 'covers');
create policy "covers delete" on storage.objects for delete to authenticated using (bucket_id = 'covers');

-- Live updates -----------------------------------------------------------
-- Changes are pushed to open apps (row-level security still applies). Errors if run twice;
-- that's harmless.
alter publication supabase_realtime add table public.books, public.series;
