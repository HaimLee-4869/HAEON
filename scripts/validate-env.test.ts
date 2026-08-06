import { describe, expect, it } from "vitest";
import { validateEnvironment } from "./validate-env.mjs";

const validEnvironment = {
  NEXT_PUBLIC_KAKAO_MAP_KEY: "example",
  NEXT_PUBLIC_SUPABASE_URL: "https://example.supabase.co",
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_example",
  NEXT_PUBLIC_REPOSITORY_MODE: "supabase",
  DATA_GO_KR_SERVICE_KEY: "example",
  SUPABASE_SECRET_KEY: "example",
  TELEMETRY_INGEST_TOKEN: "example",
  TELEMETRY_STORAGE_MODE: "supabase",
};

describe("deployment environment validation", () => {
  it("accepts a complete environment without exposing values", () => {
    expect(() => validateEnvironment(validEnvironment)).not.toThrow();
  });

  it("lists missing variable names", () => {
    expect(() => validateEnvironment({})).toThrow(/NEXT_PUBLIC_KAKAO_MAP_KEY/);
  });

  it("rejects unsupported repository and storage modes", () => {
    expect(() => validateEnvironment({
      ...validEnvironment,
      NEXT_PUBLIC_REPOSITORY_MODE: "invalid",
      TELEMETRY_STORAGE_MODE: "invalid",
    })).toThrow(/mock 또는 supabase/);
  });
});
