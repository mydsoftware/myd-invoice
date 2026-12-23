# MYD Invoice — طراحی فنی تفصیلی فاز یک

- شناسه ایده: IDEA-0046
- وضعیت: طراحی فنی فاز یک تکمیل‌شده
- دامنه: معماری، مدل داده، قواعد دامنه، API، امنیت، Excel، تست و استقرار
- اصل مهم: این سند قرارداد طراحی نسخه اول است؛ جزئیات وابسته به قوانین مالیاتی یا تصمیم‌های تجاریِ هنوز تأییدنشده، صریحاً قابل پیکربندی/بازبینی باقی می‌مانند.

## 1. تصمیم‌های معماری

### 1.1 سبک و شکل استقرار
**Modular Monolith** با یک backend و یک پایگاه داده منطقی، اما با ماژول‌های دامنه‌ای مستقل. هر ماژول مالک مدل‌ها، سرویس‌های کاربردی و رویدادهای دامنه خودش است. ارتباط بین ماژول‌ها از طریق interface/service contract و رویدادهای داخلی انجام می‌شود؛ دسترسی مستقیم به جدول یا منطق داخلی ماژول دیگر ممنوع است.

در نسخه اول microservice، message broker و distributed transaction نداریم. جداسازی سرویس فقط با شواهد عملیاتی مانند مقیاس مستقل، نیاز استقرار مستقل یا مرز مالکیت تیمی بررسی می‌شود.

### 1.2 لایه‌ها
1. **Presentation**: React/TypeScript، RTL، صفحات متناسب با ماژول‌های فعال.
2. **API**: FastAPI، نسخه‌بندی مسیرها با /api/v1، اعتبارسنجی ورودی و نگاشت خطاها.
3. **Application**: use caseها، مجوزدهی، تراکنش و هماهنگی ماژول‌ها.
4. **Domain**: موجودیت‌ها، value objectها، قواعد مالی/سندی و domain eventها؛ بدون وابستگی به HTTP/ORM.
5. **Infrastructure**: SQLAlchemy، PostgreSQL، فایل، ایمیل/پیامک در آینده، XLSX، PDF و backup.

قواعد دامنه نباید در endpoint یا کامپوننت UI پیاده‌سازی شوند. UI برای پیش‌نمایش می‌تواند محاسبه موقت داشته باشد، اما مقدار نهایی فقط از backend معتبر است.

### 1.3 ساختار پیشنهادی کد
```text
backend/
  app/
    platform/          # config, db, auth, tenancy, audit, errors
    modules/
      organizations/
      parties/
      catalog/
      documents/
      payments/
      inventory/
      taxation/
      reporting/
      imports_exports/
    api/v1/
    main.py
  migrations/
  tests/
frontend/
  src/
    app/
    shared/
    modules/
docs/
  architecture/
  quality/
deploy/
```

ماژول‌ها در MVP: organizations، parties، catalog، documents، payments، inventory پایه، taxation پایه، reporting پایه، imports_exports. فروشگاهی/POS، پخش، خدمات پیشرفته، پروژه، تولید و دفترکل حسابداری ماژول‌های بعدی‌اند.

## 2. قرارداد ماژولار و فعال‌سازی قابلیت‌ها

هر ماژول باید manifest مفهومی داشته باشد:
- شناسه پایدار مانند `sales` یا `inventory`
- نسخه قرارداد
- قابلیت‌ها (capabilities) و مجوزهای لازم
- وابستگی‌های اجباری/اختیاری
- migrationهای متعلق به ماژول
- منوها، routeها، تنظیمات و event handlerهای ثبت‌شونده

فعال‌سازی ماژول برای هر tenant در جدول `tenant_modules` ثبت می‌شود. فعال‌سازی باید dependencyها را بررسی و در یک عملیات اتمیک انجام دهد. غیرفعال‌سازی به معنی حذف داده نیست؛ فقط ورود به گردش‌کار جدید را می‌بندد. خواندن/گزارش داده‌های قبلی طبق سیاست دسترسی ممکن می‌ماند.

