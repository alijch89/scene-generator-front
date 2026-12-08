# فرانت‌اند شهرزاد قصه‌گو

رابط فارسی و راست‌به‌چپ سامانه «شهرزاد قصه‌گو»؛ یک اپلیکیشن Next.js 16 برای ساخت قصه و ویدیوی شخصی‌سازی‌شده برای کودکان. این پروژه سایت عمومی، حساب والدین، فرایند ساخت و پرداخت قصه و پنل عملیاتی مدیران را در یک App Router ارائه می‌کند و داده‌ها را از REST API نسخه‌بندی‌شده (`/api/v1`) پروژه بک‌اند می‌گیرد.

مستندات API، پایگاه داده، صف Redis/BullMQ و سرویس تولید در [README بک‌اند](../scene-generator-back/README.md) قرار دارد. اجرای کانتینری کل سامانه نیز با `docker-compose.yml` ریشه repository انجام می‌شود.

## امکانات

### سایت عمومی و حساب کاربری

- صفحه اصلی، معرفی ویژگی‌ها، نحوه کار، قیمت‌ها، پرسش‌های متداول و تماس
- صفحات شرایط استفاده و حریم خصوصی
- ثبت‌نام والد با شماره موبایل، گذرواژه و نام اختیاری
- ورود با شماره موبایل و گذرواژه و انتخاب «مرا به خاطر بسپار» (نشست ماندگار یا نشست کوتاه‌عمر مرورگر)
- تغییر اجباری گذرواژه پس از بازنشانی توسط مدیر یا اولین ورود مدیر تازه‌ساخته‌شده
- حالت روشن/تیره، طراحی واکنش‌گرا و رابط RTL فارسی با فونت‌های self-hosted

### پنل والدین

- داشبورد خانوادگی و ادامه خواندن آخرین قصه
- ساخت و مدیریت پرونده کودکان ۳ تا ۱۲ سال
- ثبت علایق، تصویر خصوصی کودک و تنظیمات پیش‌فرض قصه
- ویزارد ساخت قصه با موضوع اخلاقی یا ایده دلخواه، لحن، طول، سبک تصویر و صدای راوی
- افزودن حداکثر چهار شخصیت جانبی و استفاده دوباره از شخصیت‌های ذخیره‌شده
- شروع صریح پرداخت از طریق `POST` و هدایت امن به درگاه پرداخت (زرین‌پال / درگاه پیکربندی‌شده)
- نمایش زنده و مرحله‌ای پیشرفت ساخت (از طریق SSE با fallback): شناخت شخصیت، نوشتن، تصویرسازی، روایت و صحافی
- کتابخانه قصه‌ها با جست‌وجو و فیلتر، علاقه‌مندی‌ها و ادامه خواندن
- خواندن صفحه‌ای قصه، پخش و دانلود ویدیوی خصوصی
- صورت‌حساب، جزئیات تراکنش و نسخه چاپی فاکتور
- اعلان‌ها، تنظیمات حساب، نشست‌های فعال، خروج از دستگاه‌ها و خروج از همه دستگاه‌ها
- دریافت خروجی JSON از داده‌های حساب یا هر کودک و حذف حساب با تأیید گذرواژه (تا ۱۲۸ نویسه)

### پنل مدیریت

- داشبورد شاخص‌های عملیاتی، گزارش‌ها و خروجی CSV
- مدیریت و مشاهده کاربران و پرونده‌های کودکان
- پنل کشویی ساخت `Admin` روی `/admin/users` (فقط برای `SuperAdmin`)، تعلیق/فعال‌سازی کاربران و مدیران (`SuperAdmin` برای `Admin` و والد، `Admin` فقط برای والد) و بازنشانی گذرواژه
- مشاهده قصه‌ها، صف تولید، جزئیات jobها، سابقهٔ تماس‌های API تولید و اجرای دوباره قصه ناموفق
- بازبینی محتوای علامت‌گذاری‌شده (متن قصه، عکس کودک و عکس شخصیت‌های جانبی) و ثبت تصمیم مدیر
- گزارش مصرف مراحل تولید، پرداخت‌ها و وضعیت سفارش‌ها
- گزارش رخدادهای حسابرسی (همراه خروجی XLSX) و تنظیمات ظرفیت، ایمنی محتوا و نگه‌داری داده (ویرایش محدود به `SuperAdmin` و کف ۹۰ روزه برای نگه‌داری گزارش ممیزی)

