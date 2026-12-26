alter table media_items add column if not exists video_url text;
alter table media_items add column if not exists route_json jsonb;
