begin;

create table public.artist_support_settings (
  artist_id uuid primary key references public.artist_applications(id) on delete cascade,
  message text not null default '' check (char_length(message) <= 800)
);
create table public.artist_support_methods (
  id uuid primary key default gen_random_uuid(),
  artist_id uuid not null references public.artist_applications(id) on delete cascade,
  provider text not null check (provider in ('gcash','maya','paypal','kofi','buymeacoffee','other')),
  payment_url text,
  qr_png text check (qr_png is null or (
    char_length(qr_png) between 64 and 350000
    and qr_png ~ '^iVBORw0KGgo[A-Za-z0-9+/]+={0,2}$'
    and substring(decode(qr_png,'base64'), 1, 16) = decode('89504e470d0a1a0a0000000d49484452','hex')
    and substring(decode(qr_png,'base64'),17,4) between decode('00000040','hex') and decode('00000300','hex')
    and substring(decode(qr_png,'base64'),21,4) between decode('00000040','hex') and decode('00000300','hex')
    and substring(decode(qr_png,'base64') from octet_length(decode(qr_png,'base64')) - 11) = decode('0000000049454e44ae426082','hex')
  )),
  authorization_note text not null default '' check (char_length(authorization_note) <= 500),
  review_token uuid not null default gen_random_uuid(),
  verified_by uuid,
  verified_at timestamptz,
  enabled boolean not null default false,
  created_at timestamptz not null default now(),
  check ((verified_at is null) = (verified_by is null)),
  check (not enabled or verified_at is not null),
  check ((provider in ('gcash','maya') and qr_png is not null and payment_url is null) or
    (provider in ('paypal','kofi','buymeacoffee','other') and payment_url is not null and qr_png is null))
);
create index artist_support_methods_artist_idx on public.artist_support_methods(artist_id);
alter table public.artist_support_settings enable row level security;
alter table public.artist_support_methods enable row level security;
revoke all on public.artist_support_settings, public.artist_support_methods from public, anon, authenticated;
grant select on public.artist_support_settings, public.artist_support_methods to authenticated;
create policy "admin read support settings" on public.artist_support_settings for select to authenticated using (public.is_admin());
create policy "admin read support methods" on public.artist_support_methods for select to authenticated using (public.is_admin());

create function public.artist_support_url_valid(provider text, url text) returns boolean
language sql immutable set search_path = '' as $$
  select coalesce(length(url) between 12 and 500 and url !~ '[[:space:][:cntrl:]]'
    and strpos(url, chr(92)) = 0 and url ~ '^https://([a-zA-Z0-9][a-zA-Z0-9-]*\.)+[a-zA-Z]{2,63}(/[^#]*)?$'
    and lower(split_part(split_part(url,'/',3),'.',-1)) not in ('local','localhost','internal','test','invalid','example')
    and case provider
      when 'paypal' then url ~* '^https://(www\.)?(paypal\.me/[a-z0-9_-]+/?|paypal\.com/(ncp/payment/[a-z0-9]+/?|paypalme/[a-z0-9_-]+/?|donate/\?hosted_button_id=[a-z0-9]+))$'
      when 'kofi' then url ~* '^https://(www\.)?ko-fi\.com/[a-z0-9_-]+/?$'
      when 'buymeacoffee' then url ~* '^https://(www\.)?buymeacoffee\.com/[a-z0-9_-]+/?$'
      when 'other' then lower(split_part(url,'/',3)) !~ '(^|\.)(paypal\.com|paypal\.me|ko-fi\.com|buymeacoffee\.com)$'
      else false end, false)
$$;
alter table public.artist_support_methods add constraint artist_support_safe_url
  check (payment_url is null or public.artist_support_url_valid(provider, payment_url));

