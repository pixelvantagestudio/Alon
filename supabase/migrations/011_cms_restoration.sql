begin;

-- Published content stays in site_settings. These tables hold private editing metadata.
create table public.cms_drafts (
  editor_id uuid primary key default auth.uid(),
  changes jsonb not null,
  baseline jsonb not null
);
create table public.cms_revisions (
  id bigint generated always as identity primary key,
  published_at timestamptz not null default now(),
  editor_id uuid not null,
  previous jsonb not null,
  changes jsonb not null
);
alter table public.cms_drafts enable row level security;
alter table public.cms_revisions enable row level security;
revoke all on public.cms_drafts, public.cms_revisions from public, anon, authenticated;
grant select, insert, update, delete on public.cms_drafts to authenticated;
grant select on public.cms_revisions to authenticated;
create policy "own admin draft" on public.cms_drafts for all to authenticated
  using (public.is_admin() and editor_id = auth.uid())
  with check (public.is_admin() and editor_id = auth.uid());
create policy "admin revision read" on public.cms_revisions for select to authenticated
  using (public.is_admin());

create function public.publish_cms(p_changes jsonb, p_baseline jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare entry record; existing jsonb; prior jsonb := '{}'::jsonb;
begin
  if not public.is_admin() then raise exception 'Administrator access required'; end if;
  if jsonb_typeof(p_changes) is distinct from 'object' or jsonb_typeof(p_baseline) is distinct from 'object' then
    raise exception 'Invalid CMS changes';
  end if;
  lock table public.site_settings in share row exclusive mode;
  for entry in select key, value from jsonb_each(p_changes) loop
    select value into existing from public.site_settings where key = entry.key and is_public;
    existing := coalesce(existing, 'null'::jsonb);
    if existing is distinct from (p_baseline -> entry.key) then
      raise exception 'Published content changed for %. Reload before publishing.', entry.key;
    end if;
    if exists (select 1 from public.site_settings where key = entry.key and not is_public) then
      raise exception 'Cannot publish a private setting: %', entry.key;
    end if;
    prior := prior || jsonb_build_object(entry.key, existing);
    if entry.value = 'null'::jsonb then
      delete from public.site_settings where key = entry.key;
    else
      insert into public.site_settings(key, value) values(entry.key, entry.value)
        on conflict(key) do update set value = excluded.value;
    end if;
  end loop;
  if p_changes <> '{}'::jsonb then
    insert into public.cms_revisions(editor_id, previous, changes) values(auth.uid(), prior, p_changes);
  end if;
  delete from public.cms_drafts where editor_id = auth.uid();
end $$;
revoke all on function public.publish_cms(jsonb, jsonb) from public, anon;
grant execute on function public.publish_cms(jsonb, jsonb) to authenticated;

alter table public.campaigns add column starts_on date, add column ends_on date,
  add constraint campaign_schedule_order check (starts_on is null or ends_on is null or starts_on <= ends_on);
alter table public.campaign_budget_items add column description text
  check (description is null or char_length(description) <= 3000);

-- Serialize planned amount and target changes on the campaign row. Keep legacy data
-- intact and permit reductions that gradually correct an existing over-allocation.
create function public.check_planned_budget() returns trigger
language plpgsql set search_path = '' as $$
declare campaign_target numeric; planned_total numeric; old_planned numeric := 0;
begin
  if tg_table_name = 'campaigns' then
    if new.target >= old.target then return new; end if;
    select coalesce(sum(planned), 0) into planned_total
    from public.campaign_budget_items where campaign_id = new.id;
    if planned_total > new.target then raise exception 'Funding target cannot be below planned allocations'; end if;
    return new;
  end if;
  if tg_op = 'UPDATE' then
    old_planned := old.planned;
    if new.planned <= old_planned then return new; end if;
  elsif new.planned = 0 then
    return new;
  end if;
  update public.campaigns set target = target where id = new.campaign_id returning target into campaign_target;
  select coalesce(sum(planned), 0) into planned_total
  from public.campaign_budget_items where campaign_id = new.campaign_id;
  if planned_total - old_planned + new.planned > campaign_target then
    raise exception 'Planned allocations cannot exceed the funding target';
  end if;
  return new;
end $$;
create trigger check_campaign_target before update of target on public.campaigns
  for each row execute function public.check_planned_budget();
create trigger check_campaign_plan before insert or update of planned on public.campaign_budget_items
  for each row execute function public.check_planned_budget();

-- Public campaign summaries continue using the existing verified-contribution totals.
create or replace function campaigns_public() returns jsonb language sql security definer stable set search_path=public as $$
  select coalesce(jsonb_agg(x order by created_at desc),'[]'::jsonb) from (
    select c.created_at, jsonb_build_object('id',c.id,'title',c.title,'description',c.description,'cover_url',c.cover_url,'target',c.target,'status','Active','starts_on',c.starts_on,'ends_on',c.ends_on,
      'gross',t.gross,'verified',t.gross,'fees',t.fees,'net',t.net,'expenses',t.expenses,'remaining',t.remaining,
      'budget',coalesce((select jsonb_agg(jsonb_build_object('category',b.category,'description',b.description,'planned',b.planned,
         'spent',coalesce((select sum(amount) from campaign_expenses where budget_item_id=b.id and campaign_id=c.id),0)) order by b.created_at) from campaign_budget_items b where b.campaign_id=c.id),'[]'::jsonb)) x
    from campaigns c join _campaign_totals() t on t.campaign_id=c.id where c.active and not c.archived
      and (c.starts_on is null or c.starts_on <= (now() at time zone 'Asia/Manila')::date)
      and (c.ends_on is null or c.ends_on >= (now() at time zone 'Asia/Manila')::date)) s $$;
grant execute on function campaigns_public() to anon, authenticated;
-- Homepage progress = active campaigns only (same calculation, each contribution counted once)
create or replace function support_progress() returns jsonb language sql security definer stable set search_path=public as $$
  select case when count(*)>0 then jsonb_build_object('verified',sum(t.gross),'net',sum(t.net),'target',sum(c.target),'count',count(*),'currency','PHP') else null end
  from campaigns c join _campaign_totals() t on t.campaign_id=c.id where c.active and not c.archived
      and (c.starts_on is null or c.starts_on <= (now() at time zone 'Asia/Manila')::date)
      and (c.ends_on is null or c.ends_on >= (now() at time zone 'Asia/Manila')::date) $$;
grant execute on function support_progress() to anon, authenticated;

commit;
