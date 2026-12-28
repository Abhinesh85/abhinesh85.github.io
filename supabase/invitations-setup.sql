-- Invitations: pricing table, orders, guest lists and replies.
-- Run once in Supabase (SQL Editor). Safe to run again: it never overwrites prices or orders.
-- Customers and guests never touch these tables directly. They go through the `invitations` function.
-- The owner (store sign-in plus authenticator code) can read and edit everything.

create table if not exists public.invite_packages (
  id           text primary key check (id ~ '^[a-z0-9-]{1,30}$'),
  name         text not null check (char_length(name) between 1 and 40),
  price_cents  int check (price_cents between 100 and 500000),   -- empty = not for sale yet
  includes     text not null default '' check (char_length(includes) <= 600),   -- one line each
  photos       boolean not null default false,   -- the couple's own photos
  replies      boolean not null default false,   -- guest replies, guest list and "guests take part"
  film         boolean not null default false,   -- the filmed designs
  visible      boolean not null default true,
  sort         int not null default 0,
  updated_at   timestamptz not null default now()
);

create table if not exists public.invite_config (
  id            int primary key default 1 check (id = 1),
  open          boolean not null default false,   -- the "orders are open" switch
  reply_alerts  boolean not null default true,    -- a Telegram message for every guest reply
  updated_at    timestamptz not null default now()
);
insert into public.invite_config (id) values (1) on conflict do nothing;

create table if not exists public.invitations (
  id             uuid primary key default gen_random_uuid(),
  code           text not null unique check (code ~ '^INV-[A-Z0-9]{6}$'),
  slug           text not null unique check (slug ~ '^[a-z0-9-]{3,60}$'),
  token_hash     text not null unique,          -- the couple's private link, stored only as a fingerprint
  preview_key    text not null,
  status         text not null default 'new' check (status in ('new','paid','ready','live','off','cancelled')),
  kind           text not null check (char_length(kind) <= 30),
  design         jsonb not null check (pg_column_size(design) < 60000),
  photos         jsonb not null default '{}'::jsonb check (pg_column_size(photos) < 8000),
  title          text not null check (char_length(title) between 1 and 120),
  event_date     date not null,
  package_id     text not null,
  package_name   text not null,
  price_cents    int not null check (price_cents >= 0),
  allow_photos   boolean not null default false,
  allow_replies  boolean not null default false,
  customer_name  text not null check (char_length(customer_name) between 1 and 100),
  customer_email text not null check (customer_email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' and char_length(customer_email) <= 200),
  customer_phone text not null default '' check (char_length(customer_phone) <= 40),
  notes          text not null default '' check (char_length(notes) <= 4000),
  owner_notes    text not null default '' check (char_length(owner_notes) <= 4000),
  open_link      jsonb not null default '{"on":true,"seats":4,"events":[]}'::jsonb,
  stripe_session text,
  paid_at        timestamptz,
  paid_by        text,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);
create index if not exists invitations_created_idx on public.invitations (created_at desc);

create table if not exists public.invite_guests (
  id            uuid primary key default gen_random_uuid(),
  invitation_id uuid not null references public.invitations(id) on delete cascade,
  code          text not null check (code ~ '^[a-z0-9]{8}$'),
  name          text not null check (char_length(name) between 1 and 80),
  seats         int not null default 2 check (seats between 1 and 30),
  events        jsonb not null default '[]'::jsonb,   -- empty = every event
  table_no      text not null default '' check (char_length(table_no) <= 20),
  created_at    timestamptz not null default now(),
  unique (invitation_id, code)
);

create table if not exists public.invite_replies (
  id            uuid primary key default gen_random_uuid(),
  invitation_id uuid not null references public.invitations(id) on delete cascade,
  who           text not null check (char_length(who) between 8 and 60),   -- g:<guest code>, or k:<this browser's key> for the open link
  name          text not null check (char_length(name) between 1 and 80),
  answers       jsonb not null check (pg_column_size(answers) < 2000),   -- event -> number coming, 0 = no
  food          text not null default '' check (char_length(food) <= 300),
  wish          text not null default '' check (char_length(wish) <= 1000),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  unique (invitation_id, who)
);

create table if not exists public.invite_parts (   -- "take a part": candles, songs, dishes. One person per place.
  invitation_id uuid not null references public.invitations(id) on delete cascade,
  part          text not null check (part ~ '^[a-z-]{1,20}$'),
  slot          int not null check (slot between 0 and 40),
  who           text not null check (char_length(who) between 8 and 60),
  name          text not null check (char_length(name) between 1 and 40),
  wish          text not null default '' check (char_length(wish) <= 160),
  created_at    timestamptz not null default now(),
  primary key (invitation_id, part, slot),
  unique (invitation_id, part, who)
);

create table if not exists public.invite_votes (
  invitation_id uuid not null references public.invitations(id) on delete cascade,
  who           text not null check (char_length(who) between 8 and 60),
  vote          text not null check (vote in ('blue','pink')),
  primary key (invitation_id, who)
);

do $$
declare t text;
begin
  foreach t in array array['invite_packages','invite_config','invitations','invite_guests','invite_replies','invite_parts','invite_votes'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('grant all on public.%I to service_role', t);
    execute format('drop policy if exists "owner manages" on public.%I', t);
    execute format('create policy "owner manages" on public.%I for all to authenticated using ((select public.is_shop_owner())) with check ((select public.is_shop_owner()))', t);
  end loop;
end $$;

-- Starting rows for the pricing table. Prices are empty on purpose: the owner fills them in.
insert into public.invite_packages (id, name, includes, photos, replies, film, sort) values
  ('basic',   'Basic',   E'One ready-made design\nYour names, dates, events and places\nYour colors and lettering\nOne link to share', false, false, false, 10),
  ('middle',  'Middle',  E'Everything in Basic\nYour photos\nGuest replies, a guest list and a private link for each household', true, true, false, 20),
  ('premium', 'Premium', E'Everything in Middle\nThe film invitation', true, true, true, 30)
on conflict (id) do nothing;

-- Couples' photos and link pictures. Anyone with a picture's address can open it, and the addresses cannot be guessed or listed.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('invite-photos', 'invite-photos', true, 4194304, array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set public = true, file_size_limit = 4194304, allowed_mime_types = array['image/jpeg','image/png','image/webp'];
