-- Keep challenge cleanup compatible with safe-update policies requiring a WHERE clause.
-- browser_hash is NOT NULL, so all pending challenges are invalidated.
create or replace function public.set_passkey_enabled(p_enabled boolean)
returns void language plpgsql security invoker set search_path = '' as $$
begin
  update public.passkey_settings set enabled = p_enabled, generation = generation + 1 where id = true;
  delete from public.passkey_challenges where browser_hash is not null;
end $$;
revoke all on function public.set_passkey_enabled(boolean) from public, anon, authenticated;
grant execute on function public.set_passkey_enabled(boolean) to service_role;
