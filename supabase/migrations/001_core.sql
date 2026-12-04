-- Alon Phase 1 core schema. Run in Supabase SQL editor.
create table admin_profiles (user_id uuid primary key references auth.users on delete cascade, display_name text, created_at timestamptz default now());
create function is_admin() returns boolean language sql security definer stable set search_path=public as
$$ select exists(select 1 from admin_profiles where user_id = auth.uid()) $$;
alter table admin_profiles enable row level security;
create policy "admin read" on admin_profiles for select using (is_admin());

create table artist_applications (
  id uuid primary key default gen_random_uuid(),
  artist_name text not null check (char_length(artist_name) between 1 and 120),
  artist_type text not null check (artist_type in ('solo','band','group')),
  email text not null check (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  genre text not null, bio text not null check (char_length(bio) <= 1000),
  music_links text[] default '{}', instagram_url text, tiktok_url text, facebook_url text, other_links text[] default '{}',
  photo_path text, privacy_consent boolean not null check (privacy_consent), marketing_consent boolean default false,
  referral_source text, utm jsonb,
  status text not null default 'pending' check (status in ('pending','approved','rejected','waitlisted')),
  is_founding boolean not null default false, public_listing boolean not null default false,
  admin_notes text, archived boolean not null default false, created_at timestamptz default now());
create unique index on artist_applications (lower(email));
create index on artist_applications (status);
alter table artist_applications enable row level security;
create policy "public apply" on artist_applications for insert to anon, authenticated
  with check (status='pending' and is_founding=false and public_listing=false and admin_notes is null and archived=false);
create policy "admin all" on artist_applications for all using (is_admin()) with check (is_admin());
create function enforce_founding_cap() returns trigger language plpgsql as $$
begin
  if new.is_founding and new.status='approved' and
     (select count(*) from artist_applications where is_founding and status='approved' and id<>new.id) >= 100
  then raise exception 'Founding 100 is full'; end if;
  return new; end $$;
create trigger founding_cap before insert or update on artist_applications for each row execute function enforce_founding_cap();
create function founding_count() returns int language sql security definer stable set search_path=public as
$$ select count(*)::int from artist_applications where is_founding and status='approved' $$;
grant execute on function founding_count() to anon, authenticated;

create table listener_waitlist (id uuid primary key default gen_random_uuid(), name text, email text not null check (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  consent boolean not null check (consent), referral_source text, created_at timestamptz default now());
create unique index on listener_waitlist (lower(email));
alter table listener_waitlist enable row level security;
create policy "public join" on listener_waitlist for insert to anon, authenticated with check (true);
create policy "admin all" on listener_waitlist for all using (is_admin()) with check (is_admin());

create table social_links (id uuid primary key default gen_random_uuid(), scope text not null default 'alon' check (scope in ('alon','pixelvantage')),
  platform text not null, label text not null, url text not null check (url ~ '^https://'), is_enabled boolean default true,
  placements text[] default '{}', sort_order int default 0, created_at timestamptz default now());
alter table social_links enable row level security;
create policy "public enabled" on social_links for select using (is_enabled and url ~ '^https://');
create policy "admin all" on social_links for all using (is_admin()) with check (is_admin());

create table site_settings (key text primary key, value jsonb not null, is_public boolean not null default true, updated_at timestamptz default now());
alter table site_settings enable row level security;
create policy "public read" on site_settings for select using (is_public);
create policy "admin all" on site_settings for all using (is_admin()) with check (is_admin());

create table contributions (id uuid primary key default gen_random_uuid(), amount numeric(12,2) not null check (amount>0), fee numeric(12,2) not null default 0 check (fee>=0),
  currency text not null default 'PHP', contributor_name text, contributor_email text, public_display_consent boolean default false,
  paypal_reference text, verified boolean not null default false, notes text, received_at date default current_date, created_at timestamptz default now());
alter table contributions enable row level security;
create policy "admin only" on contributions for all using (is_admin()) with check (is_admin());
create function support_progress() returns jsonb language sql security definer stable set search_path=public as
$$ select jsonb_build_object('verified', coalesce(sum(amount),0)) from contributions where verified $$;
grant execute on function support_progress() to anon, authenticated;

create table activity_log (id bigserial primary key, admin_id uuid default auth.uid(), action text not null, detail jsonb, created_at timestamptz default now());
alter table activity_log enable row level security;
create policy "admin only" on activity_log for all using (is_admin()) with check (is_admin());
-- First admin (after creating a user in Supabase Auth dashboard):
-- insert into admin_profiles(user_id) select id from auth.users where email='YOU@EXAMPLE.COM';