## فناوری‌ها

| بخش | فناوری |
| --- | --- |
| چارچوب | Next.js 16.4، App Router و React 19.2 |
| زبان | TypeScript 5 با حالت strict |
| استایل | Tailwind CSS 4، CSS variables و فونت‌های محلی (`public/fonts`) |
| رابط | Radix Direction، Lucide و کامپوننت‌های داخلی |
| امنیت | CSP مبتنی بر nonce به ازای هر درخواست در `proxy.ts` (بدون `'unsafe-inline'` در `script-src` تولیدی)، هدر `x-csrf-protection` و توکن داخلی `INTERNAL_API_TOKEN` |
| تست | Jest، React Testing Library و Playwright (مجزا برای عمومی و احراز هویت‌شده) |
| استقرار | خروجی Next.js Standalone و Docker چندمرحله‌ای بر پایه Node.js 22 Alpine |

حداقل نسخه Node.js موردنیاز Next.js فعلی `20.9.0` است؛ Node.js 22 پیشنهاد می‌شود و با Dockerfile پروژه یکسان است.

## معماری

```mermaid
flowchart LR
    Browser[مرورگر] -->|صفحات و تعاملات| Next[Next.js App Router]
    Next -->|Server Components / DAL + INTERNAL_API_TOKEN| API[NestJS REST API /api/v1]
    Browser -->|درخواست‌های Client + x-csrf-protection + SSE| API
    API --> DB[(PostgreSQL: shahrzad & shahrzad_audit)]
    API --> Redis[(Redis / BullMQ / PubSub)]
    API --> S3[(RustFS / S3)]
    API --> Generator[سرویس ساخت قصه]
```

- مسیرهای `app/(public)` بدون ورود، `app/(auth)` مخصوص ورود، ثبت‌نام و تغییر اجباری گذرواژه، `app/(app)` مخصوص والد و `app/(admin)` مخصوص مدیر هستند. Route Groupها در URL ظاهر نمی‌شوند.
- صفحات و layoutها تا جای ممکن Server Component هستند. فرم‌ها، dialogها، کشوها و رفتارهای تعاملی Client Component باقی مانده‌اند.
- `lib/api.ts` کلاینت مشترک fetch است. درخواست‌ها `credentials: include` و `cache: no-store` دارند، در درخواست‌های تغییردهنده هدر `x-csrf-protection: 1` ارسال می‌کنند و در اجرای سمت سرور هدرهای `x-internal-token` و `x-client-ip` را (در صورت تنظیم `INTERNAL_API_TOKEN`) اضافه می‌کنند.
- در مرورگر از `NEXT_PUBLIC_API_URL` و در اجرای سمت سرور، در صورت تنظیم، از `INTERNAL_API_URL` استفاده می‌شود. این تفکیک برای شبکه داخلی Docker مهم است.
- `proxy.ts` برای هر درخواست یک CSP nonce تصادفی می‌سازد، کوکی‌های نشست را هنگام `reason=expired` فقط با بررسی `Sec-Fetch-Site` پاک می‌کند و هدایت سریع و خوش‌بینانه انجام می‌دهد. کنترل معتبر نشست و نقش همیشه در `lib/dal.ts` با `GET /api/v1/auth/me` و در نهایت در Guardهای بک‌اند انجام می‌شود.
- state manager سراسری در پروژه وجود ندارد؛ داده‌های سروری هنگام render دریافت می‌شوند و state فرم‌ها و تعاملات به‌صورت محلی مدیریت می‌شود.

## ساختار پروژه

