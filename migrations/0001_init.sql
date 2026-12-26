create table binders (
  id text primary key,
  name text not null,
  layout integer not null default 9 check (layout in (4, 9)),
  created_at integer not null
);

create table items (
  id text primary key,
  section text not null check (section in ('wishlist', 'collection')),
  category text not null check (category in ('photocard', 'album', 'merch')),
  name text not null,
  member text,
  era text,
  pc_type text,
  status text not null default 'wishlist' check (status in ('wishlist', 'on_the_way', 'collected')),
  notes text,
  image_key text,
  binder_id text references binders(id) on delete set null,
  slot integer,
  created_at integer not null,
  updated_at integer not null
);

create unique index items_binder_slot on items (binder_id, slot) where binder_id is not null;
create index items_section on items (section, created_at desc);

create table sessions (
  token_hash text primary key,
  expires_at integer not null
);

create table passkeys (
  id text primary key,
  public_key blob not null,
  counter integer not null default 0,
  transports text,
  label text,
  created_at integer not null
);

create table challenges (
  id text primary key,
  challenge text not null,
  expires_at integer not null
);

create table login_attempts (
  ip text not null,
  at integer not null
);

create index login_attempts_at on login_attempts (at);
