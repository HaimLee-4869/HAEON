import { AppShell } from "@/components/app-shell";
import { getAuthUser } from "@/lib/auth/user";
import { redirect } from "next/navigation";

export default async function PlatformLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const user = await getAuthUser();
  if (!user) redirect("/login");

  return <AppShell user={user}>{children}</AppShell>;
}
