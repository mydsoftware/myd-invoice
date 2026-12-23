# ممیزی فاز دو — زیرساخت و اسکلت اجرایی

وضعیت: پیاده‌سازی زیرساخت در مخزن انجام شده؛ CI ابری پس از push باید نتیجه دهد.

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

## ممیزی فنی
- API در زمان startup migration اجرا نمی‌کند؛ تغییر schema باید کنترل‌شده باشد.
- readiness خطای DB را به 503 تبدیل می‌کند؛ liveness مستقل از DB است.
- credential از کد جداست و .env در gitignore قرار دارد.
- DB port به میزبان publish نشده است.
- frontend از HTML با lang=fa و dir=rtl شروع می‌شود.
- healthcheck سرویس‌ها ترتیب راه‌اندازی Compose را کنترل می‌کند؛ سرویس migrate قبل از API اجرا می‌شود.
- Vite در حالت توسعه مسیر API را به backend proxy می‌کند.
- CI روی Python 3.12 و PostgreSQL 16 تعریف شده و build فرانت‌اند را جداگانه اجرا می‌کند.

## محدودیت‌ها و موارد باز
- اجرای واقعی Docker روی میزبان توسعه از این تغییرات به‌تنهایی قابل ادعا نیست. اولین CIها lint را به علت ترتیب import رد کردند؛ ترتیب import اصلاح شده و workflow جدید برای تأیید نهایی در صف اجرا قرار گرفته است.
- package-lock در این commit موجود نیست؛ workflow از npm install استفاده می‌کند و برای reproducible build در فاز بعد باید lockfile تثبیت شود.
- baseline migration عمداً خالی است؛ مدل‌های دامنه در فازهای بعدی اضافه می‌شوند.
- اجرای واقعی Docker روی میزبان توسعه هنوز انجام نشده است؛ باید توسط کاربر یا runner قابل دسترس اجرا شود.
- font از Google Fonts بارگیری می‌شود؛ برای استقرار کاملاً آفلاین باید فونت محلی شود.
- امنیت احراز هویت و tenant isolation در فازهای بعد پیاده‌سازی می‌شوند؛ این اسکلت به‌تنهایی برای داده واقعی/تولید آماده نیست.

## معیار خروج
فاز دو از نظر ایجاد scaffold و تعریف مسیر اجرای محلی/CI تکمیل است؛ تأیید سبز CI و اجرای واقعی Docker شرط ممیزی نهایی عملیاتی است. هیچ قابلیت تجاری هنوز پیاده‌سازی نشده است.
