-- 010 (Phase 3 Pass 4): internal finance ledger, team members, newsletter. Non-destructive. Run after 009.

-- Operating ledger (admin only). Fundraising contributions/campaign expenses stay in their own tables and are NEVER copied here.
-- Investment capital (indicative or real) is not operating revenue and has no ledger category.
create table if not exists finance_transactions (id uuid primary key default gen_random_uuid(),
  tx_type text not null check (tx_type in ('revenue','expense')),
  category text not null, description text not null check (char_length(description) between 1 and 300),
  amount numeric(14,2) not null check (amount > 0 and amount <= 1000000000), currency text not null check (currency in ('PHP','USD','EUR','GBP','AUD','CAD','JPY','SGD','HKD')),
  tx_date date not null check (tx_date <= current_date + 1), payment_status text not null default 'pending' check (payment_status in ('pending','completed','cancelled')),
  reference text check (reference is null or char_length(reference) <= 120), receipt_ref text check (receipt_ref is null or char_length(receipt_ref) <= 500),
  notes text check (notes is null or char_length(notes) <= 2000),
  sponsorship_payment_id uuid unique references sponsorship_payments(id) on delete restrict, created_at timestamptz default now(),
  check ((tx_type='revenue' and category in ('supporter_subscriptions','advertising','sponsorships','creative_services','other_revenue'))
      or (tx_type='expense' and category in ('hosting_infrastructure','storage_bandwidth','domain_registration','software_subscriptions','payment_processing_fees','marketing','legal_administrative','artist_payouts','other_expenses'))),
  check (sponsorship_payment_id is null or (tx_type='revenue' and category='sponsorships')));
alter table finance_transactions enable row level security;
drop policy if exists "admin all" on finance_transactions; create policy "admin all" on finance_transactions for all using (is_admin()) with check (is_admin());
revoke all on finance_transactions from anon;
-- Double-count guard: a ledger row linked to a sponsorship payment must match it (RECEIVED, same amount/currency); the unique column allows one ledger row per payment.
create or replace function finance_guard() returns trigger language plpgsql as $$
declare sp sponsorship_payments;
begin
  if new.sponsorship_payment_id is not null then
    select * into sp from sponsorship_payments where id = new.sponsorship_payment_id;
    if sp.id is null or sp.status <> 'received' or sp.amount <> new.amount or sp.currency <> new.currency then
      raise exception 'Linked sponsorship payment must be RECEIVED with the same amount and currency.' using errcode='P0001'; end if; end if;
  return new; end $$;
drop trigger if exists finance_guard on finance_transactions; create trigger finance_guard before insert or update on finance_transactions for each row execute function finance_guard();
drop trigger if exists finance_audit on finance_transactions; create trigger finance_audit after insert or update or delete on finance_transactions for each row execute function biz_audit();

-- Team members (public: published only; no email/phone fields exist, so private details cannot be published)
create table if not exists team_members (id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 120), position text check (position is null or char_length(position) <= 120),
  bio text check (bio is null or char_length(bio) <= 3000), photo_url text check (photo_url is null or photo_url ~ '^https://'),
  links text check (links is null or char_length(links) <= 1000),  -- one per line: Label|https://…
  is_founder boolean not null default false, sort_order int not null default 0, pub_status text not null default 'draft' check (pub_status in ('draft','published')), created_at timestamptz default now());
alter table team_members enable row level security;
drop policy if exists "public read" on team_members; create policy "public read" on team_members for select using (pub_status='published');
drop policy if exists "admin all" on team_members; create policy "admin all" on team_members for all using (is_admin()) with check (is_admin());
drop trigger if exists team_audit on team_members; create trigger team_audit after insert or update or delete on team_members for each row execute function biz_audit();

