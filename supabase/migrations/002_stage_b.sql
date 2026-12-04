-- Alon Stage B hardening. Run AFTER 001_core.sql. Safe to run once.
create function setting_bool(k text, d boolean) returns boolean language sql security definer stable set search_path=public as
$$ select coalesce((select (value #>> '{}')::boolean from site_settings where key=k and jsonb_typeof(value)='boolean'), d) $$;
grant execute on function setting_bool(text, boolean) to anon, authenticated;
create function all_https(a text[]) returns boolean language sql immutable as
$$ select coalesce(bool_and(u ~ '^https://' and length(u)<=300),true) and coalesce(array_length(a,1),0)<=5 from unnest(a) u $$;

-- Artist applications: input limits, https-only links, open/closed switch (DB-enforced)
alter table artist_applications
  add constraint aa_genre check (char_length(genre) between 1 and 80),
  add constraint aa_bio check (char_length(bio) >= 1),
  add constraint aa_music check (all_https(music_links)),
  add constraint aa_other check (all_https(other_links)),
  add constraint aa_social check (
    (instagram_url is null or (instagram_url ~ '^https://' and length(instagram_url)<=300)) and
    (tiktok_url is null or (tiktok_url ~ '^https://' and length(tiktok_url)<=300)) and
    (facebook_url is null or (facebook_url ~ '^https://' and length(facebook_url)<=300))),
  add constraint aa_ref check (referral_source is null or char_length(referral_source)<=100),
  add constraint aa_utm check (utm is null or pg_column_size(utm) < 2000);
drop policy "public apply" on artist_applications;
create policy "public apply" on artist_applications for insert to anon, authenticated
  with check (status='pending' and is_founding=false and public_listing=false and admin_notes is null and archived=false
              and photo_path is null and setting_bool('artist_applications_open', true));

-- Founding cap: serialize concurrent approvals so the 100 cap cannot be raced
create or replace function enforce_founding_cap() returns trigger language plpgsql as $$
begin
  if new.is_founding and new.status='approved' then
    perform pg_advisory_xact_lock(100100);
    if (select count(*) from artist_applications where is_founding and status='approved' and id<>new.id) >= 100
    then raise exception 'Founding 100 is full'; end if;
  end if;
  if new.is_founding and new.status<>'approved' then new.is_founding := false; end if;
  return new; end $$;

-- Listener waitlist: input limits + open/closed switch
alter table listener_waitlist add constraint lw_name check (name is null or char_length(name)<=120),
  add constraint lw_ref check (referral_source is null or char_length(referral_source)<=100),
  add constraint lw_email_len check (char_length(email)<=254);
drop policy "public join" on listener_waitlist;
create policy "public join" on listener_waitlist for insert to anon, authenticated
  with check (consent and setting_bool('waitlist_open', true));

-- Social links: supported platforms only (https already enforced)
alter table social_links add constraint sl_platform check (platform in ('instagram','tiktok','discord','facebook','youtube','spotify','x','custom')),
  add constraint sl_len check (char_length(label) between 1 and 60 and char_length(url)<=300);

-- Contributions: sanity + supported currencies
alter table contributions add constraint c_fee check (fee<=amount),
  add constraint c_cur check (currency in ('PHP','USD','EUR','GBP','AUD','CAD','JPY','SGD','HKD'));

-- Settings validation (admin writes are validated in the DB, not just the UI)
create function validate_setting() returns trigger language plpgsql as $$
declare t text := new.value #>> '{}';
begin
  if new.key = 'support_paypal_url' and t !~ '^https://(www\.)?(paypal\.com|paypal\.me)/' then raise exception 'PayPal URL must be an https paypal.com or paypal.me link'; end if;
  if new.key = 'support_paypal_button_id' and t !~ '^[A-Za-z0-9]{8,20}$' then raise exception 'Invalid hosted button ID'; end if;
  if new.key = 'support_currency' and t not in ('PHP','USD','EUR','GBP','AUD','CAD','JPY','SGD','HKD') then raise exception 'Unsupported currency'; end if;
  if new.key in ('support_enabled','support_show_progress','artist_applications_open','waitlist_open') and jsonb_typeof(new.value)<>'boolean' then raise exception '% must be true/false', new.key; end if;
  if new.key = 'support_target' and (jsonb_typeof(new.value)<>'number' or t::numeric < 0) then raise exception 'Invalid target'; end if;
  if new.key = 'support_amounts' and (jsonb_typeof(new.value)<>'array' or jsonb_array_length(new.value)>8 or
     exists(select 1 from jsonb_array_elements(new.value) e where jsonb_typeof(e)<>'number' or (e #>> '{}')::numeric<=0)) then raise exception 'Invalid amounts'; end if;
  if new.key = 'contact_email' and t !~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' then raise exception 'Invalid contact email'; end if;
  if jsonb_typeof(new.value)='string' and char_length(t) > 5000 then raise exception 'Value too long'; end if;
  new.updated_at := now();
  return new; end $$;
create trigger settings_validate before insert or update on site_settings for each row execute function validate_setting();

-- Public progress: only when enabled, only verified, only the configured currency
create or replace function support_progress() returns jsonb language sql security definer stable set search_path=public as $$
  select case when setting_bool('support_show_progress', false) then
    (select jsonb_build_object('verified', coalesce(sum(amount),0), 'net', coalesce(sum(amount-fee),0), 'count', count(*),
       'currency', coalesce((select value #>> '{}' from site_settings where key='support_currency'),'PHP'))
     from contributions where verified and currency = coalesce((select value #>> '{}' from site_settings where key='support_currency'),'PHP'))
  else null end $$;
