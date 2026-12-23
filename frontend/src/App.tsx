import { useEffect, useState } from "react";

type ApiStatus = "checking" | "online" | "offline";

export default function App() {
  const [apiStatus, setApiStatus] = useState<ApiStatus>("checking");

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/v1/health/live", { signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw new Error("API unavailable");
        setApiStatus("online");
      })
      .catch(() => {
        if (!controller.signal.aborted) setApiStatus("offline");
      });
    return () => controller.abort();
  }, []);

  const labels: Record<ApiStatus, string> = {
    checking: "در حال بررسی اتصال",
    online: "رابط API در دسترس است",
    offline: "API در دسترس نیست",
  };

  return (
    <main className="shell">
      <section className="welcome" aria-labelledby="page-title">
        <div className="brand-mark" aria-hidden="true">MYD</div>
        <p className="eyebrow">سامانه مدیریت کسب‌وکار</p>
        <h1 id="page-title">MYD Invoice</h1>
        <p className="intro">
          زیرساخت یکپارچه و ماژولار برای مدیریت اسناد، فروش و عملیات کسب‌وکار.
        </p>
        <div className={`status status--${apiStatus}`} role="status">
          <span className="status-dot" />
          {labels[apiStatus]}
        </div>
        <p className="footnote">نسخه زیرساختی اولیه · فاز توسعه هسته محصول هنوز آغاز نشده است</p>
      </section>
    </main>
  );
}