-- Newsletter (registration only; no bulk email is sent by this system)
create table if not exists newsletter_subscribers (id uuid primary key default gen_random_uuid(),
  email text not null check (char_length(email) <= 254 and email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'), consent boolean not null check (consent), consent_at timestamptz not null default now(),
  status text not null default 'subscribed' check (status in ('subscribed','unsubscribed')), unsubscribed_at timestamptz, source text, created_at timestamptz default now());
create unique index if not exists newsletter_email_uq on newsletter_subscribers (lower(email));
alter table newsletter_subscribers enable row level security;
drop policy if exists "admin all" on newsletter_subscribers; create policy "admin all" on newsletter_subscribers for all using (is_admin()) with check (is_admin());
revoke all on newsletter_subscribers from anon;
drop trigger if exists news_audit on newsletter_subscribers; create trigger news_audit after update or delete on newsletter_subscribers for each row execute function biz_audit();
-- Always answers the same way (no email enumeration). Re-subscribing requires fresh explicit consent.
create or replace function newsletter_subscribe(p_email text, p_consent boolean, p_source text default null) returns void language plpgsql security definer set search_path=public as $$
declare e text := lower(btrim(coalesce(p_email,'')));
begin
  if not coalesce(p_consent,false) then raise exception 'Consent is required.' using errcode='P0001'; end if;
  if e !~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' or char_length(e) > 254 then raise exception 'Enter a valid email address.' using errcode='P0001'; end if;
  if (select count(*) from newsletter_subscribers where created_at > now()-interval '1 minute') >= 20 then raise exception 'Too many submissions. Please try again later.' using errcode='P0001'; end if;
  insert into newsletter_subscribers(email, consent, source) values (e, true, left(p_source,60))
  on conflict (lower(email)) do update set status='subscribed', consent=true, consent_at=now(), unsubscribed_at=null where newsletter_subscribers.status='unsubscribed';
end $$;
create or replace function newsletter_unsubscribe(p_email text) returns void language plpgsql security definer set search_path=public as $$
begin update newsletter_subscribers set status='unsubscribed', unsubscribed_at=now() where lower(email)=lower(btrim(coalesce(p_email,''))) and status='subscribed'; end $$;
revoke all on function newsletter_subscribe(text, boolean, text), newsletter_unsubscribe(text) from public;
grant execute on function newsletter_subscribe(text, boolean, text), newsletter_unsubscribe(text) to anon, authenticated;

-- Admin dashboard counts in one call (admin only)
create or replace function admin_business_overview() returns jsonb language sql stable security definer set search_path=public as $$
  select case when is_admin() then jsonb_build_object(
    'investor_new', (select count(*) from investors where status='new_inquiry' and not archived),
    'partner_new', (select count(*) from partnership_prospects where status='new_inquiry' and not archived),
    'sponsor_new', (select count(*) from sponsors where status='new_inquiry' and not archived),
    'subscribers', (select count(*) from newsletter_subscribers where status='subscribed')) end $$;
revoke all on function admin_business_overview() from public, anon; grant execute on function admin_business_overview() to authenticated;

-- Changelog + roadmap references for v0.3.4 (inserted as DRAFTS so nothing becomes public until you publish it in Admin)
insert into changelog_entries(version, title, category, description, released_on, status)
select '0.3.4', 'Phase 3: investor relations, partnerships, sponsorships, internal finance, press, team and newsletter', 'new_feature',
  'Adds /investors, /partnerships, /sponsorships, /press and /newsletter with admin management, investor/partner/sponsor CRMs, a manual operating ledger with unaudited management reports, and team management.', current_date, 'draft'
where not exists (select 1 from changelog_entries where version='0.3.4');
insert into roadmap_items(title, description, status, phase, pass_label, sort_order, is_visible, pub_status)
select 'Business development and internal finance tools', 'Investor relations, partnerships, sponsorships, press, newsletter registration and manual financial records.', 'testing', 'Phase 3', 'Pass 4', 900, true, 'draft'
where not exists (select 1 from roadmap_items where title='Business development and internal finance tools');
