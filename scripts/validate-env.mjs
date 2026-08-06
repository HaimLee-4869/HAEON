const PUBLIC_VARIABLES = [
  "NEXT_PUBLIC_KAKAO_MAP_KEY",
  "NEXT_PUBLIC_SUPABASE_URL",
  "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
  "NEXT_PUBLIC_REPOSITORY_MODE",
];

const SERVER_VARIABLES = [
  "DATA_GO_KR_SERVICE_KEY",
  "SUPABASE_SECRET_KEY",
  "TELEMETRY_INGEST_TOKEN",
  "TELEMETRY_STORAGE_MODE",
];

/** @param {Record<string, string | undefined>} env */
export function validateEnvironment(env = process.env) {
  const missing = [...PUBLIC_VARIABLES, ...SERVER_VARIABLES].filter((name) => !env[name]?.trim());
  const errors = missing.map((name) => `${name}: 값이 설정되지 않았습니다.`);

  if (env.NEXT_PUBLIC_REPOSITORY_MODE && !["mock", "supabase"].includes(env.NEXT_PUBLIC_REPOSITORY_MODE)) {
    errors.push("NEXT_PUBLIC_REPOSITORY_MODE: mock 또는 supabase여야 합니다.");
  }
  if (env.TELEMETRY_STORAGE_MODE && !["mock", "supabase"].includes(env.TELEMETRY_STORAGE_MODE)) {
    errors.push("TELEMETRY_STORAGE_MODE: mock 또는 supabase여야 합니다.");
  }
  if (env.NEXT_PUBLIC_SUPABASE_URL) {
    try {
      const url = new URL(env.NEXT_PUBLIC_SUPABASE_URL);
      if (url.protocol !== "https:" || !url.hostname.endsWith(".supabase.co")) throw new Error();
    } catch {
      errors.push("NEXT_PUBLIC_SUPABASE_URL: HTTPS Supabase 프로젝트 URL이어야 합니다.");
    }
  }

  if (errors.length > 0) {
    throw new Error(`환경변수 검증에 실패했습니다:\n- ${errors.join("\n- ")}`);
  }
}

if (process.argv[1] && import.meta.url === new URL(`file:///${process.argv[1].replaceAll("\\", "/")}`).href) {
  try {
    validateEnvironment();
    process.stdout.write("필수 환경변수 구성이 유효합니다.\n");
  } catch (error) {
    process.stderr.write(`${error instanceof Error ? error.message : "환경변수 검증에 실패했습니다."}\n`);
    process.exitCode = 1;
  }
}
