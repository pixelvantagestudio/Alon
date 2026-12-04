-- Alon pass 3: public site content. Run AFTER 001 and 002. Incremental; no existing data is touched.
create table roadmap_items (id uuid primary key default gen_random_uuid(), title text not null check (char_length(title) between 1 and 120),
  description text check (description is null or char_length(description)<=500), status text not null default 'planned' check (status in ('available','in_progress','planned')),
  sort_order int not null default 0, is_visible boolean not null default true, created_at timestamptz default now());
create table announcements (id uuid primary key default gen_random_uuid(), title text not null check (char_length(title) between 1 and 140),
  body text check (body is null or char_length(body)<=500), link_url text check (link_url is null or link_url ~ '^(/|https://)'),
  is_active boolean not null default true, created_at timestamptz default now());
create table partners (id uuid primary key default gen_random_uuid(), name text not null check (char_length(name) between 1 and 120),
  url text check (url is null or url ~ '^https://'), description text check (description is null or char_length(description)<=300),
  logo_url text check (logo_url is null or logo_url ~ '^https://'), is_confirmed boolean not null default false, is_visible boolean not null default true,
  sort_order int not null default 0, created_at timestamptz default now());
alter table roadmap_items enable row level security; alter table announcements enable row level security; alter table partners enable row level security;
create policy "public read" on roadmap_items for select using (is_visible);
create policy "admin all" on roadmap_items for all using (is_admin()) with check (is_admin());
create policy "public read" on announcements for select using (is_active);
create policy "admin all" on announcements for all using (is_admin()) with check (is_admin());
create policy "public read" on partners for select using (is_confirmed and is_visible);  -- unconfirmed partners are never public
create policy "admin all" on partners for all using (is_admin()) with check (is_admin());

-- Seed only what is factually true today / stated plans (admin can edit or delete)
insert into roadmap_items (title, description, status, sort_order)
select * from (values
 ('Founding Artist applications', 'Independent Filipino artists can apply to be among the first 100.', 'available', 0),
 ('Listener waitlist', 'Listeners can join the waitlist for launch updates.', 'available', 1),
 ('Voluntary development contributions', 'One-time contributions toward building Alon, via PayPal.', 'available', 2),
 ('Artist profiles and music publishing', 'Planned: artists publish music and profiles on Alon.', 'planned', 3),
 ('Music streaming', 'Planned: free listening on Alon. Not available yet.', 'planned', 4),
 ('Optional Supporter membership', 'Planned: an optional membership for listeners who want to back Alon.', 'planned', 5)
) v(a,b,c,d) where not exists (select 1 from roadmap_items);

-- Public image bucket (admin-only writes)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('site-images','site-images', true, 3145728, array['image/jpeg','image/png','image/webp']) on conflict (id) do nothing;
create policy "site images admin insert" on storage.objects for insert to authenticated with check (bucket_id='site-images' and is_admin());
create policy "site images admin update" on storage.objects for update to authenticated using (bucket_id='site-images' and is_admin());
create policy "site images admin delete" on storage.objects for delete to authenticated using (bucket_id='site-images' and is_admin());

-- Extra settings validation (adds to 002's trigger)
create function validate_setting_site() returns trigger language plpgsql as $$
declare t text := new.value #>> '{}';
begin
  if new.key like 'show\_%' and jsonb_typeof(new.value)<>'boolean' then raise exception '% must be true/false', new.key; end if;
  if new.key ~ '^hero_cta[12]_url$' and t !~ '^(/|https://)' then raise exception 'Button links must start with / or https://'; end if;
  if new.key ~ '^img_[a-z_]+$' and new.key !~ '_(alt|credit)$' and t !~ '^https://' then raise exception 'Image URL must start with https://'; end if;
  return new; end $$;
create trigger settings_validate_site before insert or update on site_settings for each row execute function validate_setting_site();
