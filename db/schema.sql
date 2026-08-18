-- Single-user PostgreSQL schema. There is deliberately no users table.
create type media_type as enum ('movie', 'tv', 'anime');
create type watch_status as enum ('plan_to_watch', 'watching', 'on_hold', 'completed', 'dropped');

create table media (
  id uuid primary key default gen_random_uuid(),
  external_id text not null,
  external_source text not null check (external_source in ('tmdb', 'jikan')),
  type media_type not null,
  title text not null,
  original_title text,
  description text,
  release_date date,
  poster_url text,
  backdrop_url text,
  runtime integer,
  episode_count integer,
  genres text[] not null default '{}',
  metadata jsonb not null default '{}',
  created_at timestamptz not null default now(),
  unique (external_source, external_id)
);

create table watch_entries (
  id uuid primary key default gen_random_uuid(),
  media_id uuid not null unique references media(id) on delete cascade,
  status watch_status not null default 'plan_to_watch',
  rating numeric(2,1) check (rating between 0.5 and 5 and mod(rating * 10, 5) = 0),
  review text,
  watched_date date,
  start_date date,
  finish_date date,
  episodes_watched integer not null default 0 check (episodes_watched >= 0),
  favorite boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index watch_entries_status_idx on watch_entries(status);
create index watch_entries_watched_date_idx on watch_entries(watched_date desc);
