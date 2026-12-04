-- 008 (Phase 3 Pass 1-2): site_blocks (editable page sections), investor CRM, shared private notes, audit helper, public RPC helpers.
-- Non-destructive. Run after 007. Public can NEVER read or write private tables directly; submissions go through validated, rate-limited RPCs.

-- Shared audit helper: logs table + operation + record id (no personal details) to activity_log. Skipped for anonymous (public RPC) inserts.
create or replace function biz_audit() returns trigger language plpgsql security definer set search_path=public as $$
declare r record; a text;
begin
  if auth.uid() is null then return coalesce(new, old); end if;
  r := coalesce(new, old); a := tg_table_name || ' ' || lower(tg_op);
  if tg_op='UPDATE' and to_jsonb(new)->>'status' is not null and to_jsonb(new)->>'status' is distinct from to_jsonb(old)->>'status' then a := tg_table_name || ' status: ' || (to_jsonb(old)->>'status') || ' → ' || (to_jsonb(new)->>'status'); end if;
  insert into activity_log(action, record, detail) values (a, r.id::text, jsonb_build_object('id', r.id));
  return coalesce(new, old); end $$;

-- Shared throttle: max 3/hour per email and 20/minute overall on a given table (same limits as contact inquiries).
create or replace function biz_throttle(t text, e text) returns void language plpgsql security definer set search_path=public as $$
declare n1 int; n2 int;
begin
  execute format('select count(*) from %I where lower(email)=lower($1) and created_at > now()-interval ''1 hour''', t) into n1 using e;
  execute format('select count(*) from %I where created_at > now()-interval ''1 minute''', t) into n2;
  if n1 >= 3 or n2 >= 20 then raise exception 'Too many submissions. Please try again later.' using errcode='P0001'; end if; end $$;
revoke all on function biz_throttle(text, text) from public, anon, authenticated;

-- Editable page sections (investors, partnerships, sponsorships, press, company). Public sees PUBLISHED rows only.
create table if not exists site_blocks (id uuid primary key default gen_random_uuid(),
  page text not null check (page in ('investors','partnerships','sponsorships','press','company')),
  section text not null check (char_length(section) between 1 and 60),
  title text check (title is null or char_length(title) <= 200), body text check (body is null or char_length(body) <= 8000),
  image_url text check (image_url is null or image_url ~ '^https://'), link_url text check (link_url is null or link_url ~ '^(/(?!/)|https://)'),
  sort_order int not null default 0, pub_status text not null default 'draft' check (pub_status in ('draft','published')), created_at timestamptz default now());
alter table site_blocks enable row level security;
drop policy if exists "public read" on site_blocks; create policy "public read" on site_blocks for select using (pub_status='published');
drop policy if exists "admin all" on site_blocks; create policy "admin all" on site_blocks for all using (is_admin()) with check (is_admin());
drop trigger if exists site_blocks_audit on site_blocks; create trigger site_blocks_audit after insert or update or delete on site_blocks for each row execute function biz_audit();

-- Investor CRM (admin only). Amounts are INDICATIVE interest only, never received funds or revenue.
create table if not exists investors (id uuid primary key default gen_random_uuid(),
  full_name text not null check (char_length(full_name) between 1 and 120), organization text check (organization is null or char_length(organization) <= 150),
  email text not null check (char_length(email) <= 254 and email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'), phone text check (phone is null or char_length(phone) <= 40),
  country text check (country is null or char_length(country) <= 80),
  investor_type text not null default 'other' check (investor_type in ('angel','venture_capital','institutional','strategic_corporate','family_office','individual','other')),
  indicative_min numeric(16,2) check (indicative_min is null or (indicative_min >= 0 and indicative_min <= 1000000000000)),
  indicative_max numeric(16,2) check (indicative_max is null or (indicative_max >= 0 and indicative_max <= 1000000000000)),
  currency text check (currency is null or currency in ('PHP','USD','EUR','GBP','AUD','CAD','JPY','SGD','HKD')),
  interests text[] not null default '{}' check (cardinality(interests) <= 12 and char_length(array_to_string(interests,',')) <= 400), message text check (message is null or char_length(message) <= 4000),
  pitch_deck_requested boolean not null default false, consent boolean not null default false,
  source text not null default 'manual' check (source in ('public','manual')),
  status text not null default 'new_inquiry' check (status in ('new_inquiry','contacted','meeting_scheduled','under_discussion','due_diligence','proposal_submitted','agreement_pending','closed','declined','archived')),
  archived boolean not null default false, follow_up_date date, doc_refs text check (doc_refs is null or char_length(doc_refs) <= 2000),
  private_notes text check (private_notes is null or char_length(private_notes) <= 8000),
  created_at timestamptz default now(), updated_at timestamptz default now(),
  check (indicative_max is null or indicative_min is null or indicative_max >= indicative_min));
alter table investors enable row level security;
drop policy if exists "admin all" on investors; create policy "admin all" on investors for all using (is_admin()) with check (is_admin());
revoke all on investors from anon;
drop trigger if exists investors_audit on investors; create trigger investors_audit after insert or update or delete on investors for each row execute function biz_audit();

create or replace function touch_updated_at() returns trigger language plpgsql as $$ begin new.updated_at := now(); return new; end $$;
drop trigger if exists investors_touch on investors; create trigger investors_touch before update on investors for each row execute function touch_updated_at();

-- Communication history / meeting notes for investors, partnership prospects and sponsors (admin only).
create table if not exists biz_notes (id uuid primary key default gen_random_uuid(),
  entity text not null check (entity in ('investor','partner','sponsor')), entity_id uuid not null,
  kind text not null default 'note' check (kind in ('note','meeting','email','call','message','other')),
  body text not null check (char_length(body) between 1 and 4000), occurred_on date not null default current_date, created_at timestamptz default now());
create index if not exists biz_notes_entity on biz_notes (entity, entity_id);
alter table biz_notes enable row level security;
drop policy if exists "admin all" on biz_notes; create policy "admin all" on biz_notes for all using (is_admin()) with check (is_admin());
revoke all on biz_notes from anon;

-- Public investor inquiry (validated + rate limited). This is an expression of interest only: no investment is accepted, no payment is taken.
create or replace function submit_investor_inquiry(p jsonb) returns void language plpgsql security definer set search_path=public as $$
declare e text := lower(btrim(coalesce(p->>'email','')));
        mn numeric := nullif(p->>'indicative_min','')::numeric; mx numeric := nullif(p->>'indicative_max','')::numeric;
        ints text[] := coalesce(array(select jsonb_array_elements_text(coalesce(p->'interests','[]'::jsonb))), '{}');
begin
  if coalesce(p->>'consent','false')<>'true' then raise exception 'Consent is required.' using errcode='P0001'; end if;
  perform biz_throttle('investors', e);
  insert into investors(full_name, organization, email, phone, country, investor_type, indicative_min, indicative_max, currency, interests, message, pitch_deck_requested, consent, source)
  values (btrim(p->>'full_name'), nullif(btrim(coalesce(p->>'organization','')),''), e, nullif(btrim(coalesce(p->>'phone','')),''), nullif(btrim(coalesce(p->>'country','')),''),
    coalesce(nullif(p->>'investor_type',''),'other'), mn, mx, nullif(p->>'currency',''), ints, nullif(btrim(coalesce(p->>'message','')),''), coalesce((p->>'pitch_deck_requested')::boolean,false), true, 'public');
end $$;
revoke all on function submit_investor_inquiry(jsonb) from public; grant execute on function submit_investor_inquiry(jsonb) to anon, authenticated;
