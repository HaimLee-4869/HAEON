import { createClient } from "@supabase/supabase-js";

const APPLY = process.argv.includes("--apply");
const SOURCE = "demo_seed_202608";
const SEOUL_OFFSET = "+09:00";
const USER_CODES = ["AMA-0178", "AMA-0112", "AMA-0181", "AMA-0244", "AMA-0302", "AMA-0321"];
const USER_DETAILS = [
  ["AMA-0178", "김해원", "서귀포시 대정읍", "haenyeo", "TAEWAK-0178", "simulator", 33.2200, 126.2500],
  ["AMA-0112", "고미자", "제주시 한림읍", "haenyeo", "TAEWAK-0112", "lora", 33.4095, 126.2585],
  ["AMA-0181", "강춘자", "서귀포시 성산읍", "haenyeo", "TAEWAK-0181", "lora", 33.4550, 126.9260],
  ["AMA-0244", "이영숙", "서귀포시 안덕면", "haenyeo", "TAEWAK-0244", "lte", 33.2384, 126.2531],
  ["AMA-0302", "박정순", "제주시 구좌읍", "haenyeo", "TAEWAK-0302", "lte", 33.5282, 126.8314],
  ["AMA-0321", "문옥희", "서귀포시 표선면", "haenyeo", "TAEWAK-0321", "lte", 33.3267, 126.8328],
];

function required(name) {
  const value = process.env[name];
  if (!value) throw new Error(`Missing ${name}`);
  return value;
}

const supabase = createClient(
  required("NEXT_PUBLIC_SUPABASE_URL"),
  required("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY"),
  { auth: { persistSession: false } },
);

function iso(date, time) { return `${date}T${time}:00${SEOUL_OFFSET}`; }
function addMinutes(value, minutes) { return new Date(Date.parse(value) + minutes * 60_000).toISOString(); }
function point(longitude, latitude) { return `POINT(${longitude} ${latitude})`; }
function levelFor(score) { return score < 30 ? "safe" : score < 60 ? "caution" : score < 80 ? "warning" : "danger"; }

async function selectAll(table, columns = "*") {
  const { data, error } = await supabase.from(table).select(columns).limit(10_000);
  if (error) throw new Error(`${table} 조회 실패: ${error.message}`);
  return data ?? [];
}

async function insertRows(table, rows) {
  if (!APPLY || rows.length === 0) return;
  for (let index = 0; index < rows.length; index += 200) {
    const { error } = await supabase.from(table).insert(rows.slice(index, index + 200));
    if (error) throw new Error(`${table} INSERT 실패: ${error.message}`);
  }
}

function sessionPlan() {
  const june = ["06-02","06-05","06-09","06-12","06-16","06-19","06-23","06-26","06-28","06-30"];
  const july = ["07-02","07-04","07-06","07-08","07-10","07-12","07-14","07-16","07-18","07-20","07-22","07-24","07-26","07-28","07-30"];
  const augustEarly = ["08-01","08-02","08-03","08-04","08-05","08-06","08-07","08-08","08-09"];
  const recent = ["08-10","08-11","08-12","08-13","08-14","08-15"];
  const result = [];
  [...june, ...july, ...augustEarly, ...recent].forEach((day, dayIndex) => {
    const year = `2026-${day}`;
    result.push({ date: year, userIndex: dayIndex % 6 }, { date: year, userIndex: (dayIndex + 3) % 6 });
  });
  result.push(
    { date: "2026-08-16", userIndex: 0, start: "07:10", duration: 190 },
    { date: "2026-08-16", userIndex: 2, start: "08:00", duration: 155 },
    { date: "2026-08-16", userIndex: 4, start: "13:20", active: true },
  );
  return result;
}

function riskFactors(score, ordinal) {
  const factors = [];
  if (score >= 80) factors.push({ code: "emergency_button", category: "device", score: 60, description: "긴급 버튼 신호" }, { code: "communication_delayed", category: "device", score: 20, description: "마지막 통신 후 34분 경과" });
  else if (score >= 60) factors.push({ code: ordinal % 2 ? "high_wave" : "prolonged_inactivity", category: ordinal % 2 ? "weather" : "activity", score, description: ordinal % 2 ? "최대 파고 2.1m" : "마지막 움직임 이후 64분 경과" });
  else if (score >= 30) factors.push({ code: ordinal % 3 ? "strong_wind" : "communication_delayed", category: ordinal % 3 ? "weather" : "device", score, description: ordinal % 3 ? "최대 풍속 8.6m/s" : "마지막 통신 후 18분 경과" });
  return { source: SOURCE, factors, windSpeedMps: score >= 30 ? 8.6 : 4.2, waveHeightM: score >= 60 ? 2.1 : 0.8, isInDangerZone: false };
}

