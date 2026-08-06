"use client";

import { createBrowserClient } from "@supabase/ssr";

import type { Database } from "@/types/supabase";
import { getSupabaseEnvironment } from "./env";

let browserClient: ReturnType<typeof createBrowserClient<Database>> | undefined;

export function createClient() {
  const { url, publishableKey } = getSupabaseEnvironment();

  return createBrowserClient<Database>(url, publishableKey);
}

/** One authenticated browser client is shared by repositories and Realtime. */
export function getBrowserClient() {
  return browserClient ??= createClient();
}
