alter table media_items add column if not exists culture_kind text;
alter table media_items add column if not exists youtube_id text;
alter table media_items add column if not exists youtube_start integer;
alter table media_items add column if not exists spotify_url text;
alter table media_items add column if not exists gutenberg_url text;
alter table media_items add column if not exists place_cues_json jsonb not null default '[]'::jsonb;
alter table media_items add column if not exists supply_json jsonb;
alter table media_items add column if not exists then_image_url text;
alter table media_items add column if not exists now_image_url text;
alter table media_items add column if not exists then_label text;
alter table media_items add column if not exists now_label text;

create index if not exists media_items_culture_idx on media_items (culture_kind);
