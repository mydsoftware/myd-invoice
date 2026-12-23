# MYD Invoice — راهنمای محیط توسعه فاز دو

## پیش‌نیازها
- Docker Engine و Docker Compose v2
- برای اجرای محلی بدون Docker: Python 3.12+، Node.js 22+ و PostgreSQL 16+
- Git

## اجرای کامل با Docker
1. مخزن را clone کنید.
2. فایل نمونه محیط را به .env کپی و مقادیر محلی را تنظیم کنید.
3. مقدار POSTGRES_PASSWORD را در فایل .env تنظیم کنید؛ مقدار پیش‌فرض فقط برای توسعه محلی است.
4. اجرا: docker compose up --build -d
5. رابط وب: http://localhost:8080
6. مستندات API: http://localhost:8000/docs
7. بررسی سلامت:
   - GET http://localhost:8000/api/v1/health/live
   - GET http://localhost:8000/api/v1/health/ready

## اجرای Backend بدون Docker
از ریشه مخزن:
    python -m venv .venv
    # Windows PowerShell: .venv\Scripts\Activate.ps1
    # Linux/macOS: source .venv/bin/activate
    python -m pip install -e ".[dev]"
    $env:DATABASE_URL="postgresql+psycopg://myd_invoice:password@localhost:5432/myd_invoice"
    alembic upgrade head
    uvicorn app.main:app --app-dir backend --reload

در bash متغیر محیطی را با export DATABASE_URL=... تنظیم کنید.

## اجرای Frontend بدون Docker
    cd frontend
    npm install
    npm run dev

Vite روی http://localhost:5173 اجرا می‌شود. در این حالت Vite مسیر /api را به backend روی localhost:8000 proxy می‌کند؛ backend و PostgreSQL باید جداگانه اجرا باشند.

## تست و ممیزی محلی
    python -m pytest
    ruff check backend
    alembic upgrade head
    cd frontend && npm run build

## نکات امنیتی
- رمز پیش‌فرض Compose فقط برای توسعه محلی است؛ در محیط واقعی secret قوی و مدیریت‌شده تعیین کنید.
- فایل .env و credentialها نباید commit شوند.
- پورت PostgreSQL در Compose به میزبان publish نشده است.
- endpoint زنده‌بودن به DB وابسته نیست؛ readiness اتصال DB را بررسی می‌کند.
- در Compose سرویس یک‌باره migrate پس از آماده‌شدن PostgreSQL اجرا می‌شود؛ API هنگام startup schema را تغییر نمی‌دهد.

## محدوده این فاز
این فاز فقط زیرساخت اجرا و CI را فراهم می‌کند. هنوز login، tenant، اسناد تجاری، محاسبات مالی، Excel import/export و داده عملیاتی ساخته نشده‌اند.
