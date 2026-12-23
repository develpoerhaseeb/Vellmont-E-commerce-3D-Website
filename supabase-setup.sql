-- =====================================================
--  VELLMONT: database setup (sirf EK baar chalana)
--  Supabase -> SQL Editor -> New query -> paste -> Run
-- =====================================================

-- 1) PRODUCTS: tumhara stock
create table public.products (
  id          bigint generated always as identity primary key,
  name        text    not null,
  description text    not null default '',
  price       numeric(10,2) not null check (price >= 0),
  stock       integer not null default 0 check (stock >= 0),
  image_url   text    not null default '',
  sizes       text[]  not null default array['40','41','42','43','44'],
  created_at  timestamptz not null default now()
);

-- 2) ORDERS: jo bande shoes kharidte hain
create table public.orders (
  id            bigint generated always as identity primary key,
  user_id       uuid default auth.uid() references auth.users(id) on delete set null,
  product_id    bigint references public.products(id) on delete set null,
  product_name  text    not null,
  size          text    not null,
  qty           integer not null check (qty > 0),
  unit_price    numeric(10,2) not null,
  total         numeric(10,2) not null,
  customer_name text    not null,
  phone         text    not null,
  address       text    not null,
  status        text    not null default 'pending',
  created_at    timestamptz not null default now()
);

-- 3) SECURITY: kaun kya kar sakta hai
alter table public.products enable row level security;
alter table public.orders   enable row level security;

-- products: har koi dekh sakta hai, badal sirf tum (dashboard se) sakte ho
create policy "products are public" on public.products
  for select using (true);

-- orders: banda sirf apne orders dekh sakta hai.
-- Order banane ka koi seedha raasta nahi, sirf neeche wale function se.
create policy "users see own orders" on public.orders
  for select using (auth.uid() = user_id);

-- 4) ORDER FUNCTION: stock check + stock kam + order save, sab ek saath
create or replace function public.place_order(
  p_product_id bigint,
  p_size       text,
  p_qty        integer,
  p_name       text,
  p_phone      text,
  p_address    text
) returns bigint
language plpgsql
security definer
set search_path = public
as $$
declare
  v_product  public.products%rowtype;
  v_order_id bigint;
begin
  if auth.uid() is null then
    raise exception 'Pehle sign in karein.';
  end if;
  if p_qty is null or p_qty < 1 then
    raise exception 'Quantity galat hai.';
  end if;
  if length(trim(coalesce(p_name,''))) = 0
     or length(trim(coalesce(p_phone,''))) = 0
     or length(trim(coalesce(p_address,''))) = 0 then
    raise exception 'Naam, phone aur address zaroori hain.';
  end if;

  -- product ko lock karo taake do log ek saath aakhri jooti na kharid sakein
  select * into v_product from public.products where id = p_product_id for update;
  if not found then
    raise exception 'Yeh product nahi mila.';
  end if;
  if not (p_size = any (v_product.sizes)) then
    raise exception 'Yeh size available nahi hai.';
  end if;
  if v_product.stock < p_qty then
    raise exception 'Stock kam hai: sirf % bacha hai.', v_product.stock;
  end if;

  update public.products set stock = stock - p_qty where id = p_product_id;

  insert into public.orders
    (user_id, product_id, product_name, size, qty, unit_price, total,
     customer_name, phone, address)
  values
    (auth.uid(), v_product.id, v_product.name, p_size, p_qty, v_product.price,
     v_product.price * p_qty, trim(p_name), trim(p_phone), trim(p_address))
  returning id into v_order_id;

  return v_order_id;
end;
$$;

revoke all on function public.place_order(bigint, text, integer, text, text, text) from public;
grant execute on function public.place_order(bigint, text, integer, text, text, text) to authenticated;

-- 5) NAMOONA PRODUCTS (baad mein Table Editor se badal/hata sakte ho)
insert into public.products (name, description, price, stock, image_url, sizes) values
  ('Classic Oxford', 'Hand-finished full-grain leather, leather sole.', 18500, 12, 'frames/f_0170.jpg', array['40','41','42','43','44']),
  ('Cap Toe Derby',  'Signature cap-toe stitching, Goodyear welted.',   21000,  5, 'frames/f_0100.jpg', array['40','41','42','43','44']),
  ('Gold Edition',   'Limited release with a burnished gold finish.',   24500,  3, 'frames/f_0230.jpg', array['41','42','43']);
