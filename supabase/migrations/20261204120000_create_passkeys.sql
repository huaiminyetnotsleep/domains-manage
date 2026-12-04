-- Passkey state is deliberately isolated from the public settings policies.
create table if not exists public.passkey_settings (
  id boolean primary key default true check (id),
  enabled boolean not null default false,
  generation bigint not null default 0
);
insert into public.passkey_settings (id) values (true) on conflict do nothing;

create table if not exists public.passkey_credentials (
  id uuid primary key default gen_random_uuid(),
  credential_id text not null unique,
  public_key text not null,
  counter bigint not null check (counter >= 0),
  transports text[] not null default '{}',
  name text not null check (length(name) between 1 and 80),
  created_at timestamptz not null default now(),
  last_used_at timestamptz
);
create table if not exists public.passkey_challenges (
  browser_hash text not null,
  purpose text not null check (purpose in ('registration', 'authentication')),
  challenge text not null,
  expires_at timestamptz not null,
  generation bigint not null,
  primary key (browser_hash, purpose)
);
alter table public.passkey_settings enable row level security;
alter table public.passkey_credentials enable row level security;
alter table public.passkey_challenges enable row level security;
revoke all on public.passkey_settings, public.passkey_credentials, public.passkey_challenges from public, anon, authenticated;
grant all on public.passkey_settings, public.passkey_credentials, public.passkey_challenges to service_role;

create or replace function public.consume_passkey_challenge(p_browser_hash text, p_purpose text)
returns jsonb language plpgsql security invoker set search_path = '' as $$
declare v_challenge text; v_generation bigint;
begin
  delete from public.passkey_challenges
  where browser_hash = p_browser_hash and purpose = p_purpose and expires_at > now()
  returning challenge, generation into v_challenge, v_generation;
  if v_challenge is null then return null; end if;
  return jsonb_build_object('challenge', v_challenge, 'generation', v_generation);
end $$;

-- The settings row lock serializes completion with disable. Credential row updates
-- serialize counter advancement with deletion and competing authentications.
create or replace function public.complete_passkey_login(p_credential_id text, p_old_counter bigint, p_new_counter bigint, p_generation bigint)
returns boolean language plpgsql security invoker set search_path = '' as $$
declare v_enabled boolean;
begin
  select enabled into v_enabled from public.passkey_settings where id = true and generation = p_generation for update;
  if not coalesce(v_enabled, false) then return false; end if;
  update public.passkey_credentials set counter = p_new_counter, last_used_at = now()
  where credential_id = p_credential_id and counter = p_old_counter;
  return found;
end $$;

create or replace function public.complete_passkey_registration(p_credential_id text, p_public_key text, p_counter bigint, p_transports text[], p_name text, p_generation bigint)
returns boolean language plpgsql security invoker set search_path = '' as $$
declare v_enabled boolean;
begin
  select enabled into v_enabled from public.passkey_settings where id = true and generation = p_generation for update;
  if not coalesce(v_enabled, false) then return false; end if;
  insert into public.passkey_credentials (credential_id, public_key, counter, transports, name)
  values (p_credential_id, p_public_key, p_counter, p_transports, p_name);
  return true;
end $$;
revoke all on function public.consume_passkey_challenge(text, text) from public, anon, authenticated;
revoke all on function public.complete_passkey_login(text, bigint, bigint, bigint) from public, anon, authenticated;
revoke all on function public.complete_passkey_registration(text, text, bigint, text[], text, bigint) from public, anon, authenticated;
grant execute on function public.consume_passkey_challenge(text, text) to service_role;
grant execute on function public.complete_passkey_login(text, bigint, bigint, bigint) to service_role;
grant execute on function public.complete_passkey_registration(text, text, bigint, text[], text, bigint) to service_role;

create or replace function public.set_passkey_enabled(p_enabled boolean)
returns void language plpgsql security invoker set search_path = '' as $$
begin
  update public.passkey_settings set enabled = p_enabled, generation = generation + 1 where id = true;
  delete from public.passkey_challenges;
end $$;
revoke all on function public.set_passkey_enabled(boolean) from public, anon, authenticated;
grant execute on function public.set_passkey_enabled(boolean) to service_role;

-- Global limits are deliberately shared across instances and fail closed.
create table if not exists public.passkey_rate_limits (
  bucket text primary key, window_start timestamptz not null, attempts integer not null
);
alter table public.passkey_rate_limits enable row level security;
revoke all on public.passkey_rate_limits from public, anon, authenticated;
grant all on public.passkey_rate_limits to service_role;
create or replace function public.check_passkey_rate_limit(p_bucket text)
returns boolean language plpgsql security invoker set search_path = '' as $$
declare v_attempts integer; v_limit integer;
begin
  if p_bucket not in ('login', 'access_key') then return false; end if;
  v_limit := case when p_bucket = 'login' then 60 else 10 end;
  insert into public.passkey_rate_limits as r (bucket, window_start, attempts)
  values (p_bucket, now(), 1)
  on conflict (bucket) do update set
    window_start = case when r.window_start <= now() - interval '1 minute' then now() else r.window_start end,
    attempts = case when r.window_start <= now() - interval '1 minute' then 1 else r.attempts + 1 end
  returning attempts into v_attempts;
  delete from public.passkey_challenges where expires_at <= now();
  return v_attempts <= v_limit;
end $$;
revoke all on function public.check_passkey_rate_limit(text) from public, anon, authenticated;
grant execute on function public.check_passkey_rate_limit(text) to service_role;
