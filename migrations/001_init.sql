create table if not exists collections (
  id text primary key,
  name text not null,
  description text,
  created_at timestamptz not null default now()
);

create table if not exists media_items (
  id text primary key,
  collection_id text references collections(id),
  title text not null,
  media_type text not null,
  capture_date text,
  capture_date_end text,
  date_precision text not null default 'year',
  capture_year integer not null,
  lat double precision,
  lon double precision,
  spatial_accuracy_m double precision,
  camera_heading_deg double precision,
  original_format text,
  alteration_flag text not null default 'unedited_scan',
  verification_status text not null default 'candidate',
  license text not null,
  rights_attestation boolean not null default false,
  provenance text,
  source_url text,
  image_url text,
  embed_url text,
  subject_tags jsonb not null default '[]'::jsonb,
  contributor_name text not null,
  contributor_handle text,
  collection_name text,
  moderation_status text not null default 'pending',
  created_at timestamptz not null default now()
);

create table if not exists verifications (
  id text primary key,
  media_item_id text not null references media_items(id),
  action text not null,
  note text,
  suggested_lat double precision,
  suggested_lon double precision,
  suggested_heading_deg double precision,
  created_at timestamptz not null default now()
);

create table if not exists moderation_queue (
  id text primary key,
  media_item_id text references media_items(id),
  kind text not null,
  status text not null default 'pending',
  reason text,
  reporter_note text,
  created_at timestamptz not null default now(),
  resolved_at timestamptz
);

create table if not exists media_uploads (
  id text primary key,
  content_type text not null,
  bytes bytea not null,
  created_at timestamptz not null default now()
);

create table if not exists app_secrets (
  name text primary key,
  value text not null
);

create index if not exists media_items_moderation_idx on media_items (moderation_status);
create index if not exists media_items_year_idx on media_items (capture_year);
create index if not exists media_items_contributor_idx on media_items (contributor_name);
create index if not exists verifications_item_idx on verifications (media_item_id);
create index if not exists moderation_queue_status_idx on moderation_queue (status);
