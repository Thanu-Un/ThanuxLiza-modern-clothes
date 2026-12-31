-- ============================================================================
-- ThanuXLiza Modern Clothes — Supabase PostgreSQL Schema
-- Security model:
--   1. Row Level Security (RLS) enabled on EVERY table.
--   2. Public (anon) can ONLY read active catalog items & public shop settings.
--   3. orders, order_items, and audit_logs have NO public policies — they are
--      accessed strictly by Next.js server APIs using SUPABASE_SERVICE_ROLE_KEY
--      after verifying Telegram WebApp initData (HMAC-SHA256) and admin role.
--   4. create_order_atomic() calculates prices, cost prices, delivery fees, and
--      decrements variant stock atomically inside one DB transaction (FOR UPDATE).
-- ============================================================================

create extension if not exists pgcrypto;

-- ----------------------------------------------------------------------------
-- 1. Shop Settings (singleton row id = 1)
-- ----------------------------------------------------------------------------
create table if not exists public.shop_settings (
  id smallint primary key default 1 check (id = 1),
  shop_name text not null default 'ThanuXLiza Modern Clothes',
  tagline_km text not null default 'ម៉ូដសម្លៀកបំពាក់ទាន់សម័យ',
  tagline_en text not null default 'Modern everyday apparel',
  khqr_image_url text,
  khqr_account_name text not null default 'THANUXLIZA STORE',
  khqr_account_number text not null default '000 123 456',
  khqr_bank_name text not null default 'ABA Bank (KHQR)',
  phnom_penh_delivery_usd numeric(10, 2) not null default 1.50 check (phnom_penh_delivery_usd >= 0),
  province_delivery_usd numeric(10, 2) not null default 2.50 check (province_delivery_usd >= 0),
  free_delivery_threshold_usd numeric(10, 2) not null default 40.00 check (free_delivery_threshold_usd >= 0),
  updated_at timestamptz not null default now()
);

insert into public.shop_settings (id)
values (1)
on conflict (id) do nothing;

-- ----------------------------------------------------------------------------
-- 2. Categories
-- ----------------------------------------------------------------------------
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name_km text not null,
  name_en text not null,
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- 3. Products
-- ----------------------------------------------------------------------------
create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  category_id uuid references public.categories(id) on delete set null,
  slug text not null unique,
  name_km text not null,
  name_en text not null,
  description_km text not null default '',
  description_en text not null default '',
  price_usd numeric(10, 2) not null check (price_usd >= 0),
  cost_price_usd numeric(10, 2) not null default 0 check (cost_price_usd >= 0),
  compare_at_price_usd numeric(10, 2) check (compare_at_price_usd is null or compare_at_price_usd >= 0),
  images text[] not null default '{}',
  -- JSON array: [{"code":"black","name_km":"ខ្មៅ","name_en":"Black","hex":"#18181b"}]
  colors jsonb not null default '[]'::jsonb,
  is_featured boolean not null default false,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_products_category on public.products(category_id);
create index if not exists idx_products_active on public.products(is_active, is_featured);

-- ----------------------------------------------------------------------------
-- 4. Product Variants (accurate stock per Size + Color)
-- ----------------------------------------------------------------------------
create table if not exists public.product_variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  size text not null,
  color_code text not null,
  sku text unique,
  stock integer not null default 0 check (stock >= 0),
  created_at timestamptz not null default now(),
  unique (product_id, size, color_code)
);

create index if not exists idx_variants_product on public.product_variants(product_id);

-- ----------------------------------------------------------------------------
-- 5. Orders
-- ----------------------------------------------------------------------------
create sequence if not exists public.order_number_seq start 1;

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_code text not null unique,
  telegram_user_id bigint not null,
  telegram_username text,
  customer_name text not null,
  phone text not null,
  province text not null,
  address text not null,
  note text,
  payment_method text not null check (payment_method in ('COD', 'KHQR')),
  payment_status text not null default 'unpaid'
    check (payment_status in ('unpaid', 'pending_verification', 'paid', 'refunded')),
  receipt_path text,
  subtotal_usd numeric(10, 2) not null check (subtotal_usd >= 0),
  delivery_fee_usd numeric(10, 2) not null check (delivery_fee_usd >= 0),
  total_usd numeric(10, 2) not null check (total_usd >= 0),
  status text not null default 'pending'
    check (status in ('pending', 'confirmed', 'delivering', 'done', 'cancelled')),
  stock_restored boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_orders_telegram_user on public.orders(telegram_user_id, created_at desc);
create index if not exists idx_orders_status on public.orders(status, created_at desc);
create index if not exists idx_orders_created_at on public.orders(created_at desc);

