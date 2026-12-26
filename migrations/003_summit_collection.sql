alter table media_items alter column capture_year drop not null;
alter table media_items add column if not exists description text;
alter table media_items add column if not exists street_view_url text;
alter table media_items add column if not exists date_label text;
