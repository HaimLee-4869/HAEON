import { spawn } from "node:child_process";

const port = "3219";
const origin = `http://127.0.0.1:${port}`;
const child = spawn(process.execPath, ["node_modules/next/dist/bin/next", "dev", "--hostname", "127.0.0.1", "--port", port], {
  env: { ...process.env, NODE_ENV: "development" }, stdio: ["ignore", "pipe", "pipe"], windowsHide: true,
});
child.stdout.pipe(process.stdout);
child.stderr.pipe(process.stderr);

async function waitForServer() {
  for (let attempt = 0; attempt < 60; attempt += 1) {
    try {
      const response = await fetch(origin, { signal: AbortSignal.timeout(1_000) });
      if (response.status < 500) return;
    } catch { /* server is still starting */ }
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  throw new Error("검증용 Next.js 서버가 시작되지 않았습니다.");
}

try {
  await waitForServer();
  const response = await fetch(`${origin}/api/public-data/health`, { signal: AbortSignal.timeout(60_000) });
  const payload = await response.json();
  console.log(JSON.stringify(payload, null, 2));
  if (!response.ok) process.exitCode = 1;
} finally {
  child.kill();
}
