create table if not exists custom_maps (
  id text primary key,
  title text not null,
  subtitle text,
  mode text not null,
  contributor_name text not null,
  payload_json text not null,
  created_at timestamptz not null default now()
);

create index if not exists custom_maps_contributor_idx on custom_maps (contributor_name, created_at desc);

create table if not exists community_events (
  id text primary key,
  title text not null,
  starts_at timestamptz not null,
  ends_at timestamptz,
  lat double precision not null,
  lon double precision not null,
  venue text,
  category text,
  description text,
  url text,
  source text,
  created_at timestamptz not null default now()
);

create index if not exists community_events_starts_idx on community_events (starts_at);
