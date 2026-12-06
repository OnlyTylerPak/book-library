# Book Library

A personal book library tracker: a mobile-first React app on GitHub Pages, with Supabase for the database, sign-in and cover storage.

## One-time setup

**Supabase**

1. Create a free project at supabase.com.
2. SQL Editor → paste [supabase/schema.sql](supabase/schema.sql) → Run. This creates the `books` and `series` tables, row-level security and the `covers` bucket. The library is private: only a signed-in user can read or write it, and signed-out visitors see only the sign-in screen. (An existing public-read setup is switched over with [supabase/make-private.sql](supabase/make-private.sql).)
3. Authentication → Users → Add user (your email and a password).
4. Authentication → Sign In / Providers → turn off **Allow new users to sign up**.
5. Project Settings → API: copy the Project URL and the `anon` public key.

**Local**

```sh
cp .env.example .env.local   # then paste the URL and anon key
npm install
npm run dev                  # http://localhost:5173
```

**GitHub**

1. Push this repo to GitHub (public, so the free plan can use Pages).
2. Settings → Secrets and variables → Actions → add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
3. Settings → Pages → Source: **GitHub Actions**.
4. Push to `main`. The site appears at `https://<user>.github.io/<repo-name>/`. The base path comes from the repo name, so renaming the repo needs no code change.

## Install on iPhone

The **+** screen scans a book's ISBN with the camera: it says if you already own it, or looks it up to add. The first scan asks for camera access. Offline, type an ISBN into the library search to check whether you own it.

Open the site in Safari → Share → **Add to Home Screen**. It opens full screen like an app. After one visit with signal, the library, covers and search work offline; editing needs a connection. New deploys download in the background; the sync button (🔄) in the library header gets a dot. It opens a Sync screen showing cloud changes to download (Sync Changes) and the app version (Update app).

## Optional: Google Books API key

ISBN lookup asks Google Books and Open Library. Without a key, Google's shared quota often runs out and lookups use Open Library alone. To add a key (free, 1,000 lookups a day):

1. In Google Cloud Console, create a project, enable **Books API**, and create an **API key**.
2. Restrict the key: API restrictions → Books API; Website restrictions → `https://<user>.github.io/*` and `http://localhost:5173/*`.
3. Put it in `.env.local` as `VITE_GOOGLE_BOOKS_API_KEY`, and add the same repository secret on GitHub.

## Keep-alive

Supabase pauses free projects after a week without activity. The `Keep Supabase awake` workflow pings the database every 3 days.

GitHub turns off scheduled workflows in a public repo after 60 days with no commits. If the app ever shows as paused, open the Actions tab, re-enable the workflow and run it by hand (then restore the project in Supabase if needed).