ماژول‌ها نباید ستون‌های اختصاصی خود را به جدول‌های هسته تحمیل کنند. توسعه از طریق جدول‌های متعلق به همان ماژول، referenceهای پایدار و قرارداد API انجام می‌شود. قابلیت‌های پایه با feature flag موقت اشتباه گرفته نشوند: feature flag برای rollout است، module entitlement برای قابلیت خریداری/فعال‌شده کسب‌وکار.

## 3. مدل داده منطقی

### 3.1 قواعد مشترک
- کلید اصلی داخلی موجودیت‌ها UUID است؛ شماره فاکتور و کد کالا کلید نمایشی‌اند.
- تمام داده‌های عملیاتی tenant-scoped دارای `tenant_id` اجباری‌اند؛ داده شعبه‌ای در صورت نیاز `branch_id` نیز دارد.
- مبلغ‌ها در DB به صورت NUMERIC با precision/scale صریح و در Python با Decimal نگهداری می‌شوند؛ float ممنوع.
- زمان رخداد در UTC ذخیره و با timezone کسب‌وکار نمایش داده می‌شود. تاریخ تجاری/شمسی در لایه نمایش و ورودی مدیریت می‌شود؛ تاریخ مرجع در DB به شکل DATE یا TIMESTAMPTZ مناسب ذخیره خواهد شد.
- حذف فیزیکی فقط برای داده‌های موقت/پیش‌نویسِ فاقد ارجاع مجاز است. اسناد صادرشده و رخدادهای مالی soft-delete هم نمی‌شوند؛ از status و سند معکوس‌کننده استفاده می‌شود.
- تمام جدول‌های tenant-scoped باید index مرکب با tenant_id متناسب با queryهای پرتکرار داشته باشند.

### 3.2 جداول هسته و مالکیت
| حوزه | جدول‌های پیشنهادی | نکات |
|---|---|---|
| سازمان | tenants, branches, tenant_settings, tenant_modules | تنظیم ارز، timezone، تقویم و سیاست‌ها |
| هویت | users, memberships, roles, permissions, role_permissions, membership_roles, sessions | عضویت کاربر در tenant؛ یک کاربر می‌تواند چند tenant داشته باشد |
| اشخاص | parties, party_roles, party_addresses, party_contacts | یک شخص می‌تواند هم مشتری و هم تأمین‌کننده باشد |
| کاتالوگ | items, item_units, item_prices, item_categories | کالا/خدمت، واحد پایه، کد و وضعیت |
| اسناد | documents, document_lines, document_sequences, document_references, document_status_history | سربرگ، snapshot ردیف‌ها، شماره‌گذاری و ارجاع |
| مالیات | tax_profiles, tax_rules, document_line_taxes | قواعد تاریخ‌دار و snapshot مالیات اعمال‌شده |
| پرداخت | payment_methods, payments, payment_allocations, payment_reversals | پرداخت مستقل از سند و تخصیص چندبه‌چند کنترل‌شده |
| انبار | warehouses, stock_movements, stock_reservations | دفتر گردش غیرقابل‌ویرایش؛ موجودی از گردش محاسبه/تجمیع می‌شود |
| تبادل | import_batches, import_rows, import_mappings, export_jobs | staging، خطاها، الگوها و گزارش اجرا |
| کنترل | audit_events, idempotency_keys, attachments | رویداد ممیزی، جلوگیری از درخواست تکراری، فایل‌ها |

