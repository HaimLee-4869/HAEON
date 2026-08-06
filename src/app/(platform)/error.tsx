"use client";

import { useEffect } from "react";

export default function PlatformError({
  error,
  reset,
}: Readonly<{ error: Error & { digest?: string }; reset: () => void }>) {
  useEffect(() => {
    console.error("플랫폼 사용자 정보를 불러오지 못했습니다.", error);
  }, [error]);

  return (
    <main className="login-page">
      <section className="login-card" role="alert">
        <h1>사용자 정보를 불러오지 못했습니다</h1>
        <p>연결 상태를 확인한 뒤 다시 시도해 주세요.</p>
        <button className="state-retry" type="button" onClick={reset}>다시 시도</button>
      </section>
    </main>
  );
}
