begin;

drop trigger founding_cap on public.artist_applications;
drop function public.enforce_founding_cap();

alter table public.artist_applications
  add column founding_corrected boolean not null default false,
  add column public_profile jsonb check (public_profile is null or
    (jsonb_typeof(public_profile) = 'object' and pg_column_size(public_profile) <= 10000));

create table public.founding_period (
  singleton boolean primary key default true check (singleton),
  mode text not null default 'manual' check (mode in ('manual', 'date', 'launch', 'milestone')),
  cutoff_at timestamptz,
  milestone text,
  closed_at timestamptz,
  evidence text,
  check (mode <> 'date' or cutoff_at is not null),
  check (mode <> 'milestone' or nullif(trim(milestone), '') is not null)
);
insert into public.founding_period default values;
alter table public.founding_period enable row level security;
revoke all on public.founding_period from public, anon, authenticated;
grant select on public.founding_period to authenticated;
create policy "admin founding settings" on public.founding_period for select to authenticated using (public.is_admin());

create function public.manage_founding_period(
  p_mode text, p_cutoff timestamptz, p_milestone text, p_close boolean, p_evidence text
) returns void language plpgsql security definer set search_path = '' as $$
declare period public.founding_period; event_at timestamptz;
begin
  if not public.is_admin() then raise exception 'Administrator access required'; end if;
  select * into strict period from public.founding_period where singleton for update;
  event_at := clock_timestamp();
  if period.closed_at is not null or (period.mode = 'date' and period.cutoff_at <= event_at) then
    raise exception 'The founding period has already closed';
  end if;
  if p_close is true then
    if period.mode is distinct from p_mode or coalesce(period.milestone, '') is distinct from trim(coalesce(p_milestone, '')) then
      raise exception 'Qualification settings changed. Reload and verify the current settings.';
    end if;
    if period.mode = 'date' then raise exception 'Date-based closure is automatic'; end if;
    if period.mode = 'milestone' and (char_length(trim(coalesce(p_evidence,''))) not between 10 and 1000) then
      raise exception 'Record how you verified the platform milestone';
    end if;
    update public.founding_period set closed_at = event_at, evidence = case when period.mode = 'milestone' then trim(p_evidence) end where singleton;
  else
    if p_mode = 'date' and (p_cutoff is null or p_cutoff <= event_at) then raise exception 'Choose a future cutoff'; end if;
    if p_mode = 'milestone' and char_length(trim(coalesce(p_milestone,''))) not between 1 and 200 then
      raise exception 'Describe the platform milestone'; end if;
    update public.founding_period set mode = p_mode,
      cutoff_at = case when p_mode = 'date' then p_cutoff end,
      milestone = case when p_mode = 'milestone' then trim(p_milestone) end where singleton;
  end if;
  insert into public.activity_log(action, record, detail)
    select case when p_close is true then 'founding period closed' else 'founding period configured' end,
      'Founding Artists', to_jsonb(f) - 'singleton' from public.founding_period f where singleton;
end $$;
revoke all on function public.manage_founding_period(text,timestamptz,text,boolean,text) from public, anon;
grant execute on function public.manage_founding_period(text,timestamptz,text,boolean,text) to authenticated;

create function public.founding_period_public() returns boolean
language sql stable security definer set search_path = '' as $$
  select closed_at is null and (mode <> 'date' or cutoff_at > statement_timestamp())
  from public.founding_period where singleton
$$;
revoke all on function public.founding_period_public() from public;
grant execute on function public.founding_period_public() to anon, authenticated;

