-- Sub-series: a book can also belong to a second, smaller series with its own number,
-- e.g. The Chalice of the Gods is Percy Jackson and the Olympians #6 and
-- The Senior Year Adventures #1. Run once in the Supabase SQL Editor.
-- (schema.sql already includes this for a fresh setup.)
alter table public.books
  add column if not exists subseries_id     bigint references public.series(id) on delete set null,
  add column if not exists subseries_number numeric;

create index if not exists books_subseries_id_idx on public.books (subseries_id);
