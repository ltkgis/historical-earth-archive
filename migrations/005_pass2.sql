alter table media_items add column if not exists excerpt text;
alter table media_items add column if not exists related_places_json jsonb;

create table if not exists bookmarks (
  id text primary key,
  owner_id text not null,
  kind text not null,
  item_id text,
  label text,
  view_json jsonb,
  created_at timestamptz not null default now()
);

create index if not exists bookmarks_owner_idx on bookmarks (owner_id, kind);