### 3.3 چند نکته رابطه‌ای مهم
- `parties` مستقل از نقش تجاری است؛ `party_roles` نقش‌های customer/supplier/other را نگه می‌دارد.
- `documents` نوع سند را با `document_type` و وضعیت را با `status` مشخص می‌کند. انواع MVP: quote، sales_invoice، purchase_invoice، sales_return، purchase_return، receipt، payment_voucher.
- `document_lines` باید snapshot عنوان، کد، واحد، مقدار، قیمت، تخفیف و توضیح را نگه دارد؛ تغییر بعدی کاتالوگ نباید سند قبلی را تغییر دهد.
- سند برگشت به سند مرجع و ردیف مرجع متصل است؛ مجموع برگشتی از مقدار/مبلغ قابل برگشت بیشتر نمی‌شود.
- `payment_allocations` امکان تخصیص یک پرداخت به چند سند و چند پرداخت به یک سند را می‌دهد. جمع تخصیص از مبلغ قابل تخصیص پرداخت و مانده سند بیشتر نمی‌شود.
- `stock_movements` دفتر ثبت append-only است. هر برگشت/اصلاح با movement جدید جبران می‌شود، نه update/delete رکورد قبلی.
- برای موجودی سریع می‌توان projection/cache ساخت؛ منبع حقیقت دفتر گردش است و projection قابل بازسازی خواهد بود.

## 4. قواعد اسناد و موتور مالی

### 4.1 چرخه عمر سند
چرخه پایه:
- `draft`: قابل ویرایش و حذف در صورت نداشتن اثر جانبی.
- `issued`: قطعی و دارای شماره؛ snapshot و اثرات مالی/موجودی طبق نوع سند ثبت شده‌اند.
- `voided`: باطل‌شده با علت، کاربر و زمان؛ رکورد و شماره حفظ می‌شود.
- `reversed` فقط در صورت نیاز به‌عنوان وضعیت نمایشی؛ منبع حقیقت، سند معکوس/برگشت مرتبط است.

انتقال وضعیت فقط از commandهای مجاز انجام می‌شود. ویرایش سند issued ممنوع است؛ اصلاح با void + سند جدید یا سند اصلاحی/برگشت متناسب با نوع سند انجام می‌شود. سند quote می‌تواند به فاکتور تبدیل شود و رابطه مبدأ/مقصد حفظ شود.

### 4.2 شماره‌گذاری
شماره در محدوده tenant + branch (در صورت فعال بودن) + document_type + fiscal_period یکتا است. تخصیص شماره با row lock روی sequence یا سازوکار atomic database انجام می‌شود؛ تولید شماره در UI ممنوع. شماره پس از صدور حتی در ابطال مجدداً استفاده نمی‌شود.

### 4.3 محاسبه ردیف و سند
قرارداد پیشنهادی:
1. مقدار × قیمت واحد = مبلغ ناخالص ردیف.
2. تخفیف ردیف (مبلغی یا درصدی، با محدودیت مجموع تخفیف ≤ مبلغ ناخالص) محاسبه می‌شود.
3. پایه مشمول مالیات مطابق tax profile و معافیت هر ردیف تعیین می‌شود.
4. مالیات/عوارض طبق قواعد تاریخ‌دار و ترتیب پیکربندی‌شده محاسبه می‌شود.
5. تخفیف سطح سند و هزینه‌های جانبی فقط با سیاست تخصیص صریح اعمال می‌شوند؛ پایه مالیاتی آنها باید مشخص باشد.
6. جمع نهایی و گردکردن در سطح تعریف‌شده tenant محاسبه می‌شود.

نرخ‌ها و ترتیب مالیات hard-code نمی‌شوند. هر نتیجه محاسبه باید snapshot شامل نسخه rule، نرخ، پایه، مبلغ و روش rounding داشته باشد. خروجی محاسبه شامل totals breakdown قابل ممیزی است.

