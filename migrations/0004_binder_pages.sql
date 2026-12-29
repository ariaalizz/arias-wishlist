-- binders keep their own page count, so a page can stay half full
alter table binders add column pages integer not null default 1;
update binders set pages = max(1, coalesce((select max(slot) / binders.layout + 1 from items where items.binder_id = binders.id), 1));
