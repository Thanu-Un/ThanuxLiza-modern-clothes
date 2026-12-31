# ThanuXLiza Modern Clothes (Telegram Mini App)

ហាងលក់សម្លៀកបំពាក់ទាន់សម័យ **ThanuXLiza Modern Clothes** សាងសង់ដោយ **Next.js (App Router) + TypeScript + Tailwind CSS + Supabase + Telegram Mini App**។

## មុខងារសំខាន់ៗ (Features)
- **2 ភាសា:** ខ្មែរ / English (`km` / `en` switcher)
- **ទំព័រអតិថិជន:** Hero banner, Category filter, Search, ជ្រើសរើស **Color + Size** (ពិនិត្យស្តុកផ្ទាល់), Cart, Checkout, Order History
- **ការទូទាត់:** **COD** + **KHQR** (ផ្ញើរូបវិក្កយបត្របង់ប្រាក់ចូល Private Storage Bucket)
- **Admin Dashboard (`/admin`):** របាយការណ៍លក់ប្រចាំថ្ងៃ, ប្រាក់ចំណេញប៉ាន់ស្មាន, ទំនិញលក់ដាច់, ស្តុកជិតអស់, ទាញយក **Excel (CSV)**, ផ្ទៀងផ្ទាត់ KHQR receipt, ប្តូរស្ថានភាព Order, និងបន្ថែមទំនិញថ្មី
- **Telegram Bot Webhook (`/api/telegram/webhook`):**
  - `/start` — ប៊ូតុងបើក Mini App
  - `/myid` — មើល Telegram User ID & Chat ID របស់អ្នក
  - `/today` / `/report` — មើលរបាយការណ៍លក់ថ្ងៃនេះ (សម្រាប់តែ Admin)
- **Auto Daily Report:** Vercel Cron Job (`0 14 * * *` UTC = ម៉ោង **9:00 យប់** នៅកម្ពុជា)

---

## សុវត្ថិភាពដែលបានរៀបចំរួច (Built-in Security)
1. **Telegram `initData` HMAC-SHA256 verification** (`src/lib/telegram.ts`) + replay-attack `auth_date` check
2. **Server-side price & stock authority:** Frontend ផ្ញើតែ `variant_id` + `qty`; PostgreSQL RPC `create_order_atomic()` ចាក់សោជួរ (`FOR UPDATE`) គណនាតម្លៃ ថ្លៃដឹក និងកាត់ស្តុកក្នុង Transaction តែមួយ
3. **Supabase Row Level Security (RLS):** បើកលើគ្រប់តារាង — តារាង `orders`, `order_items`, `audit_logs` មិនឱ្យ Public អាន/កែផ្ទាល់ទេ
4. **Private Receipt Storage:** រូបវិក្កយបត្រ KHQR ទុកក្នុង bucket `receipts` (private) មើលបានតែតាម Signed URL រយៈពេល 15 នាទីនៅលើ Admin API + ពិនិត្យ Magic Bytes (JPG/PNG/WebP, ≤ 5MB)
5. **Admin allowlist:** ពិនិត្យ `ADMIN_TELEGRAM_IDS` នៅគ្រប់ Admin API route + Audit Log
6. **Webhook & Cron protection:** Constant-time verify `X-Telegram-Bot-Api-Secret-Token` និង `CRON_SECRET`
7. **CSV formula-injection protection** + UTF-8 BOM សម្រាប់បើកអក្សរខ្មែរក្នុង Excel
8. **HTTP Security Headers** + `frame-ancestors` កំណត់ឱ្យបើកបានតែក្នុង Telegram

---

## ជំហានដំឡើង & ប្រើប្រាស់

### 1. សាកល្បងលើកុំព្យូទ័រ (Demo Mode ភ្លាមៗ)
```bash
npm install
cp .env.example .env.local
npm run dev
```
បើក `http://localhost:3000` (Demo Mode ដំណើរការដោយស្វ័យប្រវត្តិពេលមិនទាន់ដាក់ Supabase keys)។

### 2. រៀបចំ Supabase Database
1. បង្កើត Project ថ្មីនៅ https://supabase.com (ជ្រើស Region **Singapore `ap-southeast-1`**)
2. ចូល **SQL Editor** → ដំណើរការ `supabase/schema.sql`
3. ដំណើរការ `supabase/seed.sql` (ដើម្បីបញ្ចូលទំនិញសាកល្បង 6 ម៉ូដ)
4. ចម្លង Keys ពី **Settings → API** ដាក់ចូល `.env.local` (និង Vercel Environment Variables):
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY` *(Server-only! កុំដាក់ `NEXT_PUBLIC_`)*
5. បង្ហោះរូប KHQR របស់ហាងទៅ Storage → ដាក់ URL ក្នុងតារាង `shop_settings` (`khqr_image_url`, `khqr_account_name`, `khqr_account_number`)

### 3. បង្កើត Telegram Bot & Deploy លើ Vercel
1. ក្នុង Telegram ចូល `@BotFather` → `/newbot` → រក្សាទុក `TELEGRAM_BOT_TOKEN`
2. Push កូដទៅ GitHub → Import ទៅ Vercel (Singapore region `sin1` មានស្រាប់ក្នុង `vercel.json`)
3. បញ្ចូល Environment Variables ទាំងអស់ក្នុង Vercel (ដាក់ `DEV_BYPASS_TELEGRAM_AUTH=false`)
4. ភ្ជាប់ Telegram Webhook (ប្តូរ `<TOKEN>`, `<DOMAIN>`, `<SECRET>`):
   ```bash
   curl "https://api.telegram.org/bot<TOKEN>/setWebhook?url=https://<DOMAIN>/api/telegram/webhook&secret_token=<SECRET>"
   ```
5. ផ្ញើ `/myid` ទៅ Bot របស់អ្នក → យក User ID ដាក់ក្នុង `ADMIN_TELEGRAM_IDS` (និង Group Chat ID ដាក់ក្នុង `ADMIN_TELEGRAM_CHAT_ID`)
6. ក្នុង `@BotFather` វាយ `/setmenubutton` → ជ្រើស Bot របស់អ្នក → ដាក់ URL HTTPS របស់ Vercel