### 4.4 دقت و واحد پول
- مقدار/قیمت/مبلغ precision و scale مستقل دارند؛ scale مبلغ و روش rounding در tenant settings تعریف می‌شود.
- سیاست پیش‌فرض پیشنهادی: ROUND_HALF_UP در مرحله نهایی هر ردیف مالیاتی/سندی؛ اما نقطه گردکردن باید در قرارداد محصول قفل و با نمونه‌های مالیاتی بازار هدف تأیید شود.
- واحد پول داخلی برای هر tenant یکسان و صریح است؛ در نسخه اول ریال یا تومان باید انتخاب شود و در همه UI/Excel/PDF همراه مبلغ نمایش داده شود. تبدیل ریال↔تومان فقط با تبدیل صریح و بدون حدس.
- مبلغ منفی در سند فروش عادی ممنوع؛ تخفیف و برگشت مسیر جدا دارند.

### 4.5 تراکنش اتمیک صدور
صدور سند در یک تراکنش DB:
1. بررسی tenant، مجوز، دوره باز و وضعیت draft.
2. قفل و تخصیص شماره.
3. محاسبه مجدد سمت سرور.
4. ذخیره snapshot ردیف‌ها و مالیات.
5. ثبت status history و audit event.
6. ایجاد stock movement یا payment allocation متناسب با سند.
7. commit.
اگر هر مرحله شکست بخورد، هیچ اثر نیمه‌کاره‌ای باقی نمی‌ماند. عملیات صدور دارای idempotency key است.

## 5. پرداخت و مانده
- `payments` رخداد دریافت/پرداخت با جهت، روش، مبلغ، تاریخ و طرف‌حساب است.
- تخصیص به سند در `payment_allocations` مستقل ذخیره می‌شود.
- مانده سند = مبلغ قابل پرداخت - مجموع تخصیص‌های معتبر + معکوس‌سازی‌های ثبت‌شده، طبق جهت سند.
- پرداخت بدون تخصیص می‌تواند اعتبار/بستانکاری طرف‌حساب ایجاد کند، اما نحوه نمایش و مصرف آن باید صریح باشد.
- چک و اقساط پیشرفته در MVP نیستند؛ مدل payment_method قابل توسعه است.
- ثبت پرداخت و تخصیص آن اتمیک است؛ برگشت پرداخت با رکورد reversal انجام می‌شود.

## 6. انبار پایه
- موجودی به‌صورت جمع گردش‌های قطعی هر کالا/انبار محاسبه می‌شود.
- سند خرید/فروش و برگشت، در صورت فعال بودن ماژول inventory، movement متناظر ایجاد می‌کند.
- موجودی منفی policy قابل تنظیم دارد: disallow (پیش‌فرض پیشنهادی)، warn یا allow با مجوز.
- رزرو موجودی از موجودی فیزیکی تفکیک می‌شود؛ رزرو در MVP فقط در صورت نیاز گردش سفارش فعال خواهد شد.
- واحد پایه کالا مبنای موجودی است؛ تبدیل واحد باید ضریب تبدیل نسخه‌دار و دقیق داشته باشد.

## 7. قرارداد API نسخه اول

همه endpointها زیر `/api/v1` و JSON هستند. شناسه‌ها UUID و خطاها قالب ثابت دارند:
`{ "error": { "code": "VALIDATION_ERROR", "message": "...", "details": [], "request_id": "..." } }`

### 7.1 مسیرهای پایه پیشنهادی
| حوزه | مسیر | عملیات |
|---|---|---|
| Auth | /auth/login, /auth/refresh, /auth/logout, /auth/me | نشست و هویت |
| Tenant | /tenants, /tenants/{id}/switch, /tenants/{id}/settings | کسب‌وکار و تنظیمات |
| Users | /tenants/{id}/members, /roles | عضویت و نقش |
| Parties | /parties, /parties/{id} | جست‌وجو و CRUD کنترل‌شده |
| Catalog | /items, /items/{id}, /item-categories | کالا/خدمت |
| Documents | /documents, /documents/{id}, /documents/{id}/issue, /documents/{id}/void | draft، صدور و ابطال |
| Returns | /documents/{id}/returns | برگشت با کنترل مقدار |
| Payments | /payments, /payments/{id}/allocations, /payments/{id}/reverse | پرداخت و تخصیص |
| Inventory | /warehouses, /stock/balances, /stock/movements | موجودی و گردش |
| Reports | /reports/sales, /reports/party-balances, /reports/stock | گزارش |
| Imports | /imports, /imports/{id}/preview, /imports/{id}/commit | ورود staging |
| Exports | /exports, /exports/{id} | تولید فایل خروجی |
| Modules | /modules, /tenants/{id}/modules | فهرست و فعال‌سازی |

