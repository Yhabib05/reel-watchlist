import { NextRequest, NextResponse } from "next/server";

const tmdbBase = "https://api.themoviedb.org/3/search/multi";
const poster = (path: string | null) => path ? `https://image.tmdb.org/t/p/w500${path}` : null;

/**
 * Normalizes TMDB and Jikan results into the UI's small, source-neutral shape.
 * Call `/api/search?q=dune&type=all`; TMDB requires TMDB_API_KEY in `.env.local`.
 */
export async function GET(request: NextRequest) {
  const query = request.nextUrl.searchParams.get("q")?.trim();
  const type = request.nextUrl.searchParams.get("type") ?? "all";
  if (!query) return NextResponse.json([]);

  const tasks: Promise<unknown>[] = [];
  if (type !== "anime" && (process.env.TMDB_READ_ACCESS_TOKEN || process.env.TMDB_API_KEY)) {
    const tmdbUrl = process.env.TMDB_READ_ACCESS_TOKEN
      ? `${tmdbBase}?query=${encodeURIComponent(query)}`
      : `${tmdbBase}?api_key=${process.env.TMDB_API_KEY}&query=${encodeURIComponent(query)}`;
    const headers = process.env.TMDB_READ_ACCESS_TOKEN
      ? { Authorization: `Bearer ${process.env.TMDB_READ_ACCESS_TOKEN}` }
      : undefined;
    tasks.push(fetch(tmdbUrl, { headers, next: { revalidate: 3600 } }).then(r => r.ok ? r.json() : { results: [] }));
  }
  if (type === "all" || type === "anime") {
    tasks.push(fetch(`https://api.jikan.moe/v4/anime?q=${encodeURIComponent(query)}&limit=8`, { next: { revalidate: 3600 } }).then(r => r.ok ? r.json() : { data: [] }));
  }
  const results = await Promise.all(tasks);
  const [tmdb = { results: [] }, jikan = { data: [] }] = results.length === 2 ? results as [{ results: any[] }, { data: any[] }] : type === "anime" ? [{ results: [] }, results[0] as { data: any[] }] : [results[0] as { results: any[] }, { data: [] }];
  const items = [
    ...tmdb.results.filter(x => x.media_type === "movie" || x.media_type === "tv").map(x => ({ id: `tmdb:${x.id}`, source: "tmdb", type: x.media_type === "tv" ? "TV Show" : "Movie", title: x.title ?? x.name, originalTitle: x.original_title ?? x.original_name, year: (x.release_date ?? x.first_air_date ?? "").slice(0, 4), image: poster(x.poster_path), description: x.overview })),
    ...jikan.data.map(x => ({ id: `jikan:${x.mal_id}`, source: "jikan", type: "Anime", title: x.title, originalTitle: x.title_japanese, year: String(x.year ?? ""), image: x.images?.jpg?.large_image_url ?? null, description: x.synopsis, genres: x.genres?.map((g: { name: string }) => g.name) ?? [] })),
  ];
  return NextResponse.json(items);
}