-- ----------------------------------------------------------------------------
-- 6. Order Items (snapshot of product price & cost price at purchase time)
-- ----------------------------------------------------------------------------
create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  variant_id uuid references public.product_variants(id) on delete set null,
  product_name_km text not null,
  product_name_en text not null,
  size text not null,
  color_code text not null,
  color_name text not null,
  unit_price_usd numeric(10, 2) not null check (unit_price_usd >= 0),
  unit_cost_usd numeric(10, 2) not null default 0 check (unit_cost_usd >= 0),
  qty integer not null check (qty > 0),
  line_total_usd numeric(10, 2) not null check (line_total_usd >= 0)
);

create index if not exists idx_order_items_order on public.order_items(order_id);

-- ----------------------------------------------------------------------------
-- 7. Audit Logs (track admin actions for security)
-- ----------------------------------------------------------------------------
create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_telegram_id bigint not null,
  action text not null,
  entity_type text not null,
  entity_id text not null,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_audit_logs_created on public.audit_logs(created_at desc);

-- ----------------------------------------------------------------------------
-- 8. Auto-update updated_at trigger
-- ----------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_products_updated_at on public.products;
create trigger trg_products_updated_at
  before update on public.products
  for each row execute function public.set_updated_at();

drop trigger if exists trg_orders_updated_at on public.orders;
create trigger trg_orders_updated_at
  before update on public.orders
  for each row execute function public.set_updated_at();

drop trigger if exists trg_shop_settings_updated_at on public.shop_settings;
create trigger trg_shop_settings_updated_at
  before update on public.shop_settings
  for each row execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 9. Atomic Order Creation RPC (server-side price calculation + stock lock)
