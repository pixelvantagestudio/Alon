-- 005 (Pass 6+7): FAQ, inquiries, services, changelog, roadmap extension, draft/published, activity log fields.
-- Non-destructive: existing rows are kept (existing content becomes 'published'). Run after 004.

-- Activity log: who + which record. Admin email is set server-side so it can't be spoofed.
alter table activity_log add column if not exists admin_email text, add column if not exists record text;
create or replace function activity_log_fill() returns trigger language plpgsql as $$ begin new.admin_email := auth.jwt()->>'email'; return new; end $$;
drop trigger if exists activity_log_fill on activity_log;
create trigger activity_log_fill before insert on activity_log for each row execute function activity_log_fill();

-- Draft/published on existing content modules (public RLS now requires published)
alter table roadmap_items  add column if not exists pub_status text not null default 'published' check (pub_status in ('draft','published'));
alter table announcements  add column if not exists pub_status text not null default 'published' check (pub_status in ('draft','published'));
alter table partners       add column if not exists pub_status text not null default 'published' check (pub_status in ('draft','published'));
drop policy if exists "public read" on roadmap_items;  create policy "public read" on roadmap_items for select using (is_visible and pub_status='published');
drop policy if exists "public read" on announcements;  create policy "public read" on announcements for select using (is_active and pub_status='published');
drop policy if exists "public read" on partners;       create policy "public read" on partners for select using (is_confirmed and is_visible and pub_status='published');

-- Roadmap: phase / pass / estimated date, extra statuses (old 'available' kept)
alter table roadmap_items add column if not exists phase text check (phase is null or char_length(phase)<=60),
  add column if not exists pass_label text check (pass_label is null or char_length(pass_label)<=60),
  add column if not exists target_date text check (target_date is null or char_length(target_date)<=60);
alter table roadmap_items drop constraint if exists roadmap_items_status_check;
alter table roadmap_items add constraint roadmap_items_status_check check (status in ('available','planned','in_progress','testing','completed','delayed'));
alter table roadmap_items drop constraint if exists roadmap_items_description_check;
alter table roadmap_items add constraint roadmap_items_description_check check (description is null or char_length(description)<=1500);

-- FAQ
create table if not exists faq_items (id uuid primary key default gen_random_uuid(),
  category text not null default 'general' check (category in ('listeners','artists','fundraising','general')),
  question text not null check (char_length(question) between 1 and 300), answer text not null check (char_length(answer) between 1 and 5000),
  sort_order int not null default 0, status text not null default 'draft' check (status in ('draft','published')), created_at timestamptz default now());
alter table faq_items enable row level security;
create policy "public read" on faq_items for select using (status='published');
create policy "admin all" on faq_items for all using (is_admin()) with check (is_admin());

-- Creative services (PixelVantage Studio)
create table if not exists services (id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 1 and 120), description text check (description is null or char_length(description)<=1500),
  image_url text check (image_url is null or image_url ~ '^https://'), price_text text check (price_text is null or char_length(price_text)<=80),
  inquiry_url text check (inquiry_url is null or inquiry_url ~ '^(/|https://)'), sort_order int not null default 0,
  status text not null default 'draft' check (status in ('draft','published')), created_at timestamptz default now());
alter table services enable row level security;
create policy "public read" on services for select using (status='published');
create policy "admin all" on services for all using (is_admin()) with check (is_admin());

-- Changelog
create table if not exists changelog_entries (id uuid primary key default gen_random_uuid(),
  version text not null check (char_length(version) between 1 and 30), title text not null check (char_length(title) between 1 and 140),
  category text not null default 'improvement' check (category in ('new_feature','improvement','bug_fix','security')),
  description text check (description is null or char_length(description)<=5000), released_on date not null default current_date,
  status text not null default 'draft' check (status in ('draft','published','archived')), created_at timestamptz default now());
alter table changelog_entries enable row level security;
create policy "public read" on changelog_entries for select using (status='published');
create policy "admin all" on changelog_entries for all using (is_admin()) with check (is_admin());

-- Contact inquiries: public can only INSERT (no public read); admins manage
create table if not exists inquiries (id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 120),
  email text not null check (char_length(email)<=254 and email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  subject text not null check (char_length(subject) between 1 and 150),
  category text not null default 'general' check (category in ('general','listeners','artists','fundraising','creative_services','other')),
  message text not null check (char_length(message) between 10 and 4000),
  status text not null default 'unread' check (status in ('unread','read','resolved','archived')), created_at timestamptz default now());
alter table inquiries enable row level security;
create policy "public send" on inquiries for insert to anon, authenticated with check (status='unread');
create policy "admin all" on inquiries for all using (is_admin()) with check (is_admin());
create or replace function inquiries_throttle() returns trigger language plpgsql security definer set search_path=public as $$
begin
  if (select count(*) from inquiries where lower(email)=lower(new.email) and created_at > now()-interval '1 hour') >= 3
     or (select count(*) from inquiries where created_at > now()-interval '1 minute') >= 20
  then raise exception 'Too many inquiries. Please try again later.' using errcode='P0001'; end if;
  new.email := lower(new.email); return new; end $$;
drop trigger if exists inquiries_throttle on inquiries;
create trigger inquiries_throttle before insert on inquiries for each row execute function inquiries_throttle();