-- Track configuration, message, review and lifecycle changes without copying payment details into the log.
create function public.audit_artist_support() returns trigger
language plpgsql security definer set search_path = '' as $$
declare action_name text; artist uuid; method uuid; kind text;
begin
  if tg_table_name = 'artist_support_settings' then
    if tg_op = 'UPDATE' and new.message = old.message then return null; end if;
    artist := coalesce(new.artist_id, old.artist_id);
    action_name := 'artist support message changed';
  else
    if tg_op = 'UPDATE' and new is not distinct from old then return null; end if;
    artist := coalesce(new.artist_id, old.artist_id);
    method := coalesce(new.id, old.id);
    kind := coalesce(new.provider, old.provider);
    action_name := case
      when tg_op = 'INSERT' then 'artist support method added'
      when tg_op = 'DELETE' then 'artist support method removed'
      when new.verified_at is not null and old.verified_at is null then 'artist support method verified'
      when new.payment_url is distinct from old.payment_url or new.qr_png is distinct from old.qr_png or
        new.provider is distinct from old.provider or new.authorization_note is distinct from old.authorization_note then 'artist support method changed'
      when new.enabled and not old.enabled then 'artist support method enabled'
      when old.enabled and not new.enabled then 'artist support method disabled'
      else 'artist support review changed' end;
  end if;
  insert into public.activity_log(action, record, detail) values (action_name, coalesce(method, artist)::text,
    jsonb_strip_nulls(jsonb_build_object('artist_id', artist, 'method_id', method, 'provider', kind)));
  return null;
end $$;
create trigger artist_support_settings_audit after insert or update or delete on public.artist_support_settings
  for each row execute function public.audit_artist_support();
create trigger artist_support_methods_audit after insert or update or delete on public.artist_support_methods
  for each row execute function public.audit_artist_support();

-- Table ownership is profile-based so a future artist membership can submit edits through a
-- dedicated policy or RPC. Verification is an admin operation. No artist writes are enabled here.
create function public.save_artist_support_method(
  p_artist uuid, p_method uuid, p_provider text, p_url text, p_qr text, p_authorization text, p_review_token uuid
) returns uuid language plpgsql security definer set search_path = '' as $$
declare result uuid;
begin
  if not public.is_admin() then raise exception 'Administrator access required'; end if;
  if not exists (select 1 from public.artist_applications where id = p_artist and status = 'approved') then
    raise exception 'Approve the artist before configuring support';
  end if;
  if p_method is null then
    insert into public.artist_support_methods(artist_id, provider, payment_url, qr_png, authorization_note)
      values(p_artist, p_provider, nullif(trim(p_url),''), p_qr, trim(coalesce(p_authorization,''))) returning id into result;
  else
    update public.artist_support_methods set provider=p_provider, payment_url=nullif(trim(p_url),''),
      qr_png=p_qr, authorization_note=trim(coalesce(p_authorization,'')), review_token=gen_random_uuid(), verified_by=null, verified_at=null, enabled=false
      where id=p_method and artist_id=p_artist and review_token=p_review_token returning id into result;
    if result is null then raise exception 'Payment method changed or no longer belongs to this artist. Reload before editing.'; end if;
  end if;
  return result;
end $$;

create function public.review_artist_support_method(
  p_artist uuid, p_method uuid, p_action text, p_attested boolean, p_review_token uuid
) returns void language plpgsql security definer set search_path = '' as $$
declare method public.artist_support_methods;
begin
  if not public.is_admin() then raise exception 'Administrator access required'; end if;
  select * into method from public.artist_support_methods where id=p_method and artist_id=p_artist for update;
  if not found then raise exception 'Payment method does not belong to this artist'; end if;
  if p_action in ('verify','enable') and not exists (select 1 from public.artist_applications where id=p_artist and status='approved') then
    raise exception 'Approve the artist before reviewing or enabling support';
  end if;
  if p_action in ('verify', 'enable') and p_review_token is distinct from method.review_token then
    raise exception 'Payment information changed. Reload and review the latest details.';
  end if;
  case p_action
    when 'verify' then
      if p_attested is not true or char_length(method.authorization_note) < 5 then
        raise exception 'Record artist authorization and confirm the destination and provider eligibility';
      end if;
      if method.verified_at is null then
        update public.artist_support_methods set verified_at=now(),verified_by=auth.uid() where id=p_method;
      end if;
    when 'enable' then
      if method.verified_at is null then raise exception 'Verify the payment method before enabling it'; end if;
      update public.artist_support_methods set enabled=true where id=p_method;
    when 'disable' then update public.artist_support_methods set enabled=false where id=p_method;
    when 'remove' then delete from public.artist_support_methods where id=p_method;
    else raise exception 'Unknown payment method action';
  end case;
