begin;

-- The published policy remains in site_settings. Changing it invalidates old browser choices.
insert into public.site_settings(key, value) values ('cookie_consent_version', '"13"') on conflict do nothing;

create function public.bump_cookie_consent_version() returns trigger
language plpgsql set search_path = '' as $$
begin
  if coalesce(new.key, old.key) not in ('cookie_body','cookie_page_title','cookie_page_subtitle','cookie_effective_on') then return null; end if;
  if tg_op = 'UPDATE' and new.value is not distinct from old.value and new.is_public = old.is_public then return null; end if;
  insert into public.site_settings(key, value)
    values ('cookie_consent_version', to_jsonb(gen_random_uuid()::text))
    on conflict(key) do update set value = excluded.value;
  return null;
end $$;
create trigger bump_cookie_consent_version
  after insert or update or delete on public.site_settings for each row
  execute function public.bump_cookie_consent_version();

create function public.validate_legal_effective_date() returns trigger
language plpgsql set search_path = '' as $$
declare effective text;
begin
  if new.key in ('privacy_effective_on','terms_effective_on','cookie_effective_on','copyright_effective_on','faq_effective_on','contact_effective_on') then
    effective := new.value #>> '{}';
    if jsonb_typeof(new.value) <> 'string' or effective !~ '^\d{4}-\d{2}-\d{2}$'
      or effective::date > (now() at time zone 'Asia/Manila')::date then
      raise exception 'Enter an effective date on or before today (Philippine time)';
    end if;
  end if;
  return new;
end $$;
create trigger validate_legal_effective_date before insert or update on public.site_settings
  for each row execute function public.validate_legal_effective_date();

-- FAQ entries keep their existing IDs, draft/published status and ordering.
alter table public.faq_items add column effective_on date;
create table public.faq_revisions (
  id bigint generated always as identity primary key,
  faq_id uuid not null,
  revised_at timestamptz not null default now(),
  editor_id uuid,
  previous jsonb not null
);
alter table public.faq_revisions enable row level security;
revoke all on public.faq_revisions from public, anon, authenticated;
grant select on public.faq_revisions to authenticated;
create policy "admin FAQ revisions" on public.faq_revisions for select to authenticated using (public.is_admin());
create function public.record_faq_revision() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'UPDATE' and old is not distinct from new then return null; end if;
  insert into public.faq_revisions(faq_id, editor_id, previous) values(old.id, auth.uid(), to_jsonb(old));
  return null;
end $$;
create trigger faq_revision after update or delete on public.faq_items
  for each row execute function public.record_faq_revision();

drop policy "public read" on public.faq_items;
create policy "public read" on public.faq_items for select
  using (status = 'published' and (effective_on is null or effective_on <= (now() at time zone 'Asia/Manila')::date));

alter table public.inquiries drop constraint inquiries_category_check;
alter table public.inquiries add constraint inquiries_category_check
  check (category in ('general','listeners','artists','fundraising','creative_services','other','privacy','copyright'));
alter table public.inquiries add column copyright_notice jsonb;
alter table public.inquiries add constraint copyright_notice_required check (
  (category <> 'copyright' and copyright_notice is null)
  or (category = 'copyright' and copyright_notice is not null
    and jsonb_typeof(copyright_notice) = 'object' and pg_column_size(copyright_notice) <= 5000
    and jsonb_typeof(copyright_notice->'work') is not distinct from 'string'
    and jsonb_typeof(copyright_notice->'location') is not distinct from 'string'
    and jsonb_typeof(copyright_notice->'authority') is not distinct from 'string'
    and coalesce(char_length(trim(copyright_notice->>'work')),0) between 1 and 1000
    and coalesce(char_length(trim(copyright_notice->>'authority')),0) between 1 and 500
    and coalesce(char_length(trim(copyright_notice->>'location')),0) between 1 and 500
    and (copyright_notice->>'location') ~ '^(https://[^[:space:]]+|/[^/[:space:]][^[:space:]]*)$'
    and (copyright_notice->'good_faith') is not distinct from 'true'::jsonb)
);

-- Keep the existing inquiry limits and prevent submitted timestamps from circumventing them.
create or replace function public.inquiries_throttle() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform pg_advisory_xact_lock(130054);
  new.email := lower(trim(new.email));
  new.created_at := clock_timestamp();
  if (select count(*) from public.inquiries where lower(email)=new.email and created_at > new.created_at-interval '1 hour') >= 3
     or (select count(*) from public.inquiries where created_at > new.created_at-interval '1 minute') >= 20
  then raise exception 'Too many inquiries. Please try again later.' using errcode='P0001'; end if;
  return new;
end $$;

commit;