-- Public inserts cannot backdate applications or submit a published profile.
-- Approval awards founding status from the application timestamp and the configured cutoff.
create function public.assign_founding_artist() returns trigger
language plpgsql set search_path = '' as $$
declare cutoff timestamptz; trusted boolean;
begin
  trusted := current_user = pg_get_userbyid((select c.relowner from pg_catalog.pg_class c where c.oid = tg_relid));
  if tg_op = 'INSERT' then
    if not trusted then
      new.created_at := clock_timestamp();
      new.is_founding := false;
      new.founding_corrected := false;
      new.public_profile := null;
    end if;
  else
    if new.created_at is distinct from old.created_at and not trusted then
      raise exception 'The original application date cannot be changed';
    end if;
    if not trusted and (new.is_founding is distinct from old.is_founding or
        new.founding_corrected is distinct from old.founding_corrected) then
      raise exception 'Use the audited founding status correction';
    end if;
  end if;
  if new.status = 'approved' and not new.is_founding and not new.founding_corrected then
    if tg_op = 'INSERT' or old.status <> 'approved' then
      cutoff := public.founding_cutoff_for_approval();
      if new.created_at is not null and (cutoff is null or new.created_at < cutoff) then
        new.is_founding := true;
      end if;
    end if;
  end if;
  return new;
end $$;
-- PostgreSQL row locking requires an update privilege on the locked table. Use a private definer helper
-- for the lock while keeping the assignment trigger aware of the calling role.
create function public.founding_cutoff_for_approval() returns timestamptz
language sql security definer set search_path = '' as $$
  select coalesce(closed_at, cutoff_at) from public.founding_period
  where singleton and (public.is_admin() or current_setting('role') not in ('anon', 'authenticated')) for share
$$;
revoke all on function public.founding_cutoff_for_approval() from public, anon;
grant execute on function public.founding_cutoff_for_approval() to authenticated;

create trigger assign_founding before insert or update on public.artist_applications
  for each row execute function public.assign_founding_artist();

create function public.correct_founding_artist(p_id uuid, p_founding boolean, p_reason text)
returns void language plpgsql security definer set search_path = '' as $$
declare artist public.artist_applications;
begin
  if not public.is_admin() then raise exception 'Administrator access required'; end if;
  if p_founding is null or char_length(trim(coalesce(p_reason,''))) not between 1 and 500 then
    raise exception 'Provide a reason for the correction';
  end if;
  select * into artist from public.artist_applications where id = p_id for update;
  if not found then raise exception 'Application not found'; end if;
  if p_founding and artist.status <> 'approved' then raise exception 'Approve the artist before granting founding status'; end if;
  if artist.is_founding = p_founding then return; end if;
  update public.artist_applications set is_founding = p_founding, founding_corrected = true where id = p_id;
  insert into public.activity_log(action, record, detail)
    values ('founding status corrected', p_id::text, jsonb_build_object('previous',artist.is_founding,'current',p_founding,'reason',trim(p_reason)));
end $$;
revoke all on function public.correct_founding_artist(uuid,boolean,text) from public, anon;
grant execute on function public.correct_founding_artist(uuid,boolean,text) to authenticated;

create index founding_approved_idx on public.artist_applications (id)
  where is_founding and status = 'approved' and not archived;

create or replace function public.founding_count() returns int language sql security definer stable set search_path = '' as $$
  select count(*)::int from public.artist_applications where is_founding and status = 'approved' and not archived
$$;

-- Explicit allowlist of public fields. Contact data, private notes, and application metadata stay private.
create function public.founding_directory() returns jsonb language sql security definer stable set search_path = '' as $$
  select jsonb_build_object('count', public.founding_count(), 'artists',
    coalesce(jsonb_agg(jsonb_build_object(
      'id', a.id,
      'name', coalesce(a.public_profile->>'name', a.artist_name),
      'type', a.artist_type,
      'genre', coalesce(a.public_profile->>'genre', a.genre),
      'bio', coalesce(a.public_profile->>'bio', a.bio),
      'photo', coalesce(a.public_profile->>'photo', case when a.photo_path like 'https://%' then a.photo_path end),
      'label', a.public_profile->>'label',
      'links', coalesce(a.public_profile->'links', to_jsonb(array_remove(array[a.instagram_url,a.tiktok_url,a.facebook_url] || a.music_links || a.other_links, null)))
    ) order by lower(coalesce(a.public_profile->>'name', a.artist_name)), a.id), '[]'::jsonb))
  from public.artist_applications a
  where a.is_founding and a.status = 'approved' and not a.archived and a.public_listing
$$;
revoke all on function public.founding_directory() from public;
grant execute on function public.founding_directory() to anon, authenticated;

commit;