### 7.2 قراردادهای API
- tenant از context احراز هویت‌شده استخراج و عضویت آن بررسی می‌شود؛ tenant_id ارسالی کاربر به‌تنهایی معتبر نیست.
- pagination، sort و filter محدود/اعتبارسنجی می‌شوند؛ حداکثر page size مشخص است.
- برای create/issue/import commit و عملیات غیر idempotent، `Idempotency-Key` پشتیبانی می‌شود.
- optimistic concurrency با `version` یا ETag برای draftها؛ پاسخ تعارض 409.
- تاریخ و مبلغ به‌صورت رشته استاندارد در JSON مبادله می‌شوند تا precision از بین نرود.
- OpenAPI منبع قرارداد مستند و قابل تولید client است.

## 8. امنیت، tenant isolation و ممیزی

### 8.1 هویت و مجوز
- احراز هویت مبتنی بر session امن با cookieهای HttpOnly/Secure/SameSite در استقرار وب؛ در صورت انتخاب token، refresh rotation و نگهداری امن الزامی است.
- رمز عبور با Argon2id یا الگوریتم توصیه‌شده روز؛ MFA برای نقش‌های حساس در نسخه بعد.
- RBAC در سطح tenant؛ مجوزها به شکل resource.action مانند `invoice.issue`.
- دسترسی شعبه‌ای در صورت نیاز با scope جداگانه اعمال می‌شود.
- اصل least privilege؛ نقش admin همه‌چیز را بدون ثبت audit انجام نمی‌دهد.

### 8.2 جداسازی tenant
- tenant context در middleware/dependency احراز و به application layer تزریق می‌شود.
- queryهای repository برای داده tenant-scoped الزاماً tenant_id دارند.
- قیود یکتایی روی کلیدهای مرکب tenant_id اعمال می‌شوند.
- PostgreSQL Row Level Security به‌عنوان دفاع تکمیلی قابل فعال‌سازی است؛ برنامه نباید فقط به RLS متکی باشد.
- تست منفی خودکار برای دسترسی بین دو tenant در تمام resourceهای حساس اجباری است.

### 8.3 Audit و داده حساس
- audit_events append-only با actor، tenant، action، resource، timestamp، request_id و before/after محدود و پالایش‌شده.
- رمز، token، اطلاعات کامل کارت/حساب محرمانه و محتوای فایل خام در audit log نوشته نمی‌شود.
- تغییر نقش، صدور/ابطال سند، تخصیص/برگشت پرداخت، import/export و تغییر تنظیمات مالی audit می‌شوند.
- TLS در شبکه، secret خارج از repo، محدودیت نرخ، CORS محدود، CSRF برای cookie session، و اعتبارسنجی upload الزامی است.

### 8.4 فایل و پشتیبان
- فایل‌ها با نام تصادفی، خارج از web root و با دسترسی tenant-scoped نگهداری می‌شوند.
- محدودیت حجم، پسوند، MIME واقعی و تعداد sheet/row؛ فایل XLSX ورودی غیرقابل اعتماد است.
- backup رمزگذاری‌شده، نسخه خارج از میزبان، retention policy و آزمون restore دوره‌ای.
- restore فقط از backup معتبر و در محیط کنترل‌شده انجام می‌شود؛ گزارش checksum و تعداد رکوردها ثبت می‌شود.

## 9. قرارداد Excel

Excel پایگاه داده و مسیر دور زدن validation نیست.

