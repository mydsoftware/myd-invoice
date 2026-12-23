# ممیزی فاز دو — زیرساخت و اسکلت اجرایی

وضعیت: پیاده‌سازی زیرساخت انجام شده است؛ تأیید نهایی CI به اجرای workflow روی آخرین commit وابسته است.

## دامنه تحویل
- [x] ساختار اولیه backend و FastAPI
- [x] تنظیمات type-safe از environment
- [x] SQLAlchemy engine و dependency نشست DB
- [x] health liveness و readiness
- [x] Alembic و baseline migration
- [x] React + TypeScript + Vite با رابط اولیه فارسی RTL
- [x] Dockerfile backend و frontend
- [x] Compose شامل PostgreSQL، API و web
- [x] GitHub Actions برای lint/test/migration و frontend build
- [x] تست‌های اولیه health و OpenAPI
- [x] راهنمای اجرای محلی و نکات امنیتی
- [x] اصلاح import ordering گزارش‌شده در اجرای CI شماره 12

## ممیزی فنی
- API در زمان startup migration اجرا نمی‌کند؛ تغییر schema باید کنترل‌شده باشد.
- readiness خطای DB را به 503 تبدیل می‌کند؛ liveness مستقل از DB است.
- credential از کد جداست و .env در gitignore قرار دارد.
- DB port به میزبان publish نشده است.
- frontend از HTML با lang=fa و dir=rtl شروع می‌شود.
- healthcheck سرویس‌ها ترتیب راه‌اندازی Compose را کنترل می‌کند؛ سرویس migrate قبل از API اجرا می‌شود.
- Vite در حالت توسعه مسیر API را به backend proxy می‌کند.
- CI روی Python 3.12 و PostgreSQL 16 تعریف شده و build فرانت‌اند را جداگانه اجرا می‌کند.

## نتایج و موارد باز
- اجرای CI شماره 12: build فرانت‌اند موفق بود؛ job بک‌اند به علت یک خطای Ruff از نوع I001 در importهای `backend/migrations/env.py` متوقف شد. در نتیجه pytest و Alembic upgrade در آن اجرا نشده‌اند.
- importها اصلاح شده‌اند؛ نتیجه اجرای workflow پس از این اصلاح باید جداگانه بررسی شود و تا آن زمان سبز بودن CI ادعا نمی‌شود.
- package-lock در این فاز ایجاد نشده است؛ workflow از npm install استفاده می‌کند و تثبیت lockfile برای reproducible build در کار بعدی لازم است.
- baseline migration عمداً خالی است؛ مدل‌های دامنه در فازهای بعدی اضافه می‌شوند.
- اجرای Docker روی میزبان توسعه انجام نشده است. CI از Docker service برای PostgreSQL استفاده می‌کند، اما این معادل build و اجرای کامل Compose محصول نیست.
- font از Google Fonts بارگیری می‌شود؛ برای استقرار کاملاً آفلاین باید فونت محلی شود.
- احراز هویت و tenant isolation هنوز پیاده‌سازی نشده‌اند؛ این scaffold برای داده واقعی/تولید آماده نیست.

## معیار خروج
تحویل scaffold و راهنمای اجرا کامل است. بسته‌شدن عملیاتی فاز منوط به اجرای موفق Ruff، pytest، Alembic upgrade و frontend build روی آخرین commit است. قابلیت‌های تجاری مانند طرف‌حساب، کالا، اسناد مالی، محاسبات مالی و Excel هنوز در این فاز ساخته نشده‌اند.
