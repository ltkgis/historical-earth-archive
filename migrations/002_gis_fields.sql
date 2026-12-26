alter table media_items add column if not exists category text;
alter table media_items add column if not exists elevation_m double precision;
alter table media_items add column if not exists fov_deg double precision;
alter table media_items add column if not exists confidence double precision;
alter table media_items add column if not exists evidence_notes text;

create index if not exists media_items_category_idx on media_items (category);
