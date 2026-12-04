-- 007 (Phase 2 Pass 1-4): financial integrity, reporting, RLS hardening. Non-destructive: no rows deleted, no amounts changed.
-- Run after 006.

-- 1) Contribution status (pending/verified/rejected/refunded). Old `verified` boolean is kept and kept in sync.
alter table contributions add column if not exists status text not null default 'pending' check (status in ('pending','verified','rejected','refunded'));
update contributions set status='verified' where verified and status='pending';
alter table contributions add column if not exists is_duplicate boolean not null default false;  -- historical duplicate flag (record kept, excluded from totals, visible in admin)
alter table contributions add column if not exists ref_norm text generated always as (nullif(upper(regexp_replace(btrim(paypal_reference), '\s', '', 'g')), '')) stored;

-- 2) Historical duplicates: keep the earliest of each reference, FLAG the rest (never deleted, never edited).
do $$ declare n int; begin
  with d as (select id, row_number() over (partition by ref_norm order by created_at, id) rn from contributions where ref_norm is not null and not is_duplicate)
  update contributions c set is_duplicate=true from d where c.id=d.id and d.rn>1;
  get diagnostics n = row_count;
  if n>0 then insert into activity_log(action, detail) values ('migration 007 flagged historical duplicate contributions (kept, excluded from totals)', jsonb_build_object('count', n));
    raise notice 'Flagged % historical duplicate contribution(s). Review them in Admin > Fundraising.', n; end if;
end $$;
drop index if exists contributions_paypal_ref_uq; drop index if exists contributions_paypal_ref_norm_uq;
create unique index if not exists contributions_ref_norm_uq on contributions (ref_norm) where ref_norm is not null and not is_duplicate;

-- 3) Validation (NOT VALID = enforced for new/changed rows, old rows are not touched)
alter table contributions drop constraint if exists c_amount_max, drop constraint if exists c_date_ok;
alter table contributions add constraint c_amount_max check (amount <= 100000000) not valid, add constraint c_date_ok check (received_at is not null and received_at <= current_date + 1) not valid;
alter table campaign_expenses add column if not exists receipt_ref text check (receipt_ref is null or char_length(receipt_ref)<=200);
alter table campaign_expenses drop constraint if exists e_amount_max, drop constraint if exists e_date_ok;
alter table campaign_expenses add constraint e_amount_max check (amount <= 100000000) not valid, add constraint e_date_ok check (paid_at is not null and paid_at <= current_date + 1) not valid;

-- 4) Guards: keep status/verified in sync; campaign money is PHP only; expense category must belong to the same campaign
create or replace function contributions_guard() returns trigger language plpgsql as $$
begin
  if tg_op='INSERT' then if new.status='pending' and new.verified then new.status:='verified'; end if;
  elsif new.status is distinct from old.status then null;
  elsif new.verified is distinct from old.verified then
    new.status := case when new.verified then 'verified' when old.status='verified' then 'pending' else old.status end; end if;
  new.verified := (new.status='verified');
  if new.campaign_id is not null and new.currency<>'PHP' then raise exception 'Campaign contributions must be in PHP'; end if;
  return new; end $$;
drop trigger if exists contributions_guard on contributions;
create trigger contributions_guard before insert or update on contributions for each row execute function contributions_guard();
create or replace function expenses_guard() returns trigger language plpgsql as $$
begin
  if new.budget_item_id is not null and not exists (select 1 from campaign_budget_items where id=new.budget_item_id and campaign_id=new.campaign_id)
  then raise exception 'Budget category belongs to a different campaign'; end if; return new; end $$;
drop trigger if exists expenses_guard on campaign_expenses;
create trigger expenses_guard before insert or update on campaign_expenses for each row execute function expenses_guard();
create or replace function budget_items_guard() returns trigger language plpgsql as $$
begin if new.campaign_id is distinct from old.campaign_id then raise exception 'A budget category cannot move to another campaign'; end if; return new; end $$;
drop trigger if exists budget_items_guard on campaign_budget_items;
create trigger budget_items_guard before update on campaign_budget_items for each row execute function budget_items_guard();

-- 5) Audit trail (ids/amounts only; no donor identities or references)
create or replace function contributions_audit() returns trigger language plpgsql security definer set search_path=public as $$
declare d jsonb;
begin
  if tg_op='DELETE' then insert into activity_log(action, record, detail) values ('contribution deleted', old.id::text, jsonb_build_object('id',old.id,'amount',old.amount,'status',old.status,'campaign_id',old.campaign_id)); return old; end if;
  d := jsonb_build_object('id',new.id,'amount',new.amount,'campaign_id',new.campaign_id);
  if new.status is distinct from old.status then insert into activity_log(action, record, detail) values ('contribution status: '||old.status||' → '||new.status, new.id::text, d); end if;
  if new.campaign_id is distinct from old.campaign_id then insert into activity_log(action, record, detail) values ('contribution campaign changed', new.id::text, d || jsonb_build_object('from_campaign',old.campaign_id)); end if;
  if new.amount is distinct from old.amount or new.fee is distinct from old.fee then insert into activity_log(action, record, detail) values ('contribution amount/fee changed', new.id::text, d || jsonb_build_object('old_amount',old.amount,'old_fee',old.fee,'fee',new.fee)); end if;
  if new.is_duplicate is distinct from old.is_duplicate then insert into activity_log(action, record, detail) values ('contribution duplicate flag → '||new.is_duplicate, new.id::text, d); end if;
  return new; end $$;