```text
scene-generator-front/
├── app/
│   ├── (public)/          # سایت معرفی
│   ├── (auth)/            # ورود، ثبت‌نام و تغییر اجباری گذرواژه
│   ├── (app)/             # پنل والدین
│   └── (admin)/           # پنل مدیریت
├── components/
│   ├── public/            # اجزای سایت عمومی
│   ├── app/               # اجزای پنل والدین
│   └── admin/             # اجزای پنل مدیریت (از جمله CreateAdminDrawer)
├── lib/                   # API client، Server Actions، DAL، CSP، typeها و helperها
├── public/                # فونت‌های self-hosted، لوگو و تصاویر موضوع‌های قصه
├── proxy.ts               # CSP nonce به ازای درخواست و هدایت اولیه بر اساس نشست/نقش
├── next.config.ts         # standalone output و auth interrupts
├── Dockerfile
├── playwright.config.ts       # مجموعه تست مرورگر عمومی
└── playwright.auth.config.ts  # مجموعه تست مرورگر احراز هویت‌شده
```

## اجرای سریع کل سامانه با Docker Compose

فایل Compose در ریشه repository قرار دارد و PostgreSQL، Redis، RustFS، migration/seed، بک‌اند و فرانت‌اند را با ترتیب درست اجرا می‌کند:

```bash
cd ..
cp .env.example .env
# secretها، INTERNAL_API_TOKEN و اطلاعات مدیر را در .env تغییر دهید
docker compose up --build -d
docker compose ps
```

سپس فرانت در `http://localhost:3000` و API در `http://localhost:3001/api/v1` (و Swagger در حالت غیرتولیدی در `http://localhost:3001/api/docs`) در دسترس است.

```bash
# مشاهده لاگ برنامه‌ها
docker compose logs -f frontend backend migrate

# توقف stack با حفظ داده‌های PostgreSQL، Redis و RustFS
docker compose down
```

سرویس one-shot به نام `migrate` قبل از بک‌اند migrationهای دیتابیس اصلی و ممیزی و seed تنظیمات، نقش‌ها و SuperAdmin را اجرا می‌کند. تغییر متغیرهای `NEXT_PUBLIC_*` به rebuild فرانت نیاز دارد:

```bash
docker compose up --build -d frontend
```

## راه‌اندازی محلی بدون کانتینری‌کردن فرانت

پیش‌نیازها:

- Node.js `>= 20.9.0`؛ نسخه 22 پیشنهاد می‌شود
- npm
- بک‌اند در دسترس روی پورت 3001 یا URL تنظیم‌شده

ابتدا بک‌اند و dependencyهای آن را طبق [README بک‌اند](../scene-generator-back/README.md) اجرا کنید. سپس:

```bash
cd scene-generator-front
cp .env.local.example .env.local   # در صورت وجود، یا ساخت .env.local با متغیرهای جدول زیر
npm ci
npm run dev
```

برنامه در `http://localhost:3000` در دسترس است. API پیش‌فرض نیز باید در `http://localhost:3001/api/v1` پاسخ بدهد.

برای اجرای build تولیدی بدون Docker:

```bash
npm run build
npm run start
```

## متغیرهای محیطی

متغیرهای `NEXT_PUBLIC_*` هنگام build داخل bundle مرورگر قرار می‌گیرند و نباید حاوی secret باشند. متغیرهای سمت سرور فقط در زمان اجرا توسط Node خوانده می‌شوند.

| متغیر | زمان مصرف | توضیح | مقدار محلی پیشنهادی |
| --- | --- | --- | --- |
| `NEXT_PUBLIC_API_URL` | build و مرورگر | آدرس عمومی REST API با پیشوند `/api/v1` | `http://localhost:3001/api/v1` |
| `INTERNAL_API_URL` | runtime سمت سرور | آدرس داخلی API برای Server Componentها و Server Actionها؛ در Compose برابر `http://backend:3001/api/v1` | همان API یا نام سرویس Docker |
| `INTERNAL_API_TOKEN` | runtime سمت سرور | راز مشترک با بک‌اند (حداقل ۳۲ نویسه در production) برای اثبات تماس‌های داخلی سرور Next.js و ارسال IP واقعی کاربر (`x-client-ip`) | همسان با `INTERNAL_API_TOKEN` بک‌اند |
| `NEXT_PUBLIC_SITE_URL` | build و runtime | مبدأ عمومی سایت برای لینک اشتراک‌گذاری و اعتبارسنجی مبدأ Server Actionها | آدرس سایت (مثلاً `http://localhost:3000`) |

