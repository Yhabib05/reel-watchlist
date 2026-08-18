# Reel — Personal Cinematic Journal

A dark, responsive Next.js MVP for tracking movies, TV shows, and anime. It includes a polished home dashboard, library filters, search experience, diary, progress cards, favorites, and stats screen.

## Run locally

From this folder run:

```powershell
npm install
npm run dev
```

Then open `http://localhost:3000`.

Run [`db/schema.sql`](./db/schema.sql) in Supabase's SQL editor to create the single-user data model.

## Production wiring

The UI is seeded with example entries to make the product immediately explorable. Use `.env.example` as the configuration starting point. The next implementation layer is:

- `/api/search` already normalizes TMDB film/TV and Jikan/MyAnimeList anime results; set `TMDB_API_KEY` to enable TMDB.
- PostgreSQL tables for `Media` and `WatchEntry`
- Single-admin password-hash authentication for write actions

The UI intentionally uses no user registration, social features, or multi-user data model.
