import "server-only";

import { cache } from "react";

import { createClient } from "@/lib/supabase/server";

export const roles = ["super_admin", "organization_admin", "operator", "viewer"] as const;
export type UserRole = (typeof roles)[number];

export type AuthUser = {
  displayName: string;
  email: string;
  roles: UserRole[];
  hasProfileError: boolean;
};

function isUserRole(role: string): role is UserRole {
  return roles.some((candidate) => candidate === role);
}

export const getAuthUser = cache(async (): Promise<AuthUser | null> => {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) return null;

  const [{ data: profile, error: profileError }, { data: memberships, error: membershipError }] =
    await Promise.all([
      supabase.from("profiles").select("display_name, email").eq("id", user.id).maybeSingle(),
      supabase
        .from("organization_memberships")
        .select("role")
        .eq("profile_id", user.id)
        .eq("status", "active"),
    ]);

  const userRoles = Array.from(
    new Set((memberships ?? []).map(({ role }) => role).filter(isUserRole)),
  );

  return {
    displayName: profile?.display_name ?? user.email?.split("@")[0] ?? "사용자",
    email: profile?.email ?? user.email ?? "",
    roles: userRoles,
    hasProfileError: Boolean(profileError || membershipError),
  };
});