--    Restrict EXECUTE strictly to service_role!
-- ----------------------------------------------------------------------------
create or replace function public.create_order_atomic(
  p_telegram_user_id bigint,
  p_telegram_username text,
  p_customer_name text,
  p_phone text,
  p_province text,
  p_address text,
  p_note text,
  p_payment_method text,
  p_items jsonb -- [{"variant_id":"uuid","qty":2}]
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_settings public.shop_settings%rowtype;
  v_item jsonb;
  v_variant public.product_variants%rowtype;
  v_product public.products%rowtype;
  v_qty integer;
  v_subtotal numeric(10, 2) := 0;
  v_delivery_fee numeric(10, 2) := 0;
  v_total numeric(10, 2) := 0;
  v_order_id uuid;
  v_order_code text;
  v_seq bigint;
  v_color_name text;
  v_line_total numeric(10, 2);
  v_order_row jsonb;
begin
  if p_items is null or jsonb_array_length(p_items) = 0 then
    raise exception 'EMPTY_CART';
  end if;

  if p_payment_method not in ('COD', 'KHQR') then
    raise exception 'INVALID_PAYMENT_METHOD';
  end if;

  select * into v_settings from public.shop_settings where id = 1;
  if not found then
    raise exception 'MISSING_SHOP_SETTINGS';
  end if;

  -- First pass: validate items, lock variant rows, calculate authoritative subtotal
  for v_item in select * from jsonb_array_elements(p_items)
  loop
    v_qty := (v_item->>'qty')::integer;
    if v_qty is null or v_qty <= 0 or v_qty > 50 then
      raise exception 'INVALID_QTY';
    end if;

    select * into v_variant
    from public.product_variants
    where id = (v_item->>'variant_id')::uuid
    for update;

    if not found then
      raise exception 'VARIANT_NOT_FOUND';
    end if;

    select * into v_product
    from public.products
    where id = v_variant.product_id and is_active = true;

    if not found then
      raise exception 'PRODUCT_UNAVAILABLE';
    end if;

    if v_variant.stock < v_qty then
      raise exception 'INSUFFICIENT_STOCK:%', v_product.name_en;
    end if;

    v_subtotal := v_subtotal + (v_product.price_usd * v_qty);
  end loop;

  -- Authoritative delivery fee calculation
  if v_settings.free_delivery_threshold_usd > 0 and v_subtotal >= v_settings.free_delivery_threshold_usd then
    v_delivery_fee := 0;
  elsif p_province = 'Phnom Penh' then
    v_delivery_fee := v_settings.phnom_penh_delivery_usd;
  else
    v_delivery_fee := v_settings.province_delivery_usd;
  end if;

  v_total := v_subtotal + v_delivery_fee;

  v_seq := nextval('public.order_number_seq');
  v_order_code := 'TXL-' || to_char(now() at time zone 'Asia/Phnom_Penh', 'YYYYMMDD') || '-' || lpad(v_seq::text, 4, '0');

  insert into public.orders (
    order_code, telegram_user_id, telegram_username,
    customer_name, phone, province, address, note,
    payment_method, payment_status,
    subtotal_usd, delivery_fee_usd, total_usd, status
  ) values (
    v_order_code, p_telegram_user_id, p_telegram_username,
    p_customer_name, p_phone, p_province, p_address, p_note,
    p_payment_method, 'unpaid',
    v_subtotal, v_delivery_fee, v_total, 'pending'
  )
  returning id into v_order_id;

  -- Second pass: decrement stock & snapshot order items
  for v_item in select * from jsonb_array_elements(p_items)
  loop
    v_qty := (v_item->>'qty')::integer;

    select * into v_variant
    from public.product_variants
    where id = (v_item->>'variant_id')::uuid;

    select * into v_product
    from public.products
    where id = v_variant.product_id;

    select coalesce(c->>'name_en', v_variant.color_code)
    into v_color_name
    from jsonb_array_elements(v_product.colors) as c
    where c->>'code' = v_variant.color_code
    limit 1;

    v_color_name := coalesce(v_color_name, v_variant.color_code);
    v_line_total := v_product.price_usd * v_qty;

    update public.product_variants
    set stock = stock - v_qty
    where id = v_variant.id;

    insert into public.order_items (
      order_id, product_id, variant_id,
      product_name_km, product_name_en,
      size, color_code, color_name,
      unit_price_usd, unit_cost_usd, qty, line_total_usd
    ) values (
      v_order_id, v_product.id, v_variant.id,
      v_product.name_km, v_product.name_en,
      v_variant.size, v_variant.color_code, v_color_name,
      v_product.price_usd, v_product.cost_price_usd, v_qty, v_line_total
    );
  end loop;

  select to_jsonb(o.*) || jsonb_build_object(
    'items',
    coalesce((select jsonb_agg(to_jsonb(oi.*)) from public.order_items oi where oi.order_id = o.id), '[]'::jsonb)
  )
  into v_order_row
  from public.orders o
  where o.id = v_order_id;

  return v_order_row;
end;
$$;

revoke all on function public.create_order_atomic from public, anon, authenticated;
grant execute on function public.create_order_atomic to service_role;

-- ----------------------------------------------------------------------------
-- 10. Restore Stock RPC (when cancelling an order)
-- ----------------------------------------------------------------------------
create or replace function public.restore_order_stock(p_order_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order public.orders%rowtype;
  v_item record;
begin
  select * into v_order from public.orders where id = p_order_id for update;
  if not found or v_order.stock_restored then
    return;
  end if;

  for v_item in
    select variant_id, qty from public.order_items
    where order_id = p_order_id and variant_id is not null
  loop
    update public.product_variants
    set stock = stock + v_item.qty
    where id = v_item.variant_id;
  end loop;

  update public.orders set stock_restored = true where id = p_order_id;
end;
$$;

revoke all on function public.restore_order_stock from public, anon, authenticated;
grant execute on function public.restore_order_stock to service_role;

-- ----------------------------------------------------------------------------
-- 11. Row Level Security (RLS)
-- ----------------------------------------------------------------------------
alter table public.shop_settings enable row level security;
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.product_variants enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.audit_logs enable row level security;

-- Public read-only catalog policies
drop policy if exists "Public can read shop settings" on public.shop_settings;
create policy "Public can read shop settings"
  on public.shop_settings for select
  using (true);

drop policy if exists "Public can read active categories" on public.categories;
create policy "Public can read active categories"
  on public.categories for select
  using (is_active = true);

drop policy if exists "Public can read active products" on public.products;
create policy "Public can read active products"
  on public.products for select
  using (is_active = true);

drop policy if exists "Public can read variants of active products" on public.product_variants;
create policy "Public can read variants of active products"
  on public.product_variants for select
  using (
    exists (
      select 1 from public.products p
      where p.id = product_variants.product_id and p.is_active = true
    )
  );

-- NOTE: Deliberately NO anon/authenticated policies for:
--   - public.orders
--   - public.order_items
--   - public.audit_logs
-- All reads/writes go through verified Next.js server routes (service_role).

-- ----------------------------------------------------------------------------
-- 12. Storage Buckets (products = public read, receipts = PRIVATE)
-- ----------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('products', 'products', true, 5242880, array['image/jpeg', 'image/png', 'image/webp']),
  ('receipts', 'receipts', false, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

drop policy if exists "Public read product images" on storage.objects;
create policy "Public read product images"
  on storage.objects for select
  using (bucket_id = 'products');
