-- ============================================================================
-- ThanuXLiza Modern Clothes — Seed Data (Khmer & English)
-- Run AFTER supabase/schema.sql in the Supabase SQL Editor.
-- ============================================================================

insert into public.categories (slug, name_km, name_en, sort_order) values
  ('tops', 'អាវយឺត & អាវសាច់ក្រណាត់', 'Tops & Tees', 1),
  ('dresses', 'រ៉ូបទាន់សម័យ', 'Dresses', 2),
  ('bottoms', 'ខោជើងវែង & សំពត់', 'Bottoms', 3),
  ('outerwear', 'អាវក្រៅ & Blazer', 'Outerwear', 4)
on conflict (slug) do nothing;

do $$
declare
  v_tops uuid;
  v_dresses uuid;
  v_bottoms uuid;
  v_outer uuid;
  v_p1 uuid;
  v_p2 uuid;
  v_p3 uuid;
  v_p4 uuid;
  v_p5 uuid;
  v_p6 uuid;
begin
  select id into v_tops from public.categories where slug = 'tops';
  select id into v_dresses from public.categories where slug = 'dresses';
  select id into v_bottoms from public.categories where slug = 'bottoms';
  select id into v_outer from public.categories where slug = 'outerwear';

  insert into public.products (
    category_id, slug, name_km, name_en, description_km, description_en,
    price_usd, cost_price_usd, compare_at_price_usd, images, colors, is_featured
  ) values (
    v_tops, 'minimal-oversize-tee',
    'អាវយឺត Oversize កប្បាសសុទ្ធ', 'Heavyweight Oversize Cotton Tee',
    'សាច់កប្បាស 100% ក្រាស់ទន់ ត្រជាក់ សមសម្រាប់ពាក់រាល់ថ្ងៃ។',
    '100% combed heavyweight cotton with a relaxed dropped-shoulder drape for everyday wear.',
    14.00, 7.50, 18.00,
    array['https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=900&q=80'],
    '[{"code":"ivory","name_km":"សក្រែម","name_en":"Ivory","hex":"#f5f0e6"},{"code":"charcoal","name_km":"ខ្មៅធ្យូង","name_en":"Charcoal","hex":"#27272a"}]'::jsonb,
    true
  ) on conflict (slug) do nothing returning id into v_p1;

  insert into public.products (
    category_id, slug, name_km, name_en, description_km, description_en,
    price_usd, cost_price_usd, compare_at_price_usd, images, colors, is_featured
  ) values (
    v_dresses, 'linen-midi-wrap-dress',
    'រ៉ូបលីននីនវែងទាន់សម័យ', 'Soft Linen Midi Wrap Dress',
    'សាច់ក្រណាត់លីននីនស្រាល ត្រជាក់ ងាយពាក់ទៅដើរលេង ឬធ្វើការ។',
    'Breathable linen-blend midi silhouette designed with a flattering tie waist.',
    28.00, 15.00, 35.00,
    array['https://images.unsplash.com/photo-1595777457583-95e059d581b8?auto=format&fit=crop&w=900&q=80'],
    '[{"code":"sand","name_km":"ពណ៌ខ្សាច់","name_en":"Warm Sand","hex":"#d6c4ae"},{"code":"black","name_km":"ខ្មៅ","name_en":"Black","hex":"#18181b"}]'::jsonb,
    true
  ) on conflict (slug) do nothing returning id into v_p2;

  insert into public.products (
    category_id, slug, name_km, name_en, description_km, description_en,
    price_usd, cost_price_usd, compare_at_price_usd, images, colors, is_featured
  ) values (
    v_bottoms, 'tailored-wide-leg-trouser',
    'ខោជើងធំម៉ូដកូរ៉េ', 'Tailored Wide-Leg Trouser',
    'ខោចង្កេះខ្ពស់ សាច់រលោងមិនងាយជ្រួញ ជួយឱ្យមើលទៅខ្ពស់ស្អាត។',
    'High-waisted pleated wide-leg trousers in crease-resistant suiting fabric.',
    22.00, 11.50, null,
    array['https://images.unsplash.com/photo-1594633312681-425c7b97ccd1?auto=format&fit=crop&w=900&q=80'],
    '[{"code":"taupe","name_km":"ត្នោតខ្ចី","name_en":"Taupe","hex":"#a39081"},{"code":"black","name_km":"ខ្មៅ","name_en":"Black","hex":"#18181b"}]'::jsonb,
    true
  ) on conflict (slug) do nothing returning id into v_p3;

  insert into public.products (
    category_id, slug, name_km, name_en, description_km, description_en,
    price_usd, cost_price_usd, compare_at_price_usd, images, colors, is_featured
  ) values (
    v_outer, 'relaxed-studio-blazer',
    'អាវ Blazer ម៉ូដទាន់សម័យ', 'Relaxed Studio Blazer',
    'អាវក្រៅទម្រង់ស្អាត មានទ្រនាប់ខាងក្នុងទន់ សមសម្រាប់ពាក់ធ្វើការ និងកម្មវិធី។',
    'Single-breasted studio blazer with soft lining and effortless structured shoulders.',
    34.00, 18.00, 42.00,
    array['https://images.unsplash.com/photo-1591047139829-d91aecb6caea?auto=format&fit=crop&w=900&q=80'],
    '[{"code":"espresso","name_km":"ត្នោតចាស់","name_en":"Espresso","hex":"#4a3728"},{"code":"stone","name_km":"ប្រផេះស្រាល","name_en":"Stone","hex":"#c7c2bc"}]'::jsonb,
    true
  ) on conflict (slug) do nothing returning id into v_p4;

  insert into public.products (
    category_id, slug, name_km, name_en, description_km, description_en,
    price_usd, cost_price_usd, compare_at_price_usd, images, colors, is_featured
  ) values (
    v_tops, 'ribbed-knit-cardigan-top',
    'អាវយឺតសាច់ចាក់ដៃខ្លី', 'Ribbed Knit Short-Sleeve Top',
    'សាច់ចាក់ទន់ល្មើយ រឹបរាងស្អាត សមសម្រាប់ Match ជាមួយខោចង្កេះខ្ពស់។',
    'Fine-gauge ribbed knit top with subtle texture and clean minimal neckline.',
    16.50, 8.50, null,
    array['https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=900&q=80'],
    '[{"code":"cream","name_km":"ក្រែម","name_en":"Cream","hex":"#f0e9df"},{"code":"sage","name_km":"បៃតងស្រាល","name_en":"Sage","hex":"#8ea08d"}]'::jsonb,
    false
  ) on conflict (slug) do nothing returning id into v_p5;

  insert into public.products (
    category_id, slug, name_km, name_en, description_km, description_en,
    price_usd, cost_price_usd, compare_at_price_usd, images, colors, is_featured
  ) values (
    v_bottoms, 'satin-slip-midi-skirt',
    'សំពត់វែងសាច់សាទែន', 'Bias-Cut Satin Midi Skirt',
    'សាច់សាទែនរលោងភ្លឺតិចៗ មានចលនាស្រស់ស្អាតពេលដើរ។',
    'Smooth bias-cut satin skirt with concealed elastic waistband.',
    19.00, 9.50, 24.00,
    array['https://images.unsplash.com/photo-1583496661160-fb5886a0aaaa?auto=format&fit=crop&w=900&q=80'],
    '[{"code":"champagne","name_km":"មាសស្រាល","name_en":"Champagne","hex":"#e3d3b8"},{"code":"black","name_km":"ខ្មៅ","name_en":"Black","hex":"#18181b"}]'::jsonb,
    false
  ) on conflict (slug) do nothing returning id into v_p6;

  -- Variants
  if v_p1 is not null then
    insert into public.product_variants (product_id, size, color_code, sku, stock) values
      (v_p1, 'S', 'ivory', 'TXL-TEE-IV-S', 12),
      (v_p1, 'M', 'ivory', 'TXL-TEE-IV-M', 15),
      (v_p1, 'L', 'ivory', 'TXL-TEE-IV-L', 10),
      (v_p1, 'XL', 'ivory', 'TXL-TEE-IV-XL', 6),
      (v_p1, 'S', 'charcoal', 'TXL-TEE-CH-S', 8),
      (v_p1, 'M', 'charcoal', 'TXL-TEE-CH-M', 14),
      (v_p1, 'L', 'charcoal', 'TXL-TEE-CH-L', 3);
  end if;

  if v_p2 is not null then
    insert into public.product_variants (product_id, size, color_code, sku, stock) values
      (v_p2, 'S', 'sand', 'TXL-DRS-SD-S', 7),
      (v_p2, 'M', 'sand', 'TXL-DRS-SD-M', 10),
      (v_p2, 'L', 'sand', 'TXL-DRS-SD-L', 5),
      (v_p2, 'S', 'black', 'TXL-DRS-BK-S', 4),
      (v_p2, 'M', 'black', 'TXL-DRS-BK-M', 8);
  end if;

  if v_p3 is not null then
    insert into public.product_variants (product_id, size, color_code, sku, stock) values
      (v_p3, 'S', 'taupe', 'TXL-TRS-TP-S', 9),
      (v_p3, 'M', 'taupe', 'TXL-TRS-TP-M', 11),
      (v_p3, 'L', 'taupe', 'TXL-TRS-TP-L', 2),
      (v_p3, 'M', 'black', 'TXL-TRS-BK-M', 10),
      (v_p3, 'L', 'black', 'TXL-TRS-BK-L', 6);
  end if;

  if v_p4 is not null then
    insert into public.product_variants (product_id, size, color_code, sku, stock) values
      (v_p4, 'S', 'espresso', 'TXL-BLZ-ES-S', 4),
      (v_p4, 'M', 'espresso', 'TXL-BLZ-ES-M', 6),
      (v_p4, 'L', 'espresso', 'TXL-BLZ-ES-L', 3),
      (v_p4, 'M', 'stone', 'TXL-BLZ-ST-M', 5);
  end if;

  if v_p5 is not null then
    insert into public.product_variants (product_id, size, color_code, sku, stock) values
      (v_p5, 'S', 'cream', 'TXL-KNT-CR-S', 10),
      (v_p5, 'M', 'cream', 'TXL-KNT-CR-M', 12),
      (v_p5, 'S', 'sage', 'TXL-KNT-SG-S', 7),
      (v_p5, 'M', 'sage', 'TXL-KNT-SG-M', 9);
  end if;

  if v_p6 is not null then
    insert into public.product_variants (product_id, size, color_code, sku, stock) values
      (v_p6, 'S', 'champagne', 'TXL-SKT-CP-S', 6),
      (v_p6, 'M', 'champagne', 'TXL-SKT-CP-M', 8),
      (v_p6, 'M', 'black', 'TXL-SKT-BK-M', 5),
      (v_p6, 'L', 'black', 'TXL-SKT-BK-L', 4);
  end if;
end $$;
