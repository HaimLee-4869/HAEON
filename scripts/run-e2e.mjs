import { spawn } from "node:child_process";
import { once } from "node:events";
import { createConnection } from "node:net";
import { resolve } from "node:path";

const host = "127.0.0.1";
const port = Number(process.env.E2E_PORT ?? 3100);
const origin = process.env.PLAYWRIGHT_BASE_URL ?? `http://${host}:${port}`;
const nextCli = resolve("node_modules/next/dist/bin/next");
const playwrightCli = resolve("node_modules/@playwright/test/cli.js");

function portIsListening() {
  return new Promise((resolveListening) => {
    const socket = createConnection({ host, port });
    socket.once("connect", () => { socket.destroy(); resolveListening(true); });
    socket.once("error", () => resolveListening(false));
    socket.setTimeout(1_000, () => { socket.destroy(); resolveListening(false); });
  });
}

async function waitForServer(server, timeoutMs = 120_000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (server.exitCode !== null) throw new Error(`Next.js 개발 서버가 일찍 종료되었습니다 (code ${server.exitCode}).`);
    try {
      const response = await fetch(`${origin}/login`, { signal: AbortSignal.timeout(5_000) });
      if (response.ok) return;
    } catch {
      // The server is still starting.
    }
    await new Promise((resolveWait) => setTimeout(resolveWait, 250));
  }
  throw new Error(`Next.js 개발 서버가 ${timeoutMs}ms 안에 준비되지 않았습니다.`);
}

async function stopServer(server) {
  if (server.exitCode !== null) return;
  server.kill("SIGTERM");
  const exited = once(server, "exit");
  const stoppedGracefully = await Promise.race([
    exited.then(() => true),
    new Promise((resolveWait) => setTimeout(() => resolveWait(false), 10_000)),
  ]);
  if (!stoppedGracefully && server.exitCode === null) {
    server.kill("SIGKILL");
    await once(server, "exit");
  }
}

async function runPlaywright() {
  const child = spawn(process.execPath, [playwrightCli, "test"], {
    env: { ...process.env, PLAYWRIGHT_BASE_URL: origin },
    stdio: "inherit",
    windowsHide: true,
  });
  const [code, signal] = await once(child, "exit");
  if (signal) throw new Error(`Playwright가 ${signal} 신호로 종료되었습니다.`);
  return code ?? 1;
}

let server;
let exitCode = 1;
try {
  if (!process.env.PLAYWRIGHT_BASE_URL) {
    if (await portIsListening()) {
      throw new Error(`${origin} 포트가 이미 사용 중입니다. 기존 서버를 종료한 뒤 다시 실행하세요.`);
    }
    server = spawn(process.execPath, [
      nextCli, "dev", "--webpack", "--hostname", host, "--port", String(port),
    ], { stdio: "inherit", windowsHide: true });
    await waitForServer(server);
  }
  exitCode = await runPlaywright();
} catch (error) {
  process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
} finally {
  if (server) await stopServer(server);
}

process.exitCode = exitCode;
