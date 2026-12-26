alter table media_items add column if not exists world text not null default 'earth';
alter table media_items add column if not exists portal_world text;

create index if not exists media_items_world_idx on media_items (world);
