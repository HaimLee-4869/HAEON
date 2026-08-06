import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { globSync } from "node:fs";

const failures = [];
const tracked = execFileSync("git", ["ls-files"], { encoding: "utf8" }).split(/\r?\n/);
if (tracked.includes(".env.local")) failures.push(".env.local이 Git 추적 대상입니다.");

const sourceFiles = globSync("{src,scripts,docs,e2e}/**/*.{ts,tsx,js,mjs,md}");
const publicSecretPattern = /NEXT_PUBLIC_[A-Z0-9_]*(?:SECRET|SERVICE_KEY|TOKEN|PASSWORD|PRIVATE)/g;
for (const file of sourceFiles) {
  const content = readFileSync(file, "utf8");
  const matches = content.match(publicSecretPattern) ?? [];
  for (const match of matches) failures.push(`${file}: public 변수명에 secret 후보가 있습니다 (${match}).`);
}

if (failures.length > 0) {
  process.stderr.write(`보안 점검 실패:\n- ${failures.join("\n- ")}\n`);
  process.exitCode = 1;
} else {
  process.stdout.write("보안 정적 점검을 통과했습니다.\n");
}
