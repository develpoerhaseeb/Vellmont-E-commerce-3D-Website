-- =============================================================================
-- VELLMONT: Categories & Products Migration (Safe & Idempotent)
-- Run this in Supabase -> SQL Editor -> New query -> Paste -> Run
-- Safe to re-run multiple times (no duplicate products, preserves existing stock/orders)
-- =============================================================================

-- 1) Safely add 'category' column to public.products if it does not already exist
alter table public.products add column if not exists category text not null default 'Formal';

-- 2) Safely add 'badge' column to public.products if it does not already exist
alter table public.products add column if not exists badge text;

-- 3) Re-categorize existing products to 'Formal' (preserves existing stock and orders)
update public.products
  set category = 'Formal'
  where name = 'Classic Oxford';

update public.products
  set category = 'Formal'
  where name = 'Cap Toe Derby';

update public.products
  set category = 'Formal',
      badge = coalesce(badge, 'LIMITED EDITION')
  where name = 'Gold Edition';

-- 4) Add new products safely (skips any product if it already exists by name)

-- --- FORMAL ---
insert into public.products (name, category, description, price, stock, image_url, sizes)
select 'Heritage Brogue', 'Formal', 'Wingtip brogue detailing, hand-burnished calfskin.', 22000, 8, 'images/shoes/heritage-brogue.jpg', array['40','41','42','43','44','45']
where not exists (select 1 from public.products where lower(name) = 'heritage brogue');

insert into public.products (name, category, description, price, stock, image_url, sizes)
select 'Monk Strap Noir', 'Formal', 'Double monk strap in deep black full-grain leather.', 23500, 6, 'images/shoes/monk-strap-noir.jpg', array['40','41','42','43','44','45']
where not exists (select 1 from public.products where lower(name) = 'monk strap noir');

insert into public.products (name, category, description, price, stock, image_url, sizes)
select 'Royal Tan Oxford', 'Formal', 'Tan patina oxford, made to age beautifully.', 25000, 3, 'images/shoes/royal-tan-oxford.jpg', array['40','41','42','43','44','45']
where not exists (select 1 from public.products where lower(name) = 'royal tan oxford');

-- --- LOAFERS ---
insert into public.products (name, category, description, price, stock, image_url, sizes)
select 'Penny Loafer', 'Loafers', 'Soft-structured loafer with hand-stitched moccasin toe.', 19500, 10, 'images/shoes/penny-loafer.jpg', array['40','41','42','43','44','45']
where not exists (select 1 from public.products where lower(name) = 'penny loafer');

insert into public.products (name, category, description, price, stock, image_url, sizes)
select 'Tassel Loafer', 'Loafers', 'Classic tassel detail on supple full-grain leather.', 20500, 7, 'images/shoes/tassel-loafer.jpg', array['40','41','42','43','44','45']
where not exists (select 1 from public.products where lower(name) = 'tassel loafer');

insert into public.products (name, category, description, price, stock, image_url, sizes)
select 'Suede Driver', 'Loafers', 'Featherlight suede driving loafer with flexible sole.', 18000, 9, 'images/shoes/suede-driver.jpg', array['40','41','42','43','44','45']
where not exists (select 1 from public.products where lower(name) = 'suede driver');

-- --- JOGGERS ---
insert into public.products (name, category, description, price, stock, image_url, sizes)
select 'Leather Runner', 'Joggers', 'Premium leather upper with cushioned all-day comfort.', 16500, 12, 'images/shoes/leather-runner.jpg', array['40','41','42','43','44','45']
where not exists (select 1 from public.products where lower(name) = 'leather runner');

insert into public.products (name, category, description, price, stock, image_url, sizes)
select 'Urban Jogger', 'Joggers', 'Sleek low-profile jogger for city streets.', 15000, 15, 'images/shoes/urban-jogger.jpg', array['40','41','42','43','44','45']
where not exists (select 1 from public.products where lower(name) = 'urban jogger');

insert into public.products (name, category, description, price, stock, image_url, sizes)
select 'Gold Trainer', 'Joggers', 'Minimal trainer with a subtle burnished gold accent.', 17500, 5, 'images/shoes/gold-trainer.jpg', array['40','41','42','43','44','45']
where not exists (select 1 from public.products where lower(name) = 'gold trainer');

-- --- BOOTS ---
insert into public.products (name, category, description, price, stock, image_url, sizes)
select 'Chelsea Boot', 'Boots', 'Elastic-gusset ankle boot with Goodyear-welted sole.', 26000, 4, 'images/shoes/chelsea-boot.jpg', array['40','41','42','43','44','45']
where not exists (select 1 from public.products where lower(name) = 'chelsea boot');

insert into public.products (name, category, description, price, stock, image_url, sizes)
select 'Suede Chukka', 'Boots', 'Premium suede desert boot, lightweight and breathable.', 20500, 9, 'images/shoes/suede-chukka.jpg', array['40','41','42','43','44','45']
where not exists (select 1 from public.products where lower(name) = 'suede chukka');

insert into public.products (name, category, description, price, stock, image_url, sizes)
select 'Combat Boot', 'Boots', 'Rugged leather boot with a refined luxury finish.', 27500, 6, 'images/shoes/combat-boot.jpg', array['40','41','42','43','44','45']
where not exists (select 1 from public.products where lower(name) = 'combat boot');
