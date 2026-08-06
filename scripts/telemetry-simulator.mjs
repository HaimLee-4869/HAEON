#!/usr/bin/env node

import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const SCENARIOS = new Set([
  "normal-movement",
  "long-stationary",
  "danger-zone-entry",
  "communication-loss",
  "low-battery",
]);

const args = parseArgs(process.argv.slice(2));
if (args.help) {
  printHelp();
  process.exit(0);
}
if (!SCENARIOS.has(args.scenario)) {
  console.error(`Unknown scenario: ${args.scenario}`);
  printHelp();
  process.exit(1);
}

const fixtureUrl = new URL(`../fixtures/telemetry/${args.scenario}.json`, import.meta.url);
const fixture = JSON.parse(await readFile(fileURLToPath(fixtureUrl), "utf8"));
const startTime = Date.now();
const fixtureStartTime = Date.parse(fixture[0].measuredAt);
const startSequence = args.startSequence ?? fixture[0].sequenceNumber;

for (const [index, sample] of fixture.entries()) {
  const payload = {
    ...sample,
    ...(args.deviceCode ? { deviceCode: args.deviceCode } : {}),
    ...(args.userCode ? { userCode: args.userCode } : {}),
    measuredAt: new Date(startTime + Date.parse(sample.measuredAt) - fixtureStartTime).toISOString(),
    sequenceNumber: startSequence + (sample.sequenceNumber - fixture[0].sequenceNumber),
  };

  if (args.endpoint) {
    const response = await fetch(args.endpoint, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        ...(args.token ? { authorization: `Bearer ${args.token}` } : {}),
      },
      body: JSON.stringify(payload),
    });
    console.log(JSON.stringify({ sequenceNumber: payload.sequenceNumber, status: response.status }));
    if (!response.ok) process.exitCode = 1;
  } else {
    console.log(JSON.stringify(payload));
  }

  if (index < fixture.length - 1 && args.intervalMs > 0) {
    await new Promise((resolve) => setTimeout(resolve, args.intervalMs));
  }
}

function parseArgs(argv) {
  const result = {
    scenario: "normal-movement",
    intervalMs: 1_000,
    endpoint: "",
    token: process.env.TELEMETRY_INGEST_TOKEN ?? "",
    startSequence: undefined,
    deviceCode: process.env.TELEMETRY_TEST_DEVICE_CODE ?? "",
    userCode: process.env.TELEMETRY_TEST_USER_CODE ?? "",
    help: false,
  };
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === "--help" || arg === "-h") result.help = true;
    else if (arg === "--scenario") result.scenario = requiredValue(argv, ++index, arg);
    else if (arg === "--interval-ms") result.intervalMs = nonNegativeInteger(requiredValue(argv, ++index, arg), arg);
    else if (arg === "--endpoint") result.endpoint = requiredValue(argv, ++index, arg);
    else if (arg === "--token") result.token = requiredValue(argv, ++index, arg);
    else if (arg === "--sequence-start" || arg === "--start-sequence") result.startSequence = nonNegativeInteger(requiredValue(argv, ++index, arg), arg);
    else if (arg === "--device-code") result.deviceCode = requiredValue(argv, ++index, arg);
    else if (arg === "--user-code") result.userCode = requiredValue(argv, ++index, arg);
    else throw new Error(`Unknown argument: ${arg}`);
  }
  return result;
}

function requiredValue(argv, index, flag) {
  if (argv[index] === undefined) throw new Error(`${flag} requires a value`);
  return argv[index];
}

function nonNegativeInteger(value, flag) {
  const parsed = Number(value);
  if (!Number.isSafeInteger(parsed) || parsed < 0) throw new Error(`${flag} must be a non-negative integer`);
  return parsed;
}

function printHelp() {
  console.log(`Usage: node scripts/telemetry-simulator.mjs [options]

Options:
  --scenario <name>       normal-movement | long-stationary | danger-zone-entry |
                          communication-loss | low-battery
  --interval-ms <number>  Delay between payloads (default: 1000, use 0 for immediate)
  --sequence-start <n>    Override the first sequence number (--start-sequence is an alias)
  --device-code <code>    Override TELEMETRY_TEST_DEVICE_CODE or fixture deviceCode
  --user-code <code>      Override TELEMETRY_TEST_USER_CODE or fixture userCode
  --endpoint <url>        POST each payload; omitted means JSON Lines dry-run output
  --token <token>         Bearer token (default: TELEMETRY_INGEST_TOKEN)
  --help                  Show this help

Environment:
  TELEMETRY_TEST_DEVICE_CODE  Optional deviceCode override
  TELEMETRY_TEST_USER_CODE    Optional userCode override`);
}
