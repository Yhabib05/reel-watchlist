import { NextResponse } from "next/server";

const image = (path: string | null) => path ? `https://image.tmdb.org/t/p/w500${path}` : null;

/** Latest popular movies for the homepage. Credentials remain server-side. */
export async function GET() {
  if (!process.env.TMDB_READ_ACCESS_TOKEN && !process.env.TMDB_API_KEY) return NextResponse.json([]);
  const url = process.env.TMDB_READ_ACCESS_TOKEN
    ? "https://api.themoviedb.org/3/trending/movie/week"
    : `https://api.themoviedb.org/3/trending/movie/week?api_key=${process.env.TMDB_API_KEY}`;
  const headers = process.env.TMDB_READ_ACCESS_TOKEN ? { Authorization: `Bearer ${process.env.TMDB_READ_ACCESS_TOKEN}` } : undefined;
  try {
    const response = await fetch(url, { headers, next: { revalidate: 21600 } });
    if (!response.ok) return NextResponse.json([]);
    const data = await response.json();
    return NextResponse.json(data.results.map((movie: { id: number; title: string; release_date?: string; poster_path: string | null; genre_ids?: number[] }) => ({
      id: `tmdb:${movie.id}`,
      title: movie.title,
      year: movie.release_date?.slice(0, 4),
      image: image(movie.poster_path),
      genre: "Movie",
    })));
  } catch {
    return NextResponse.json([]);
  }
}