### 9.1 Import pipeline
1. آپلود به فضای موقت و ثبت checksum، اندازه، نام امن و کاربر.
2. شناسایی workbook و انتخاب sheet؛ رد macro-enabled و فایل‌های رمزدار در MVP.
3. انتخاب نوع entity و mapping نسخه‌دار.
4. parse به staging؛ بدون نوشتن در جداول عملیاتی.
5. validation ساختاری و دامنه‌ای؛ خطاها شامل sheet، row، column، field، code و پیام فارسی.
6. preview شامل شمار رکورد معتبر/نامعتبر، ایجاد/به‌روزرسانی احتمالی و تعارض.
7. انتخاب سیاست تعارض: reject (پیش‌فرض)، skip invalid rows یا update فقط با تأیید صریح و مجوز.
8. commit با batch id و idempotency؛ ثبت نتیجه هر ردیف.
9. امکان دانلود error workbook و گزارش batch.

### 9.2 قواعد مهم
- ستون شناسه پایدار برای update؛ تطبیق صرفاً بر اساس نام ممنوع.
- import مجدد همان batch نباید رکورد جدید تکراری بسازد.
- سلول فرمولی به‌عنوان ورودی مقدار قطعی پذیرفته نمی‌شود مگر مقدار cached قابل اعتماد و سیاست صریح وجود داشته باشد.
- فرمول‌تزریقی در export با escape/prefix امن کنترل می‌شود.
- صفر ابتدایی کدها حفظ؛ تاریخ، timezone، واحد پول و scale مبالغ مستند.
- فایل بزرگ در job پس‌زمینه پردازش می‌شود؛ سقف حجم/ردیف و timeout قابل تنظیم است.
- rollback فقط تا قبل از commit؛ پس از commit اصلاح از مسیر عملیات دامنه‌ای انجام می‌شود.

### 9.3 Export
قالب‌ها نسخه‌دار و دارای metadata هستند: schema_version، generated_at، tenant، filters، currency و timezone. خروجی می‌تواند ساده تک‌شیتی یا چندشیتی باشد؛ شناسه‌های پایدار و فیلدهای snapshot در خروجی‌های مرجع حفظ می‌شوند.

## 10. گزارش‌گیری
- گزارش از queryهای خواندنی/مدل گزارش مشتق می‌شود؛ تغییر داده عملیاتی از مسیر گزارش ممنوع.
- هر گزارش باید بازه زمانی، timezone، واحد پول، فیلترها و مبنای وضعیت سند را مشخص کند.
- جمع فروش، مانده طرف‌حساب و موجودی باید با queryهای مستقل reconciliation شوند.
- خروجی گزارش از همان فیلترها و snapshot زمانی گزارش استفاده کند؛ export نباید silently dataset متفاوت بسازد.

## 11. تست و کیفیت

### 11.1 سطوح تست
- Unit: محاسبه مبلغ/تخفیف/مالیات/گردکردن، state transition، برگشت، تخصیص پرداخت و تبدیل واحد.
- Integration: PostgreSQL واقعی، constraints، transaction rollback، sequence locking، idempotency و RLS.
- API: مجوزها، tenant isolation، schema، pagination و خطاهای 4xx/5xx.
- Excel: فایل سالم/خراب/بزرگ، فرمول، صفر ابتدایی، تاریخ، duplicate، تعارض و import مجدد.
- E2E: ساخت tenant تا صدور فاکتور، دریافت جزئی، گزارش مانده و export.
- Security: دسترسی cross-tenant، CSRF، upload abuse، mass assignment و privilege escalation.
- Recovery: backup/restore و تطبیق checksum/تعداد/جمع مبالغ.

