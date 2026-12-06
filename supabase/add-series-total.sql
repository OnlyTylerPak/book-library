-- How many books a series has in total (set by hand), so the app can show progress like
-- "6 of 7 owned", list missing numbers and mark a series complete. Blank = not set.
-- Run once in the Supabase SQL Editor. (schema.sql already includes this for a fresh setup.)
alter table public.series
  add column if not exists total_books int check (total_books > 0);
