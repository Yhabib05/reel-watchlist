import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";

const statuses = {
  "Plan to Watch": "plan_to_watch",
  Watching: "watching",
  Completed: "completed",
  "On Hold": "on_hold",
  Dropped: "dropped",
} as const;
const displayStatus = Object.fromEntries(Object.entries(statuses).map(([label, value]) => [value, label]));

function db() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  return url && key ? createClient(url, key) : null;
}

export async function GET() {
  const supabase = db();
  if (!supabase) return NextResponse.json({ error: "Supabase is not configured" }, { status: 503 });
  const { data, error } = await supabase.from("watch_entries").select("status,rating,review,watched_date,episodes_watched,favorite,media(*) ").order("updated_at", { ascending: false });
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  const items = (data ?? []).map((entry: any) => {
    const media = entry.media;
    return {
      title: media.title,
      year: media.release_date?.slice(0, 4) ?? "—",
      type: media.type === "tv" ? "TV Show" : media.type === "anime" ? "Anime" : "Movie",
      rating: Number(entry.rating ?? 0),
      watched: entry.watched_date ? new Date(`${entry.watched_date}T12:00:00`).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : "Not watched yet",
      image: media.title === "Perfect Days" ? "https://static1.tribute.ca/poster/660x980/perfect-days-174639.jpg" : media.poster_url,
      genre: media.genres?.[0] ?? "",
      progress: media.metadata?.personal_progress ?? (entry.episodes_watched ? `${entry.episodes_watched} episodes` : ""),
      status: displayStatus[entry.status] ?? "Plan to Watch",
      favorite: entry.favorite,
      review: entry.review ?? "",
    };
  });
  return NextResponse.json(items);
}

export async function POST(request: Request) {
  const supabase = db();
  if (!supabase) return NextResponse.json({ error: "Supabase is not configured" }, { status: 503 });
  const item = await request.json();
  const externalId = `${item.type}:${item.title}`.toLowerCase().replace(/[^a-z0-9]+/g, "-");
  const { data: media, error: mediaError } = await supabase.from("media").upsert({
    external_id: externalId,
    external_source: "reel",
    type: item.type === "TV Show" ? "tv" : item.type === "Anime" ? "anime" : "movie",
    title: item.title,
    release_date: /^\d{4}$/.test(item.year) ? `${item.year}-01-01` : null,
    poster_url: item.image,
    genres: item.genre ? [item.genre] : [],
    metadata: { personal_progress: item.progress ?? "" },
  }, { onConflict: "external_source,external_id" }).select("id").single();
  if (mediaError) return NextResponse.json({ error: mediaError.message }, { status: 500 });
  const watchedDate = item.status === "Completed" && item.watched !== "Not watched yet" ? new Date(item.watched).toISOString().slice(0, 10) : null;
  const episodes = Number.parseInt(item.progress, 10);
  const { error: entryError } = await supabase.from("watch_entries").upsert({
    media_id: media.id,
    status: statuses[item.status as keyof typeof statuses] ?? "plan_to_watch",
    rating: item.rating || null,
    review: item.review || null,
    watched_date: watchedDate,
    episodes_watched: Number.isFinite(episodes) ? episodes : 0,
    favorite: Boolean(item.favorite),
    updated_at: new Date().toISOString(),
  }, { onConflict: "media_id" });
  if (entryError) return NextResponse.json({ error: entryError.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
