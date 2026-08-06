import "server-only";

import { createClient } from "@supabase/supabase-js";

import type { Database } from "@/types/supabase";

const PROJECT_URL = "https://bsibogayumkfiztlafkf.supabase.co";

export function createAdminClient() {
  const secretKey = process.env.SUPABASE_SECRET_KEY;
  if (!secretKey) {
    throw new Error(
      "Missing SUPABASE_SECRET_KEY. Configure the server-only Supabase secret key before using Supabase telemetry storage.",
    );
  }

  return createClient<Database>(PROJECT_URL, secretKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
}