async function main() {
  const auth = await supabase.auth.signInWithPassword({ email: required("E2E_TEST_EMAIL"), password: required("E2E_TEST_PASSWORD") });
  if (auth.error) throw new Error(`로그인 실패: ${auth.error.message}`);

  const organizations = await selectAll("organizations");
  if (organizations.length === 0) throw new Error("사용 가능한 기존 organization이 없습니다.");
  const organizationId = organizations[0].id;
  let people = await selectAll("haenyeo");
  let devices = await selectAll("devices");

  const peopleToInsert = USER_DETAILS.filter(([code]) => !people.some((row) => row.user_code === code)).map(([user_code, display_name, activity_region, user_type]) => ({ organization_id: organizationId, user_code, display_name, activity_region, user_type, status: "active" }));
  await insertRows("haenyeo", peopleToInsert);
  if (APPLY) people = await selectAll("haenyeo");
  const personByCode = new Map(people.map((row) => [row.user_code, row]));
  if (!APPLY) for (const detail of USER_DETAILS) if (!personByCode.has(detail[0])) personByCode.set(detail[0], { id: `pending:${detail[0]}`, user_code: detail[0] });

  const devicesToInsert = USER_DETAILS.filter(([, , , , code]) => !devices.some((row) => row.device_code === code)).map(([userCode, , , , device_code, network_type]) => ({ device_code, device_type: "smart_taewak", network_type, status: "online", battery_level: 88, assigned_haenyeo_id: personByCode.get(userCode).id }));
  await insertRows("devices", devicesToInsert);
  if (APPLY) devices = await selectAll("devices");
  const deviceByCode = new Map(devices.map((row) => [row.device_code, row]));
  if (!APPLY) for (const detail of USER_DETAILS) if (!deviceByCode.has(detail[4])) deviceByCode.set(detail[4], { id: `pending:${detail[4]}`, device_code: detail[4] });

  const [existingSessions, existingLocations, existingRisks, existingAlerts] = await Promise.all([
    selectAll("work_sessions", "id,haenyeo_id,device_id,started_at"),
    selectAll("device_locations", "id,device_id,measured_at,raw_payload"),
    selectAll("risk_scores", "id,haenyeo_id,calculated_at,factors"),
    selectAll("alerts", "id,haenyeo_id,occurred_at,type"),
  ]);
  const sessionKeys = new Set(existingSessions.map((row) => `${row.device_id}|${row.started_at}`));
  const locationKeys = new Set(existingLocations.map((row) => `${row.device_id}|${row.measured_at}`));
  const riskKeys = new Set(existingRisks.map((row) => `${row.haenyeo_id}|${row.calculated_at}`));
  const alertKeys = new Set(existingAlerts.map((row) => `${row.haenyeo_id}|${row.occurred_at}|${row.type}`));

  const sessions = [], locations = [], risks = [];
  const plan = sessionPlan();
  plan.forEach((item, sessionIndex) => {
    const detail = USER_DETAILS[item.userIndex];
    const person = personByCode.get(detail[0]); const device = deviceByCode.get(detail[4]);
    const startTime = item.start ?? `${String(6 + (sessionIndex % 3)).padStart(2, "0")}:${sessionIndex % 2 ? "20" : "50"}`;
    const startedAt = iso(item.date, startTime);
    const duration = item.duration ?? 105 + ((sessionIndex * 37) % 170);
    const endedAt = item.active ? null : addMinutes(startedAt, duration);
    if (!sessionKeys.has(`${device.id}|${new Date(startedAt).toISOString()}`)) sessions.push({ haenyeo_id: person.id, device_id: device.id, started_at: startedAt, ended_at: endedAt, departure_location: point(detail[7], detail[6]), returned_safely: item.active ? null : true, status: item.active ? "active" : "completed" });

    const pointCount = item.active ? 7 : 9;
    for (let p = 0; p < pointCount; p++) {
      const fraction = p / (pointCount - 1); const outward = Math.sin(Math.PI * fraction);
      const latitude = detail[6] - outward * (0.0045 + item.userIndex * 0.00015) + Math.sin(p * 1.7) * 0.00018;
      const longitude = detail[7] + outward * (0.0058 + item.userIndex * 0.00012) + Math.cos(p * 1.3) * 0.00018;
      const measuredAt = addMinutes(startedAt, Math.round((item.active ? 180 : duration) * fraction));
      const key = `${device.id}|${measuredAt}`;
      if (!locationKeys.has(key)) locations.push({ device_id: device.id, haenyeo_id: person.id, latitude, longitude, location: point(longitude, latitude), speed_kmh: p === 0 || p === pointCount - 1 ? 0.4 : (p < 3 || p > pointCount - 4 ? 2.1 : 0.7), activity_status: p === 0 ? "departing" : p === pointCount - 1 ? (item.active ? "working" : "returned") : p < 3 ? "moving" : p > pointCount - 4 ? "returning" : "diving", measured_at: measuredAt, signal_strength: -67 - (p % 4) * 3, emergency_button: false, raw_payload: { source: SOURCE, session_ordinal: sessionIndex, point_ordinal: p, battery_level: 96 - p * 3 } });
    }
    for (let r = 0; r < 3; r++) {
      const calculatedAt = addMinutes(startedAt, Math.round((item.active ? 175 : duration) * ((r + 1) / 3)));
      const ordinal = sessionIndex * 3 + r; const bucket = ordinal % 100;
      let score = bucket < 70 ? 8 + (ordinal % 18) : bucket < 90 ? 32 + (ordinal % 20) : bucket < 98 ? 62 + (ordinal % 14) : 84 + (ordinal % 9);
      if (detail[0] === "AMA-0178" && item.date === "2026-08-16" && r === 2) score = 14;
      else if (detail[0] === "AMA-0178" && [17, 41].includes(sessionIndex) && r === 1) score = sessionIndex === 17 ? 46 : 68;
      if (!riskKeys.has(`${person.id}|${calculatedAt}`)) risks.push({ haenyeo_id: person.id, device_id: device.id, score, level: levelFor(score), factors: riskFactors(score, ordinal), calculated_at: calculatedAt });
    }
  });

  const alertDates = ["2026-06-09","2026-06-19","2026-06-28","2026-07-04","2026-07-10","2026-07-16","2026-07-20","2026-07-24","2026-07-28","2026-08-02","2026-08-05","2026-08-07","2026-08-08","2026-08-11","2026-08-12","2026-08-14","2026-08-15","2026-08-16"];
  const alertTemplates = [
    ["danger_zone_entry", "warning", "위험구역 접근", "지정 작업 경계 인근 접근이 감지되었습니다."],
    ["severe_weather", "caution", "기상 악화 주의", "연안 풍속과 파고가 높아져 주의가 필요합니다."],
    ["communication_delayed", "warning", "통신 지연", "장치 통신이 평소보다 지연되었습니다."],
    ["prolonged_inactivity", "warning", "장시간 무활동", "일정 시간 움직임이 감지되지 않았습니다."],
    ["low_battery", "caution", "장치 배터리 부족", "작업 종료 전 장치 충전 상태를 확인하세요."],
  ];
  const alerts = [];
  alertDates.forEach((date, index) => {
    const detail = USER_DETAILS[index % 6]; const person = personByCode.get(detail[0]); const device = deviceByCode.get(detail[4]);
    const emergency = index === 5 || index === 11;
    const template = emergency ? ["emergency_button", "danger", "긴급 버튼 신호", "긴급 버튼이 눌려 즉시 확인이 필요합니다."] : alertTemplates[index % alertTemplates.length];
    const occurredAt = iso(date, index === alertDates.length - 1 ? "15:05" : `${String(9 + index % 5).padStart(2,"0")}:15`);
    const recent = date >= "2026-08-10"; const status = recent ? (["resolved","acknowledged","responding","open","resolved"][index % 5]) : "resolved";
    const acknowledgedAt = status === "open" ? null : addMinutes(occurredAt, 4 + index % 6);
    const responseStartedAt = ["responding","resolved"].includes(status) ? addMinutes(occurredAt, 12 + index % 8) : null;
    const resolvedAt = status === "resolved" ? addMinutes(occurredAt, 28 + index % 20) : null;
    if (!alertKeys.has(`${person.id}|${new Date(occurredAt).toISOString()}|${template[0]}`)) alerts.push({ haenyeo_id: person.id, device_id: device.id, type: template[0], severity: template[1], title: template[2], message: template[3], location: point(detail[7] + 0.003, detail[6] - 0.003), status, occurred_at: occurredAt, acknowledged_at: acknowledgedAt, response_started_at: responseStartedAt, resolved_at: resolvedAt });
  });

  const summary = { mode: APPLY ? "apply" : "dry-run", period: "2026-06-01~2026-08-16", users: USER_CODES.length, insert: { haenyeo: peopleToInsert.length, devices: devicesToInsert.length, work_sessions: sessions.length, device_locations: locations.length, risk_scores: risks.length, alerts: alerts.length }, update: 0 };
  console.log(JSON.stringify(summary, null, 2));
  await insertRows("work_sessions", sessions);
  await insertRows("device_locations", locations);
  await insertRows("risk_scores", risks);
  await insertRows("alerts", alerts);
}

await main();
