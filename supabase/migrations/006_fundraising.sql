-- 006 (Phase 2 Pass 1): fundraising consolidation. Non-destructive; no rows deleted or reassigned.
alter table campaigns add column if not exists archived boolean not null default false;
-- Shared PayPal link: seed only if no value exists (an existing admin-set value is never overwritten).
insert into site_settings (key, value, is_public) values ('support_paypal_url', to_jsonb('https://www.paypal.com/ncp/payment/XKW9ALYSFWPW6'::text), true) on conflict (key) do nothing;
-- Duplicate PayPal transaction references (case/space-insensitive). Skipped with a notice if old duplicates exist.
do $$ begin
  if not exists (select 1 from contributions where nullif(btrim(paypal_reference),'') is not null group by lower(btrim(paypal_reference)) having count(*)>1) then
    create unique index if not exists contributions_paypal_ref_norm_uq on contributions (lower(btrim(paypal_reference))) where nullif(btrim(paypal_reference),'') is not null;
  else raise notice 'Duplicate paypal_reference values exist; normalized unique index skipped. Resolve them manually, then re-run.'; end if;
end $$;
-- Public campaign summary: active AND not archived; per-campaign paypal_url is no longer exposed (shared link is used).
create or replace function campaigns_public() returns jsonb language sql security definer stable set search_path=public as $$
  select coalesce(jsonb_agg(x order by created_at desc),'[]'::jsonb) from (
    select c.created_at, jsonb_build_object('id',c.id,'title',c.title,'description',c.description,'cover_url',c.cover_url,'target',c.target,
      'verified',coalesce(k.v,0),'fees',coalesce(k.f,0),'expenses',coalesce(e.t,0),'remaining',coalesce(k.v,0)-coalesce(k.f,0)-coalesce(e.t,0),
      'budget',coalesce((select jsonb_agg(jsonb_build_object('category',b.category,'planned',b.planned,
         'spent',coalesce((select sum(amount) from campaign_expenses where budget_item_id=b.id),0)) order by b.created_at) from campaign_budget_items b where b.campaign_id=c.id),'[]'::jsonb)) x
    from campaigns c
    left join lateral (select sum(amount) v, sum(fee) f from contributions where campaign_id=c.id and verified and currency='PHP') k on true
    left join lateral (select sum(amount) t from campaign_expenses where campaign_id=c.id) e on true
    where c.active and not c.archived) s $$;
grant execute on function campaigns_public() to anon, authenticated;
