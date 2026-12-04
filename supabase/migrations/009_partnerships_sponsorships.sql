-- 009 (Phase 3 Pass 3): partnerships + sponsorships. Non-destructive: existing `partners` rows/columns are kept. Run after 008.

-- Public confirmed-partner directory = existing `partners` table (+ category). Public RLS unchanged: confirmed AND visible AND published only.
alter table partners add column if not exists category text not null default 'other' check (category in ('record_label','artist_organization','distributor','technology','media','community','other'));
alter table partners drop constraint if exists partners_description_check;
alter table partners add constraint partners_description_check check (description is null or char_length(description) <= 600);

-- Partnership prospects / inquiries (admin only)
create table if not exists partnership_prospects (id uuid primary key default gen_random_uuid(),
  org_name text not null check (char_length(org_name) between 1 and 150), contact_name text check (contact_name is null or char_length(contact_name) <= 120),
  email text not null check (char_length(email) <= 254 and email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'), phone text check (phone is null or char_length(phone) <= 40),
  website text check (website is null or website ~ '^https://'),
  category text not null default 'other' check (category in ('record_label','artist_organization','distributor','technology','media','community','other')),
  message text check (message is null or char_length(message) <= 4000), source text not null default 'manual' check (source in ('public','manual')),
  status text not null default 'new_inquiry' check (status in ('new_inquiry','contacted','in_negotiation','agreement_pending','active','completed','declined','archived')),
  agreement_status text not null default 'none' check (agreement_status in ('none','draft','sent','signed','expired')),
  agreement_ref text check (agreement_ref is null or char_length(agreement_ref) <= 500),
  meeting_date date, follow_up_date date, start_date date, end_date date, partner_id uuid references partners(id) on delete set null,
  archived boolean not null default false, private_notes text check (private_notes is null or char_length(private_notes) <= 8000),
  created_at timestamptz default now(), updated_at timestamptz default now(), check (end_date is null or start_date is null or end_date >= start_date));
alter table partnership_prospects enable row level security;
drop policy if exists "admin all" on partnership_prospects; create policy "admin all" on partnership_prospects for all using (is_admin()) with check (is_admin());
revoke all on partnership_prospects from anon;
drop trigger if exists pp_audit on partnership_prospects; create trigger pp_audit after insert or update or delete on partnership_prospects for each row execute function biz_audit();
drop trigger if exists pp_touch on partnership_prospects; create trigger pp_touch before update on partnership_prospects for each row execute function touch_updated_at();

-- Sponsorship packages (public: published only). Price optional => custom / quotation-based packages.
create table if not exists sponsorship_packages (id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 150), description text check (description is null or char_length(description) <= 3000),
  benefits text check (benefits is null or char_length(benefits) <= 5000),
  price numeric(14,2) check (price is null or (price >= 0 and price <= 1000000000)), currency text not null default 'PHP' check (currency in ('PHP','USD','EUR','GBP','AUD','CAD','JPY','SGD','HKD')),
  billing text not null default 'quotation' check (billing in ('quotation','one_time','monthly','quarterly','yearly','per_campaign')),
  duration text check (duration is null or char_length(duration) <= 100),
  availability text not null default 'available' check (availability in ('available','limited','sold_out','unavailable')),
  sort_order int not null default 0, pub_status text not null default 'draft' check (pub_status in ('draft','published')), created_at timestamptz default now());
alter table sponsorship_packages enable row level security;
drop policy if exists "public read" on sponsorship_packages; create policy "public read" on sponsorship_packages for select using (pub_status='published');
drop policy if exists "admin all" on sponsorship_packages; create policy "admin all" on sponsorship_packages for all using (is_admin()) with check (is_admin());
drop trigger if exists sp_audit on sponsorship_packages; create trigger sp_audit after insert or update or delete on sponsorship_packages for each row execute function biz_audit();

