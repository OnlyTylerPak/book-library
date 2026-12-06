-- Live updates: a change made on one device appears on the others within a second.
-- Run once in the Supabase SQL Editor. (schema.sql already includes this for a fresh setup.)
-- Realtime follows row-level security, so only a signed-in session receives the changes.
alter publication supabase_realtime add table public.books, public.series;
