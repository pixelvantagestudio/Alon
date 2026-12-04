-- 004: fundraising campaigns (non-destructive; existing data untouched)
create table if not exists campaigns (id uuid primary key default gen_random_uuid(), title text not null check (char_length(title) between 1 and 120),
  description text check (char_length(description)<=3000), cover_url text check (cover_url is null or cover_url ~ '^https://'),
  target numeric(12,2) not null default 0 check (target>=0), paypal_url text check (paypal_url is null or paypal_url ~ '^https://(www\.)?(paypal\.com|paypal\.me)/'),
  active boolean not null default false, created_at timestamptz default now());
create table if not exists campaign_budget_items (id uuid primary key default gen_random_uuid(), campaign_id uuid not null references campaigns(id) on delete cascade,
  category text not null check (char_length(category) between 1 and 80), planned numeric(12,2) not null default 0 check (planned>=0), created_at timestamptz default now());
create table if not exists campaign_expenses (id uuid primary key default gen_random_uuid(), campaign_id uuid not null references campaigns(id) on delete restrict,
  budget_item_id uuid references campaign_budget_items(id) on delete set null, description text not null check (char_length(description)<=200),
  amount numeric(12,2) not null check (amount>0), paid_at date default current_date, created_at timestamptz default now());
alter table campaigns enable row level security; alter table campaign_budget_items enable row level security; alter table campaign_expenses enable row level security;
create policy "admin only" on campaigns for all using (is_admin()) with check (is_admin());
create policy "admin only" on campaign_budget_items for all using (is_admin()) with check (is_admin());
create policy "admin only" on campaign_expenses for all using (is_admin()) with check (is_admin());

-- Link contributions to campaigns (null = general support, i.e. all old records)
alter table contributions add column if not exists campaign_id uuid references campaigns(id) on delete restrict;
-- No duplicate PayPal transaction IDs (skipped safely if old data already has duplicates)
do $$ begin
  if not exists (select 1 from contributions where paypal_reference is not null and paypal_reference<>'' group by paypal_reference having count(*)>1) then
    create unique index if not exists contributions_paypal_ref_uq on contributions (paypal_reference) where paypal_reference is not null and paypal_reference<>'';
  else raise notice 'Duplicate paypal_reference values exist; unique index skipped. Clean them up, then re-run this DO block.'; end if;
end $$;

-- General progress now excludes campaign money so nothing is counted twice
create or replace function support_progress() returns jsonb language sql security definer stable set search_path=public as $$
  select case when setting_bool('support_show_progress', false) then
    (select jsonb_build_object('verified', coalesce(sum(amount),0), 'net', coalesce(sum(amount-fee),0), 'count', count(*),
       'currency', coalesce((select value #>> '{}' from site_settings where key='support_currency'),'PHP'))
     from contributions where verified and campaign_id is null and currency = coalesce((select value #>> '{}' from site_settings where key='support_currency'),'PHP'))
  else null end $$;

-- Safe public summary of active campaigns (PHP only; no donor data)
create or replace function campaigns_public() returns jsonb language sql security definer stable set search_path=public as $$
  select coalesce(jsonb_agg(x order by created_at desc),'[]'::jsonb) from (
    select c.created_at, jsonb_build_object('id',c.id,'title',c.title,'description',c.description,'cover_url',c.cover_url,'target',c.target,'paypal_url',c.paypal_url,
      'verified',coalesce(k.v,0),'fees',coalesce(k.f,0),'expenses',coalesce(e.t,0),'remaining',coalesce(k.v,0)-coalesce(k.f,0)-coalesce(e.t,0),
      'budget',coalesce((select jsonb_agg(jsonb_build_object('category',b.category,'planned',b.planned,
         'spent',coalesce((select sum(amount) from campaign_expenses where budget_item_id=b.id),0)) order by b.created_at) from campaign_budget_items b where b.campaign_id=c.id),'[]'::jsonb)) x
    from campaigns c
    left join lateral (select sum(amount) v, sum(fee) f from contributions where campaign_id=c.id and verified and currency='PHP') k on true
    left join lateral (select sum(amount) t from campaign_expenses where campaign_id=c.id) e on true
    where c.active) s $$;
grant execute on function campaigns_public() to anon, authenticated;
