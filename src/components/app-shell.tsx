import { Sidebar } from "@/components/sidebar";
import { Topbar } from "@/components/topbar";
import type { AuthUser } from "@/lib/auth/user";
import { RealtimeProvider } from "@/components/realtime-provider";

export function AppShell({ children, user }: Readonly<{ children: React.ReactNode; user: AuthUser }>) {
  return (
    <RealtimeProvider><div className="app-shell">
      <Sidebar />
      <main className="main-area">
        <Topbar user={user} />
        <div className="content-area">{children}</div>
      </main>
    </div></RealtimeProvider>
  );
}
