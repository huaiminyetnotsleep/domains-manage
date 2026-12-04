alter table public.domains
  add column if not exists is_free boolean not null default true,
  add column if not exists currency text not null default 'CNY',
  add column if not exists purchase_price numeric(10,2),
  add column if not exists renewal_price numeric(10,2),
  add column if not exists auto_renewal boolean not null default false;

-- Postgres 不支持 ADD CONSTRAINT IF NOT EXISTS，用 DO 块守卫保证幂等（迁移脚本会重放历史迁移）
do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'domains_currency_check' and conrelid = 'public.domains'::regclass
  ) then
    alter table public.domains
      add constraint domains_currency_check
      check (currency = any (array['CNY', 'USD', 'EUR', 'JPY', 'GBP']::text[]));
  end if;
end $$;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'domains_paid_prices_required' and conrelid = 'public.domains'::regclass
  ) then
    alter table public.domains
      add constraint domains_paid_prices_required
      check (is_free or (purchase_price is not null and renewal_price is not null));
  end if;
end $$;