متغیرهای مخصوص تست مرورگر (Playwright):

| متغیر | توضیح |
| --- | --- |
| `FRONTEND_E2E_BASE_URL` | استفاده از یک فرانت‌اند از قبل اجراشده به‌جای سرور ایزولهٔ `playwright.serve.mjs` |
| `E2E_PORT` | پورت سرور ایزولهٔ Playwright (پیش‌فرض `3101` با خروجی `.next-e2e`) |
| `E2E_API_URL` | آدرس API تست برای مجموعهٔ `npm run e2e:auth` (پیش‌فرض `http://127.0.0.1:3001/api/v1`) |
| `E2E_INTERNAL_API_TOKEN` | توکن داخلی ارسالی به API تست در مجموعهٔ `npm run e2e:auth` |
| `PLAYWRIGHT_CHROMIUM_PATH` | مسیر Chromium/Chrome سیستم؛ پیش‌فرض `/usr/bin/google-chrome` |
| `CI` | فعال‌کردن تنظیمات retry، worker و reporter مناسب CI |

## ورود و احراز هویت

این پروژه JWT را در `localStorage` نگه نمی‌دارد. احراز هویت مبتنی بر نشست پایدار و کوکی بک‌اند است:

1. ثبت‌نام با `POST /api/v1/auth/register` یا ورود با `POST /api/v1/auth/login` انجام می‌شود.
2. بک‌اند یک نشست پایدار می‌سازد و کوکی `HttpOnly` به نام `sid` را تنظیم می‌کند.
3. گزینه «مرا به خاطر بسپار» (`remember`) واقعی است: در صورت انتخاب‌نکردن، کوکی بدون `Max-Age` (نشست موقت مرورگر) و با عمر سمت سرور حداکثر ۱۲ ساعت صادر می‌شود؛ در غیر این صورت مطابق `SESSION_TTL_DAYS` ماندگار است.
4. کوکی قابل‌خواندن `role` فقط برای redirect سریع `proxy.ts` است و مبنای مجوزدهی نیست.
5. layout والد یا مدیر از DAL، endpoint `GET /api/v1/auth/me` را با کوکی جاری صدا می‌زند.
6. `requireParent` فقط نقش `User` و `requireAdmin` نقش‌های `Admin` یا `SuperAdmin` را می‌پذیرد.
7. بک‌اند روی همه endpointهای محافظت‌شده دوباره نشست، وضعیت حساب، اجبار تغییر گذرواژه و نقش را کنترل می‌کند.

ثبت‌نام بلافاصله یک حساب `User` (با `phoneVerified: false` تا پیاده‌سازی OTP) و نشست فعال می‌سازد. بازیابی خودکار گذرواژه وجود ندارد؛ مدیر گذرواژه موقت تعیین می‌کند (و مدیر جدید ساخته‌شده توسط `SuperAdmin` نیز با `mustChangePassword: true` ساخته می‌شود)، همه نشست‌های قبلی بسته می‌شوند و کاربر تا تغییر آن فقط به صفحه `/change-password` دسترسی دارد.

> در production، frontend و API باید روی HTTPS و یک site سازگار با سیاست کوکی مستقر شوند و `INTERNAL_API_TOKEN` در هر دو سرویس مقدار یکسان داشته باشد.

## اسکریپت‌ها

| دستور | کاربرد |
| --- | --- |
| `npm run dev` | اجرای development server |
| `npm run build` | build با Webpack و تولید `.next/standalone` |
| `npm run start` | اجرای build تولیدی |
| `npm run lint` | اجرای ESLint |
| `npm run typecheck` | بررسی TypeScript بدون تولید فایل |
| `npm test` / `npm run test:unit` | اجرای تست‌های unit با Jest |
| `npm run test:integration` | اجرای تست‌های `*.integration.spec.*` |
| `npm run test:coverage` | اجرای Jest با گزارش coverage |
| `npm run e2e` یا `npm run test:e2e` | اجرای تست‌های مرورگر عمومی (`*.e2e.spec.ts` بدون نیاز به بک‌اند) |
| `npm run e2e:auth` | اجرای تست‌های مرورگر احراز هویت‌شده (`*.auth.e2e.spec.ts`) علیه API و دیتابیس تست واقعی |
| `npm run gate` | اجرای کامل `typecheck`، `lint`، `test:unit`، `test:integration`، `e2e` و `e2e:auth` |

