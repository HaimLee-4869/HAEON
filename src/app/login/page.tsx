import { ShieldCheck } from "lucide-react";
import { LoginForm } from "@/components/login-form";

export default async function LoginPage({ searchParams }: Readonly<{ searchParams: Promise<{ next?: string; error?: string }> }>) {
  const { next, error } = await searchParams;
  return <main className="login-page"><section className="login-card" aria-labelledby="login-title">
    <div className="login-brand"><span><ShieldCheck aria-hidden="true" /></span>HAEON SAFE</div>
    <h1 id="login-title">관리자 로그인</h1><p>해녀 안전 통합 관리 시스템에 로그인하세요.</p>
    {error === "callback" && <p className="login-error" role="alert">인증 링크를 처리하지 못했습니다. 다시 로그인해 주세요.</p>}
    <LoginForm nextPath={next} />
  </section></main>;
}
