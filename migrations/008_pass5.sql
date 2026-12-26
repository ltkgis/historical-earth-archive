alter table media_items add column if not exists matterport_url text;
alter table media_items add column if not exists portal_lat double precision;
alter table media_items add column if not exists portal_lon double precision;
