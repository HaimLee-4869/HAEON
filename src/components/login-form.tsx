"use client";

import { type FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { LoaderCircle, LogIn } from "lucide-react";

import { createClient } from "@/lib/supabase/client";

function safeDestination(nextPath: string | undefined): string {
  return nextPath?.startsWith("/") && !nextPath.startsWith("//") ? nextPath : "/dashboard";
}

export function LoginForm({ nextPath }: Readonly<{ nextPath?: string }>) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(""); setLoading(true);
    const form = new FormData(event.currentTarget);
    try {
      const supabase = createClient();
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: String(form.get("email") ?? "").trim(),
        password: String(form.get("password") ?? ""),
      });
      if (signInError) { setError("이메일 또는 비밀번호를 확인해 주세요."); return; }
      router.replace(safeDestination(nextPath));
      router.refresh();
    } catch {
      setError("로그인 중 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.");
    } finally { setLoading(false); }
  }

  return (
    <form className="login-form" onSubmit={handleSubmit}>
      <label htmlFor="email">이메일</label>
      <input id="email" name="email" type="email" autoComplete="email" required disabled={loading} />
      <label htmlFor="password">비밀번호</label>
      <input id="password" name="password" type="password" autoComplete="current-password" required disabled={loading} />
      {error && <p className="login-error" role="alert">{error}</p>}
      <button type="submit" disabled={loading}>{loading ? <LoaderCircle className="spin" aria-hidden="true" /> : <LogIn aria-hidden="true" />}{loading ? "로그인 중…" : "로그인"}</button>
    </form>
  );
}
