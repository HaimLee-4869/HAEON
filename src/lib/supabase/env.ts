const SUPABASE_URL_VARIABLE = "NEXT_PUBLIC_SUPABASE_URL";
const SUPABASE_KEY_VARIABLE = "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY";

function requireEnvironmentVariable(name: string, value: string | undefined): string {
  if (!value) {
    throw new Error(
      `Missing ${name}. Add it to .env.local before creating a Supabase client.`,
    );
  }

  return value;
}

function validateSupabaseUrl(value: string): string {
  let url: URL;

  try {
    url = new URL(value);
  } catch {
    throw new Error(`${SUPABASE_URL_VARIABLE} must be a valid URL.`);
  }

  if (url.protocol !== "https:" || !url.hostname.endsWith(".supabase.co")) {
    throw new Error(
      `${SUPABASE_URL_VARIABLE} must be an HTTPS Supabase project URL.`,
    );
  }

  return url.origin;
}

function validatePublishableKey(value: string): string {
  if (!value.startsWith("sb_publishable_") || value.length <= "sb_publishable_".length) {
    throw new Error(
      `${SUPABASE_KEY_VARIABLE} must use the sb_publishable_ key format.`,
    );
  }

  return value;
}

export function getSupabaseEnvironment(): {
  url: string;
  publishableKey: string;
} {
  const url = requireEnvironmentVariable(
    SUPABASE_URL_VARIABLE,
    process.env.NEXT_PUBLIC_SUPABASE_URL,
  );
  const publishableKey = requireEnvironmentVariable(
    SUPABASE_KEY_VARIABLE,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  );

  return {
    url: validateSupabaseUrl(url),
    publishableKey: validatePublishableKey(publishableKey),
  };
}
