-- Make an existing (public-read) Book Library private. Run once in the Supabase SQL Editor.
-- schema.sql already has these policies for a fresh setup.

drop policy if exists "books read"  on public.books;
drop policy if exists "series read" on public.series;
drop policy if exists "covers read" on storage.objects;

create policy "books read"  on public.books  for select to authenticated using (true);
create policy "series read" on public.series for select to authenticated using (true);
create policy "covers read" on storage.objects for select to authenticated using (bucket_id = 'covers');
