import { NextRequest, NextResponse } from "next/server";

const poster = (path: string | null) => path ? `https://image.tmdb.org/t/p/w500${path}` : null;

/** Popular discovery titles: TMDB for movies, Jikan/MyAnimeList for anime. */
export async function GET(request: NextRequest) {
  const type = request.nextUrl.searchParams.get("type") === "anime" ? "anime" : "movie";
  try {
    if (type === "anime") {
      const response = await fetch("https://api.jikan.moe/v4/top/anime?filter=bypopularity&limit=12", { next: { revalidate: 21600 } });
      if (!response.ok) return NextResponse.json([]);
      const data = await response.json();
      return NextResponse.json(data.data.map((anime: { mal_id: number; title: string; year?: number; images?: { jpg?: { large_image_url?: string } }; genres?: Array<{ name: string }> }) => ({
        id: `jikan:${anime.mal_id}`,
        title: anime.title,
        year: anime.year ? String(anime.year) : "—",
        image: anime.images?.jpg?.large_image_url ?? null,
        genre: anime.genres?.[0]?.name ?? "Anime",
        type: "Anime",
      })));
    }
    if (!process.env.TMDB_READ_ACCESS_TOKEN && !process.env.TMDB_API_KEY) return NextResponse.json([]);
    const url = process.env.TMDB_READ_ACCESS_TOKEN
      ? "https://api.themoviedb.org/3/movie/popular?language=en-US&page=1"
      : `https://api.themoviedb.org/3/movie/popular?language=en-US&page=1&api_key=${process.env.TMDB_API_KEY}`;
    const headers = process.env.TMDB_READ_ACCESS_TOKEN ? { Authorization: `Bearer ${process.env.TMDB_READ_ACCESS_TOKEN}` } : undefined;
    const response = await fetch(url, { headers, next: { revalidate: 21600 } });
    if (!response.ok) return NextResponse.json([]);
    const data = await response.json();
    return NextResponse.json(data.results.map((movie: { id: number; title: string; release_date?: string; poster_path: string | null }) => ({
      id: `tmdb:${movie.id}`,
      title: movie.title,
      year: movie.release_date?.slice(0, 4) ?? "—",
      image: poster(movie.poster_path),
      genre: "Movie",
      type: "Movie",
    })));
  } catch {
    return NextResponse.json([]);
  }
}