-- Sponsors. Four DIFFERENT amounts: proposed / contracted / invoiced (on this record) and actual received (sponsorship_payments). Only received payments are real money.
create table if not exists sponsors (id uuid primary key default gen_random_uuid(),
  org_name text not null check (char_length(org_name) between 1 and 150), contact_name text check (contact_name is null or char_length(contact_name) <= 120),
  email text not null check (char_length(email) <= 254 and email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'), phone text check (phone is null or char_length(phone) <= 40),
  website text check (website is null or website ~ '^https://'), package_id uuid references sponsorship_packages(id) on delete set null, interest text check (interest is null or char_length(interest) <= 200),
  message text check (message is null or char_length(message) <= 4000), source text not null default 'manual' check (source in ('public','manual')),
  status text not null default 'new_inquiry' check (status in ('new_inquiry','contacted','proposal_sent','negotiating','agreed','active','completed','declined','archived')),
  currency text not null default 'PHP' check (currency in ('PHP','USD','EUR','GBP','AUD','CAD','JPY','SGD','HKD')),
  proposed_amount numeric(14,2) check (proposed_amount is null or (proposed_amount >= 0 and proposed_amount <= 1000000000)),
  contracted_amount numeric(14,2) check (contracted_amount is null or (contracted_amount >= 0 and contracted_amount <= 1000000000)),
  invoiced_amount numeric(14,2) check (invoiced_amount is null or (invoiced_amount >= 0 and invoiced_amount <= 1000000000)),
  payment_status text not null default 'none' check (payment_status in ('none','invoiced','partially_paid','paid','overdue','cancelled')),
  start_date date, end_date date, renewal_date date, follow_up_date date,
  deliverables text check (deliverables is null or char_length(deliverables) <= 4000), deliverables_status text not null default 'not_started' check (deliverables_status in ('not_started','in_progress','delivered')),
  agreement_ref text check (agreement_ref is null or char_length(agreement_ref) <= 500), archived boolean not null default false,
  private_notes text check (private_notes is null or char_length(private_notes) <= 8000), created_at timestamptz default now(), updated_at timestamptz default now(),
  check (end_date is null or start_date is null or end_date >= start_date));
alter table sponsors enable row level security;
drop policy if exists "admin all" on sponsors; create policy "admin all" on sponsors for all using (is_admin()) with check (is_admin());
revoke all on sponsors from anon;
drop trigger if exists sponsors_audit on sponsors; create trigger sponsors_audit after insert or update or delete on sponsors for each row execute function biz_audit();
drop trigger if exists sponsors_touch on sponsors; create trigger sponsors_touch before update on sponsors for each row execute function touch_updated_at();

-- Actual sponsorship payments (the only sponsorship amounts that can become revenue; posted to the finance ledger at most once, see 010)
create table if not exists sponsorship_payments (id uuid primary key default gen_random_uuid(), sponsor_id uuid not null references sponsors(id) on delete cascade,
  amount numeric(14,2) not null check (amount > 0 and amount <= 1000000000), currency text not null check (currency in ('PHP','USD','EUR','GBP','AUD','CAD','JPY','SGD','HKD')),
  status text not null default 'pending' check (status in ('pending','received','cancelled')), received_on date check (received_on is null or received_on <= current_date + 1),
  reference text check (reference is null or char_length(reference) <= 120), notes text check (notes is null or char_length(notes) <= 1000), created_at timestamptz default now(),
  check (status <> 'received' or received_on is not null));
alter table sponsorship_payments enable row level security;
drop policy if exists "admin all" on sponsorship_payments; create policy "admin all" on sponsorship_payments for all using (is_admin()) with check (is_admin());
revoke all on sponsorship_payments from anon;
drop trigger if exists spay_audit on sponsorship_payments; create trigger spay_audit after insert or update or delete on sponsorship_payments for each row execute function biz_audit();

-- Public inquiries (validated + rate limited)
create or replace function submit_partnership_inquiry(p jsonb) returns void language plpgsql security definer set search_path=public as $$
declare e text := lower(btrim(coalesce(p->>'email','')));
begin
  if coalesce(p->>'consent','false')<>'true' then raise exception 'Consent is required.' using errcode='P0001'; end if;
  perform biz_throttle('partnership_prospects', e);
  insert into partnership_prospects(org_name, contact_name, email, phone, website, category, message, source)
  values (btrim(p->>'org_name'), nullif(btrim(coalesce(p->>'contact_name','')),''), e, nullif(btrim(coalesce(p->>'phone','')),''), nullif(btrim(coalesce(p->>'website','')),''),
    coalesce(nullif(p->>'category',''),'other'), nullif(btrim(coalesce(p->>'message','')),''), 'public');
end $$;
revoke all on function submit_partnership_inquiry(jsonb) from public; grant execute on function submit_partnership_inquiry(jsonb) to anon, authenticated;

create or replace function submit_sponsorship_inquiry(p jsonb) returns void language plpgsql security definer set search_path=public as $$
declare e text := lower(btrim(coalesce(p->>'email','')));
begin
  if coalesce(p->>'consent','false')<>'true' then raise exception 'Consent is required.' using errcode='P0001'; end if;
  perform biz_throttle('sponsors', e);
  insert into sponsors(org_name, contact_name, email, phone, website, package_id, interest, message, source)
  values (btrim(p->>'org_name'), nullif(btrim(coalesce(p->>'contact_name','')),''), e, nullif(btrim(coalesce(p->>'phone','')),''), nullif(btrim(coalesce(p->>'website','')),''),
    (select id from sponsorship_packages where id = nullif(p->>'package_id','')::uuid and pub_status='published'), nullif(left(btrim(coalesce(p->>'interest','')),200),''), nullif(btrim(coalesce(p->>'message','')),''), 'public');
end $$;
revoke all on function submit_sponsorship_inquiry(jsonb) from public; grant execute on function submit_sponsorship_inquiry(jsonb) to anon, authenticated;