drop trigger if exists contributions_audit on contributions;
create trigger contributions_audit after update or delete on contributions for each row execute function contributions_audit();
create or replace function expenses_audit() returns trigger language plpgsql security definer set search_path=public as $$
begin
  if tg_op='DELETE' then insert into activity_log(action, record, detail) values ('expense deleted', old.id::text, jsonb_build_object('id',old.id,'amount',old.amount,'campaign_id',old.campaign_id)); return old; end if;
  insert into activity_log(action, record, detail) values (case tg_op when 'INSERT' then 'expense recorded' else 'expense updated' end, new.id::text, jsonb_build_object('id',new.id,'amount',new.amount,'campaign_id',new.campaign_id));
  return new; end $$;
drop trigger if exists expenses_audit on campaign_expenses;
create trigger expenses_audit after insert or update or delete on campaign_expenses for each row execute function expenses_audit();

-- 6) ONE calculation: gross = verified, non-duplicate PHP contributions (pending/rejected/refunded excluded); net = gross - fees; remaining = net - paid expenses (may be negative; never capped)
create or replace function _campaign_totals(p_from date default null, p_to date default null)
returns table(campaign_id uuid, gross numeric, fees numeric, net numeric, expenses numeric, remaining numeric, contributions int, pending int)
language sql stable set search_path=public as $$
  select c.id, coalesce(k.g,0), coalesce(k.f,0), coalesce(k.g,0)-coalesce(k.f,0), coalesce(e.t,0), coalesce(k.g,0)-coalesce(k.f,0)-coalesce(e.t,0), coalesce(k.n,0)::int, coalesce(k.p,0)::int
  from campaigns c
  left join lateral (select sum(amount) filter (where status='verified') g, sum(fee) filter (where status='verified') f, count(*) filter (where status='verified') n, count(*) filter (where status='pending') p
    from contributions x where x.campaign_id=c.id and not x.is_duplicate and x.currency='PHP' and (p_from is null or x.received_at>=p_from) and (p_to is null or x.received_at<=p_to)) k on true
  left join lateral (select sum(amount) t from campaign_expenses y where y.campaign_id=c.id and (p_from is null or y.paid_at>=p_from) and (p_to is null or y.paid_at<=p_to)) e on true $$;
revoke all on function _campaign_totals(date, date) from public, anon, authenticated;
create or replace function admin_campaign_totals(p_from date default null, p_to date default null)
returns table(campaign_id uuid, gross numeric, fees numeric, net numeric, expenses numeric, remaining numeric, contributions int, pending int)
language sql stable security definer set search_path=public as $$ select * from _campaign_totals(p_from, p_to) where is_admin() $$;
revoke all on function admin_campaign_totals(date, date) from public, anon; grant execute on function admin_campaign_totals(date, date) to authenticated;

-- 7) Public safe summaries: aggregates only (no donors, references, receipts, or per-transaction data)
create or replace function campaigns_public() returns jsonb language sql security definer stable set search_path=public as $$
  select coalesce(jsonb_agg(x order by created_at desc),'[]'::jsonb) from (
    select c.created_at, jsonb_build_object('id',c.id,'title',c.title,'description',c.description,'cover_url',c.cover_url,'target',c.target,'status','Active',
      'gross',t.gross,'verified',t.gross,'fees',t.fees,'net',t.net,'expenses',t.expenses,'remaining',t.remaining,
      'budget',coalesce((select jsonb_agg(jsonb_build_object('category',b.category,'planned',b.planned,
         'spent',coalesce((select sum(amount) from campaign_expenses where budget_item_id=b.id),0)) order by b.created_at) from campaign_budget_items b where b.campaign_id=c.id),'[]'::jsonb)) x
    from campaigns c join _campaign_totals() t on t.campaign_id=c.id where c.active and not c.archived) s $$;
grant execute on function campaigns_public() to anon, authenticated;
-- Homepage progress = active campaigns only (same calculation, each contribution counted once)
create or replace function support_progress() returns jsonb language sql security definer stable set search_path=public as $$
  select case when count(*)>0 then jsonb_build_object('verified',sum(t.gross),'net',sum(t.net),'target',sum(c.target),'count',count(*),'currency','PHP') else null end
  from campaigns c join _campaign_totals() t on t.campaign_id=c.id where c.active and not c.archived $$;
grant execute on function support_progress() to anon, authenticated;

-- 8) RLS review: financial tables stay admin-only; anon gets no direct table privileges at all
revoke all on contributions, campaigns, campaign_budget_items, campaign_expenses from anon;