## تست

```bash
npm run typecheck
npm run lint
npm run test:unit
npm run test:integration
npm run e2e
```

Playwright به‌صورت خودکار یک build تولیدی ایزوله در `.next-e2e` ساخته و آن را روی `127.0.0.1:3101` اجرا می‌کند (بدون تداخل با `next dev` روی پورت 3000 و بدون استفاده مجدد از سرور قدیمی). تست‌های عمومی (`npm run e2e`) شامل بررسی CSP تولیدی بدون `'unsafe-inline'` نیز هستند و بدون بک‌اند اجرا می‌شوند.

برای مجموعهٔ احراز هویت‌شده (`e2e:auth`)، ابتدا بک‌اند و استک تست ایزوله را بالا بیاورید و سپس اجرا کنید:

```bash
E2E_API_URL=http://127.0.0.1:3001/api/v1 E2E_INTERNAL_API_TOKEN=<test-token> npm run e2e:auth
```

## Dockerfile فرانت‌اند

Dockerfile چندمرحله‌ای است: نصب dependencyها با `npm ci`، ساخت نسخه تولیدی (`next build --webpack`) و تصویر runtime سبک بر پایه Node 22 Alpine که `server.js` خروجی standalone را با کاربر غیرریشه `node` روی پورت 3000 اجرا می‌کند.

فونت‌های `Vazirmatn` و `Baloo Bhaijaan 2` در `public/fonts/` قرار دارند و با `@font-face` در `app/globals.css` بارگذاری می‌شوند؛ بنابراین build فرانت هیچ وابستگی شبکه‌ای به Google Fonts ندارد.

متغیرهای `NEXT_PUBLIC_*` هنگام build داخل bundle قرار می‌گیرند؛ تغییر آن‌ها فقط در `docker run` اثری روی کد مرورگر ندارد و نیازمند build دوباره است.

```bash
docker build \
  --build-arg NEXT_PUBLIC_API_URL=http://localhost:3001/api/v1 \
  -t shahrzad-front .

docker run --rm \
  --add-host=host.docker.internal:host-gateway \
  -p 3000:3000 \
  -e INTERNAL_API_URL=http://host.docker.internal:3001/api/v1 \
  -e INTERNAL_API_TOKEN=<shared-secret> \
  shahrzad-front
```

اگر API هم در همان Docker network اجرا شود، `INTERNAL_API_URL` را روی `http://backend:3001/api/v1` بگذارید. در هر دو حالت `NEXT_PUBLIC_API_URL` باید آدرسی باشد که مرورگر کاربر بتواند باز کند.

## نکات توسعه و عیب‌یابی

- خطای CORS یا عدم ماندگاری ورود: `WEB_ORIGIN` بک‌اند باید دقیقاً origin فرانت باشد و درخواست‌ها با credentials ارسال شوند.
- redirect پی‌درپی به ورود: در DevTools وجود کوکی `sid` را بررسی کنید و مطمئن شوید `INTERNAL_API_URL` و `INTERNAL_API_TOKEN` از داخل پردازش Next به API می‌رسند.
- صفحه در حال ساخت بدون پیشرفت زنده: اتصال SSE به `/api/v1/stories/:id/progress/stream` و تنظیم `proxy_buffering off` در Nginx برای مسیرهای استریم را بررسی کنید؛ در صورت قطع SSE صفحه به polling بازمی‌گردد.
- تصویر یا ویدیو باز نمی‌شود: رسانه‌ها خصوصی‌اند و از endpointهای `/api/v1/...` با کنترل مالکیت stream می‌شوند؛ دسترسی مستقیم به bucket مسیر اصلی برنامه نیست.