### 11.2 نمونه‌های الزامی موتور مالی
- تخفیف صفر، تخفیف 100٪، تخفیف بیشتر از مبلغ (رد).
- نرخ مالیات صفر/معاف/تاریخ شروع و پایان rule.
- مبلغ اعشاری مرزی و rounding در ردیف در مقابل سند.
- ترکیب چند نرخ مالیاتی در یک سند.
- سند با چند ردیف و هزینه جانبی.
- تغییر نرخ/عنوان کالا پس از صدور و ثابت ماندن snapshot.
- صدور همزمان چند سند و عدم تکرار شماره.
- برگشت جزئی و جلوگیری از برگشت بیش از مقدار.
- پرداخت جزئی، چندپرداختی و برگشت پرداخت.

### 11.3 دروازه‌های CI
هر pull request باید formatting، lint، type-check، unit، integration و security checks را اجرا کند. migration باید روی DB خالی و مسیر upgrade از نسخه قبل تست شود. build frontend و backend بدون warning/error بحرانی پذیرفته شود. پوشش تست هدف‌گذاری می‌شود، اما درصد پوشش به‌تنهایی معیار کیفیت نیست.

## 12. استقرار و عملیات
- محیط‌های dev/test/prod جدا و config از environment.
- Docker Compose برای API، PostgreSQL و frontend/reverse proxy در استقرار ساده.
- health/readiness endpoints، structured logs با request_id و بدون secrets.
- migration فقط با فرمان کنترل‌شده؛ اجرای خودکار migration در هر worker ممنوع.
- backup/restore runbook و ثبت نسخه schema/app.
- PWA در نسخه اول برای تجربه مرورگر/نصب؛ آفلاین کامل و conflict sync در MVP نیست. هرگونه offline write نیازمند پروتکل sync مستقل و خارج از این فاز است.

## 13. تصمیم‌های باز که قبل از کدنویسی باید قفل شوند
این موارد به‌عنوان فرض باز ثبت می‌شوند و نباید با حدس در کد تثبیت شوند:
1. واحد پول پیش‌فرض محصول: ریال یا تومان.
2. تقویم و timezone پیش‌فرض و سیاست تاریخ اسناد.
3. سیاست دقیق rounding و ترتیب اعمال تخفیف/مالیات/هزینه جانبی.
4. نقش‌ها و مجوزهای پیش‌فرض کسب‌وکار.
5. سیاست موجودی منفی و زمان اثرگذاری موجودی هنگام صدور/تحویل.
6. قواعد شماره‌گذاری و دوره مالی هر سند.
7. دامنه دقیق tenant/branch و مجوزهای چندشعبه‌ای.
8. قالب رسمی مالیاتی و وضعیت اتصال به سامانه مؤدیان؛ تا تأیید حقوقی/فنی خارج از MVP.
9. حد فایل/ردیف Excel و رفتار فایل‌های حجیم.
10. سیاست نگهداری و محل ذخیره فایل/backup در استقرار محلی و ابری.

## 14. ترتیب پیشنهادی پیاده‌سازی پس از فاز یک
- فاز دو: scaffold، CI، تنظیمات، Docker Compose، PostgreSQL و migration baseline.
- فاز سه: auth، tenant، membership، RBAC، audit و تنظیمات.
- فاز چهار: parties و catalog.
- فاز پنج: document engine، مالیات پایه، شماره‌گذاری و PDF/print.
- فاز شش: payments و party balances.
- فاز هفت: inventory پایه.
- فاز هشت: Excel import/export.
- فاز نه: reporting، backup/restore و hardening.
- سپس ماژول‌های صنفی طبق اولویت بازار.

## 15. نتیجه
طراحی نسخه اول بر Modular Monolith، tenant isolation، اسناد immutable پس از صدور، موتور مالی Decimal، دفتر گردش موجودی، پرداخت تخصیص‌پذیر و Excel staging تکیه دارد. مرز MVP از حسابداری قانونی کامل و sync زنده Excel جداست. تصمیم‌های باز بخش ۱۳ باید پیش از تثبیت رفتارهای تجاری در فازهای پیاده‌سازی با مالک محصول تعیین شوند.