end $$;

create function public.save_artist_support_message(p_artist uuid, p_message text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'Administrator access required'; end if;
  if not exists (select 1 from public.artist_applications where id=p_artist and status='approved') then
    raise exception 'Approve the artist before editing support';
  end if;
  insert into public.artist_support_settings(artist_id,message) values(p_artist,trim(coalesce(p_message,'')))
    on conflict(artist_id) do update set message=excluded.message;
end $$;

revoke all on function public.save_artist_support_method(uuid,uuid,text,text,text,text,uuid),
  public.review_artist_support_method(uuid,uuid,text,boolean,uuid), public.save_artist_support_message(uuid,text) from public, anon;
grant execute on function public.save_artist_support_method(uuid,uuid,text,text,text,text,uuid),
  public.review_artist_support_method(uuid,uuid,text,boolean,uuid), public.save_artist_support_message(uuid,text) to authenticated;

create function public.artist_support_available(p_artist uuid) returns boolean
language sql stable set search_path = '' as $$
  select exists(select 1 from public.artist_support_methods where artist_id=p_artist and enabled and verified_at is not null)
$$;
revoke all on function public.artist_support_available(uuid) from public, anon, authenticated;

create function public.public_artist_support(p_artist uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('message',coalesce(s.message,''),'methods',coalesce((
    select jsonb_agg(jsonb_build_object('id',m.id,'provider',m.provider,'url',m.payment_url,'qr',m.qr_png)
      order by m.created_at, m.id)
    from public.artist_support_methods m where m.artist_id=a.id and m.enabled and m.verified_at is not null
  ),'[]'::jsonb))
  from public.artist_applications a left join public.artist_support_settings s on s.artist_id=a.id
  where a.id=p_artist and a.status='approved' and not a.archived and a.public_listing
$$;
revoke all on function public.public_artist_support(uuid) from public;
grant execute on function public.public_artist_support(uuid) to anon, authenticated;

create function public.artist_profile_json(a public.artist_applications) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object(
    'id', a.id, 'name', coalesce(a.public_profile->>'name', a.artist_name), 'type', a.artist_type,
    'genre', coalesce(a.public_profile->>'genre', a.genre), 'bio', coalesce(a.public_profile->>'bio', a.bio),
    'photo', coalesce(a.public_profile->>'photo', case when a.photo_path like 'https://%' then a.photo_path end),
    'label', a.public_profile->>'label', 'founding', a.is_founding, 'has_support', public.artist_support_available(a.id),
    'links', coalesce(a.public_profile->'links', to_jsonb(array_remove(array[a.instagram_url,a.tiktok_url,a.facebook_url] || a.music_links || a.other_links, null)))
  )
$$;
revoke all on function public.artist_profile_json(public.artist_applications) from public, anon, authenticated;

create function public.public_artist_profile(p_artist uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select public.artist_profile_json(a) from public.artist_applications a
  where a.id=p_artist and a.status='approved' and not a.archived and a.public_listing
$$;
revoke all on function public.public_artist_profile(uuid) from public;
grant execute on function public.public_artist_profile(uuid) to anon, authenticated;

create or replace function public.founding_directory() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('count', public.founding_count(), 'artists',
    coalesce(jsonb_agg(public.artist_profile_json(a) order by lower(coalesce(a.public_profile->>'name', a.artist_name)), a.id),'[]'::jsonb))
  from public.artist_applications a where a.is_founding and a.status='approved' and not a.archived and a.public_listing
$$;

commit;
