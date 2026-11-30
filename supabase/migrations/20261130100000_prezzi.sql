-- Prezzi dei prodotti e sconti, gestiti dall'admin nel backoffice.
-- I prezzi sono pubblici (il sito li mostra a tutti); li cambia solo un admin con 2FA.
-- Importi in centesimi di euro. Le altre valute arriveranno dopo l'MVP.

create table public.product_prices (
  id text primary key check (id ~ '^[a-z_]+(:[a-z]+)?$'),   -- es. "invitation:complete", "save_the_date"
  product public.product_kind not null,
  tier public.invitation_tier,
  currency text not null default 'EUR' check (currency = 'EUR'),
  list_price_cents integer not null check (list_price_cents between 100 and 100000),
  sale_price_cents integer check (sale_price_cents between 0 and 100000),
  sale_label text check (char_length(sale_label) <= 40),
  sale_starts_at timestamptz,
  sale_ends_at timestamptz,
  sort_order integer not null default 0,
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles (id) on delete set null,
  constraint product_prices_sale_lower check (sale_price_cents is null or sale_price_cents < list_price_cents),
  constraint product_prices_sale_dates check (sale_starts_at is null or sale_ends_at is null or sale_starts_at < sale_ends_at),
  constraint product_prices_tier check ((product = 'invitation') = (tier is not null)),
  constraint product_prices_unique unique (product, tier)
);

create trigger product_prices_updated_at before update on public.product_prices
  for each row execute function private.set_updated_at();

-- Ogni cambio di prezzo finisce nel registro, con il prima e il dopo.
create function private.product_prices_audit() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  new.updated_by := (select auth.uid());
  perform private.audit('price.updated', 'product_prices', new.id, jsonb_build_object(
    'before', jsonb_build_object('list', old.list_price_cents, 'sale', old.sale_price_cents, 'label', old.sale_label, 'from', old.sale_starts_at, 'to', old.sale_ends_at),
    'after', jsonb_build_object('list', new.list_price_cents, 'sale', new.sale_price_cents, 'label', new.sale_label, 'from', new.sale_starts_at, 'to', new.sale_ends_at)));
  return new;
end;
$$;
create trigger product_prices_audit before update on public.product_prices
  for each row execute function private.product_prices_audit();

alter table public.product_prices enable row level security;
revoke all on public.product_prices from anon, authenticated;
grant select on public.product_prices to anon, authenticated;
grant update (list_price_cents, sale_price_cents, sale_label, sale_starts_at, sale_ends_at) on public.product_prices to authenticated;

create policy "prezzi: li vedono tutti"
  on public.product_prices for select to anon, authenticated using (true);
create policy "prezzi: li cambia un admin verificato"
  on public.product_prices for update to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));

-- Prezzi di partenza (CLAUDE.md). Il Proposal arriva dopo l'MVP.
insert into public.product_prices (id, product, tier, list_price_cents, sort_order) values
  ('invitation:essential', 'invitation', 'essential', 5900, 1),
  ('invitation:complete', 'invitation', 'complete', 11900, 2),
  ('save_the_date', 'save_the_date', null, 3900, 3),
  ('save_the_date_popup', 'save_the_date_popup', null, 5900, 4),
  ('proposal', 'proposal', null, 2900, 5);
