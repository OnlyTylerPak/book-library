-- Sample books for testing the list. Paste into the Supabase SQL Editor and run once.
-- Safe to re-run: existing ISBNs and series names are skipped.
-- Covers point at Open Library URLs (the http fallback in cover_path).
-- Remove later with:  delete from books where isbn in (...the ISBNs below...);

insert into public.series (name) values ('Percy Jackson and the Olympians')
on conflict (name) do nothing;

insert into public.books
  (title, author, series_id, series_number, publisher, year, isbn, format, pages, value, cover_path, genres, owned, read, rating)
values
  ('The Hobbit', 'J.R.R. Tolkien', null, null, 'Mariner Books', 2012, '9780547928227', 'Paperback', 300, 8.99,
   'https://covers.openlibrary.org/b/isbn/9780547928227-M.jpg', '{Fantasy,Classics}', true, true, 5),
  ('The Hunger Games', 'Suzanne Collins', null, null, 'Scholastic', 2010, '9780439023528', 'Paperback', 384, 6.50,
   'https://covers.openlibrary.org/b/isbn/9780439023528-M.jpg', '{"Young adult",Dystopian}', true, true, 4),
  ('The Lightning Thief', 'Rick Riordan', (select id from public.series where name = 'Percy Jackson and the Olympians'), 1,
   'Disney-Hyperion', 2006, '9780786838653', 'Paperback', 416, 3.41,
   'https://covers.openlibrary.org/b/isbn/9780786838653-M.jpg', '{Fantasy,"Middle grade"}', true, true, 4),
  ('The Sea of Monsters', 'Rick Riordan', (select id from public.series where name = 'Percy Jackson and the Olympians'), 2,
   'Disney-Hyperion', 2007, '9781423103349', 'Paperback', 320, 3.41,
   'https://covers.openlibrary.org/b/isbn/9781423103349-M.jpg', '{Fantasy,"Middle grade"}', true, false, 0),
  ('The Titan''s Curse', 'Rick Riordan', (select id from public.series where name = 'Percy Jackson and the Olympians'), 3,
   'Disney-Hyperion', 2008, '9781423101482', 'Hardcover', 352, 12.00,
   'https://covers.openlibrary.org/b/isbn/9781423101482-M.jpg', '{Fantasy,"Middle grade"}', true, false, 0),
  ('Project Hail Mary', 'Andy Weir', null, null, 'Ballantine Books', 2021, '9780593135204', 'Hardcover', 496, 28.99,
   'https://covers.openlibrary.org/b/isbn/9780593135204-M.jpg', '{"Science fiction"}', true, true, 5),
  ('Dune', 'Frank Herbert', null, null, 'Ace', 2020, '9780441172719', 'Mass market', 896, 10.99,
   'https://covers.openlibrary.org/b/isbn/9780441172719-M.jpg', '{"Science fiction",Classics}', true, false, 0),
  ('A Wizard of Earthsea', 'Ursula K. Le Guin', null, null, 'Houghton Mifflin Harcourt', 2012, '9780547773742', 'Paperback', 264, null,
   'https://covers.openlibrary.org/b/isbn/9780547773742-M.jpg', '{Fantasy}', false, false, 0)
on conflict (isbn) do nothing;
