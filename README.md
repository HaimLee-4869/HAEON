# HAEON:SAFE

> AI 기반 스마트 태왁을 활용한 해녀 안전관리 및 위험 대응 플랫폼

**HAEON:SAFE**는 스마트 태왁에서 수집되는 위치·활동·장치 데이터를 기상·해양 공공데이터와 결합하여 해녀의 작업 상태를 실시간으로 관제하고, 위험 상황을 조기에 감지하는 해양안전 플랫폼입니다.

GPS 기반 위치 추적, 활동 상태 분석, 위험구역 접근 감지, 해양환경 위험도 분석, 실시간 알림 및 대응 이력 관리를 하나의 통합 대시보드에서 제공합니다.

- 서비스 URL: [https://haeon-safe.vercel.app](https://haeon-safe.vercel.app)
- 운영 주체: 섬루션
- 서비스 대상: 해녀, 고령 어업인, 어촌계, 안전관리자, 복지·돌봄기관

---

## 1. 프로젝트 개요

고령 해녀의 해상 작업은 갑작스러운 기상 변화, 높은 파고, 강한 유속, 장시간 무활동, 위험구역 접근, 통신 두절 등 다양한 위험요인에 노출되어 있습니다.

기존 안전관리는 사고 발생 이후 신고와 구조에 의존하는 경우가 많아, 위험 징후를 사전에 파악하고 공동으로 대응할 수 있는 관제체계가 필요합니다.

HAEON:SAFE는 다음 데이터를 통합합니다.

- 스마트 태왁의 GPS 위치 및 이동 정보
- 작업 상태와 활동 패턴
- 배터리 및 통신 상태
- 기상특보와 단기예보
- 파고·파주기·유향·유속
- 수온·조위·조석 정보
- 위험구역 접근 여부
- 긴급신호 및 알림 대응 이력

이를 기반으로 위험요인을 실시간 분석하고, 관제 담당자가 신속하게 상황을 확인하고 대응할 수 있도록 지원합니다.

---

## 2. 핵심 기능

### 실시간 위치 관제

- 해녀와 배정된 스마트 태왁의 최신 위치 확인
- 위치·속도·활동 상태 실시간 갱신
- 마지막 통신 시각 및 배터리 상태 확인
- 위험단계별 지도 마커 표시
- 정상 작업, 위험구역 접근, 긴급 대응 상태 필터링
- 조직과 사용자 권한에 따른 관제 범위 분리

### 실시간 위험 분석

스마트 태왁 데이터와 공공데이터를 결합하여 0~100점의 규칙 기반 위험점수를 산출합니다.

주요 분석요인:

- 기상특보 발효
- 강수량 및 강수확률
- 높은 풍속
- 높은 파고
- 강한 유속
- 저수온
- 위험구역 접근
- 장시간 무활동
- 작업시간 초과
- 비정상 이동속도
- 통신 지연 및 통신 두절
- 낮은 배터리
- 긴급 버튼 입력

현재 위험점수는 사고 발생 확률이 아닌, 감지된 위험요인의 가중치를 합산한 **실시간 위험도 지표**입니다.

### 위험 알림 및 대응 관리

- 위험 상황 감지 시 플랫폼 알림 생성
- 신규 알림 Realtime 반영
- 알림 확인 처리
- 대응 진행 상태 기록
- 해결 완료 처리
- 담당자 및 처리 시각 저장
- 조직 권한에 따른 알림 접근 제한

알림 처리 흐름:

```text
위험 감지
→ 플랫폼 알림 생성
→ 담당자 확인
→ 대응 진행
→ 해결 완료
```

### 활동 데이터 기록 및 분석

- 사용자별 작업 이력
- 작업 참여 인원
- 평균 작업시간
- 활동 세션 수
- 총 이동거리
- 위험점수 변화
- 위험단계별 발생 현황
- 알림 발생 건수
- 장치 연결률
- 평균 배터리
- 최근 작업 이력

분석 기간:

- 오늘
- 최근 7일
- 최근 30일

### 통합 관제

- 해녀·장치·위치·위험정보 통합 조회
- 조직별 운영 현황 관리
- 장치 연결 및 통신 상태 확인
- 공공데이터 연계 상태 확인
- 관리자·운영자 역할 기반 접근 제어
- Supabase Realtime 기반 화면 자동 갱신

---

## 3. 서비스 화면

| 경로 | 주요 기능 |
|---|---|
| `/dashboard` | 위치 관제, 실시간 알림, 해양환경 현황, 주요 운영지표 |
| `/monitoring` | 해녀·스마트 태왁 위치 및 장치 상태 모니터링 |
| `/risk` | 공공데이터 기반 실시간 위험 분석 및 위험요인 확인 |
| `/alerts` | 알림 확인, 대응 진행, 해결 상태 관리 |
| `/analytics` | 활동·위험·알림·장치 데이터 분석 |
| `/operations` | 사용자·장치·작업 운영 현황 관리 |
| `/settings` | 계정, 조직 및 시스템 설정 |

---

## 4. 공공데이터 연계

HAEON:SAFE는 기상청과 국립해양조사원의 공공데이터를 서버 API를 통해 수집합니다.

공공데이터 인증키는 서버에서만 사용되며 브라우저에 직접 노출되지 않습니다.

### 연계 데이터 8종

| 구분 | 제공기관 | 주요 데이터 | 활용 |
|---|---|---|---|
| 기상특보 | 기상청 | 특보명, 단계, 대상 지역, 발표 시각 | 대시보드 알림, 위험점수 |
| 단기예보 | 기상청 | 강수량, 강수확률, 예보 풍속 | 환경정보, 강수·풍속 위험분석 |
| 파랑관측 | 국립해양조사원 | 파고, 파주기, 파향 | 해양환경 정보, 파고 위험분석 |
| 조류관측 | 국립해양조사원 | 유향, 유속 | 조류 정보, 유속 위험분석 |
| 조위관측 | 국립해양조사원 | 조위, 수온 | 해양환경 정보, 저수온 위험분석 |
| 조석예보 | 국립해양조사원 | 고조·저조 시각, 예측 조위 | 다음 조석 정보 |
| 해양관측부이 | 국립해양조사원 | 풍속, 파고, 수온, 기온 | 우선 관측값, 환경 위험분석 |
| 해상예보 | 기상청 | 해역별 해상예보 문구 | 대시보드 및 위험분석 화면 |

### API Routes

```text
GET /api/public-data/weather-alert
GET /api/public-data/short-term-forecast
GET /api/public-data/wave-observation
GET /api/public-data/tidal-current
GET /api/public-data/tidal-observation
GET /api/public-data/tide-forecast
GET /api/public-data/ocean-buoy
GET /api/public-data/marine-forecast
GET /api/public-data/health
```

### 데이터 상태 처리

공공데이터는 다음 상태를 구분하여 처리합니다.

- `success`: 정상 관측 데이터
- `no_data`: 정상 요청이지만 현재 제공되는 관측값이 없음
- `error`: 네트워크, 인증 또는 원천 API 장애
- `최근 정상값`: 현재 데이터가 없을 때 마지막 정상 수신값 표시

관측값이 없는 경우 임의의 숫자로 대체하지 않으며, 해당 위험요인의 점수를 가산하지 않습니다.

---

## 5. 시스템 아키텍처

```text
┌─────────────────────────────┐
│ 스마트 태왁 / GPS 장치       │
│ 위치 · 활동 · 배터리 · 통신   │
└──────────────┬──────────────┘
               │ Telemetry
               ▼
┌─────────────────────────────┐
│ Next.js Telemetry API       │
│ POST /api/telemetry         │
│ 인증 · 검증 · 중복 처리      │
└──────────────┬──────────────┘
               │ RPC
               ▼
┌─────────────────────────────┐
│ Supabase                    │
│ PostgreSQL · Auth · RLS     │
│ Realtime · Storage Layer    │
└──────────────┬──────────────┘
               │
               ├───────────────┐
               ▼               ▼
┌──────────────────┐  ┌──────────────────┐
│ 위험분석 엔진     │  │ 공공데이터 API   │
│ 0~100 위험점수   │  │ 기상·해양 8종    │
└────────┬─────────┘  └────────┬─────────┘
         └────────────┬─────────┘
                      ▼
┌─────────────────────────────┐
│ HAEON:SAFE 관제 플랫폼       │
│ 지도 · 위험 · 알림 · 분석     │
└─────────────────────────────┘
```

---

## 6. 텔레메트리 처리 흐름

```text
장치 데이터 수신
→ Bearer Token 인증
→ Payload 유효성 검사
→ 장치 및 사용자 배정 확인
→ Sequence 중복·충돌·역전 검사
→ 위치정보 저장
→ 장치 상태 갱신
→ 위험점수 계산
→ 위험 알림 생성
→ Supabase Realtime 발행
→ 관제화면 자동 갱신
```

### Telemetry Endpoint

```http
POST /api/telemetry
Authorization: Bearer {TELEMETRY_INGEST_TOKEN}
Content-Type: application/json
```

주요 Payload:

```json
{
  "deviceCode": "TAEWAK-0001",
  "userCode": "AMA-0001",
  "latitude": 33.2456,
  "longitude": 126.5632,
  "speedKmh": 2.4,
  "batteryLevel": 84,
  "signalStrength": -72,
  "activityStatus": "MOVING",
  "emergencyButton": false,
  "measuredAt": "2026-08-07T01:30:00.000Z",
  "sequenceNumber": 1000
}
```

주요 응답:

| HTTP | 의미 |
|---:|---|
| `202` | 신규 데이터 정상 수신 |
| `200` | 동일 데이터 중복 수신 |
| `401` | 인증 실패 |
| `404` | 등록되지 않은 장치 |
| `409` | Sequence 충돌 또는 오래된 데이터 |
| `422` | Payload 검증 실패 |

---

## 7. 기술 스택

### Frontend

- Next.js 16
- React
- TypeScript
- App Router
- Tailwind CSS
- Lucide React
- Kakao Maps JavaScript SDK
- React Hooks
- Supabase Browser Client

### Backend

- Next.js Route Handlers
- Node.js
- Supabase PostgreSQL
- Supabase Auth
- Supabase Realtime
- PostgreSQL RPC
- Row Level Security
- Public Data API Proxy

### Data & Infrastructure

- Supabase
- Vercel
- Kakao Maps
- 공공데이터포털
- 기상청 Open API
- 국립해양조사원 Open API

### Testing & Quality

- Vitest
- Playwright
- TypeScript type checking
- ESLint
- npm audit
- Custom environment validation
- Custom security static check
- Production build validation

---

## 8. 인증 및 권한

Supabase Auth와 Row Level Security를 사용합니다.

### 역할

| 역할 | 접근 범위 |
|---|---|
| `super_admin` | 전체 조직과 전체 운영 데이터 |
| `organization_admin` | 소속 조직 관리 |
| `operator` | 소속 조직의 관제·알림·운영 데이터 |
| `viewer` | 허용된 데이터 읽기 |

사용자는 자신의 소속 조직 범위 내에서만 해녀, 장치, 위치, 위험점수, 알림 및 분석 데이터를 조회할 수 있습니다.

서버용 Secret Key는 브라우저에 노출되지 않으며, 관리자 작업과 텔레메트리 저장 경로에서만 사용됩니다.

---

## 9. Realtime 구조

HAEON:SAFE는 다음 테이블의 변경사항을 실시간으로 구독합니다.

```text
device_locations  INSERT
risk_scores       INSERT
alerts            INSERT / UPDATE
devices           UPDATE
```

Realtime 이벤트 수신 후 현재 사용자의 조직 권한을 다시 적용하여 Repository 데이터를 재조회합니다.

### 안정성 처리

- 이벤트 중복 제거
- 오래된 이벤트 무시
- 페이지 이동 시 단일 채널 유지
- React Strict Mode 중복 구독 방지
- 연결 오류 시 자동 재연결
- Realtime 장애 시 Polling fallback
- 컴포넌트 해제 시 채널 정리

---

## 10. 데이터베이스

주요 테이블:

| 테이블 | 용도 |
|---|---|
| `organizations` | 운영 조직 |
| `profiles` | 사용자 프로필 |
| `organization_memberships` | 사용자 역할과 조직 연결 |
| `haenyeo` | 해녀 및 관제 대상자 |
| `devices` | 스마트 태왁 장치 |
| `device_locations` | 위치·활동·장치 텔레메트리 |
| `work_sessions` | 작업 세션 |
| `risk_scores` | 위험점수와 위험요인 |
| `alerts` | 위험 알림 및 대응 이력 |

Migration은 `supabase/migrations`에서 관리합니다.

주요 Migration:

```text
001_initial_schema
002_auth_and_rls
003_telemetry_ingestion
004_telemetry_ingestion_rpc
005_enable_realtime_publication
006_alert_response_workflow
007_restrict_rls_auto_enable
```

---

## 11. 프로젝트 구조

아래 구조는 주요 디렉터리를 중심으로 정리한 것입니다.

```text
HAEON/
├─ docs/
│  ├─ auth-and-rls.md
│  ├─ database-schema.md
│  ├─ deployment.md
│  ├─ e2e-testing.md
│  ├─ supabase-connection.md
│  └─ telemetry-protocol.md
│
├─ e2e/
│  ├─ api.spec.ts
│  ├─ auth-navigation.spec.ts
│  └─ layout-regression.spec.ts
│
├─ fixtures/
│  └─ telemetry/
│     ├─ communication-loss.json
│     ├─ danger-zone-entry.json
│     ├─ long-stationary.json
│     ├─ low-battery.json
│     ├─ normal-movement.json
│     └─ README.md
│
├─ scripts/
│  ├─ run-e2e.mjs
│  ├─ security-check.mjs
│  ├─ telemetry-simulator.mjs
│  ├─ validate-env.mjs
│  ├─ validate-env.test.ts
│  └─ verify-public-data.mjs
│
├─ src/
│  ├─ app/
│  │  ├─ (platform)/
│  │  │  ├─ dashboard/
│  │  │  ├─ monitoring/
│  │  │  ├─ risk/
│  │  │  ├─ alerts/
│  │  │  ├─ analytics/
│  │  │  ├─ operations/
│  │  │  └─ settings/
│  │  ├─ api/
│  │  │  ├─ telemetry/
│  │  │  └─ public-data/
│  │  ├─ auth/
│  │  │  └─ callback/
│  │  ├─ login/
│  │  ├─ globals.css
│  │  ├─ layout.tsx
│  │  └─ page.tsx
│  │
│  ├─ components/
│  │  ├─ app-shell.tsx
│  │  ├─ sidebar.tsx
│  │  ├─ topbar.tsx
│  │  ├─ realtime-provider.tsx
│  │  ├─ monitoring-dashboard.tsx
│  │  ├─ monitoring-map.tsx
│  │  ├─ risk-prediction-dashboard.tsx
│  │  └─ analytics-dashboard.tsx
│  │
│  ├─ data/
│  ├─ domain/
│  │  ├─ risk/
│  │  └─ telemetry/
│  │
│  ├─ hooks/
│  │  ├─ use-monitoring-snapshot.ts
│  │  ├─ use-public-data.ts
│  │  ├─ use-repository-snapshot.ts
│  │  └─ use-risk-snapshot.ts
│  │
│  ├─ lib/
│  │  ├─ auth/
│  │  ├─ public-data/
│  │  ├─ repositories/
│  │  ├─ supabase/
│  │  └─ telemetry/
│  │
│  ├─ types/
│  └─ proxy.ts
│
├─ supabase/
│  ├─ migrations/
│  └─ seed.sql
│
├─ .env.example
├─ .gitignore
├─ eslint.config.mjs
├─ next.config.ts
├─ package.json
├─ package-lock.json
├─ playwright.config.ts
├─ postcss.config.mjs
├─ tsconfig.json
├─ vitest.config.mts
└─ README.md
```

---

## 12. 로컬 실행

### 요구사항

- Node.js 20 이상
- npm
- Supabase 프로젝트
- Kakao Maps JavaScript Key
- 공공데이터포털 Service Key

### 설치

```bash
git clone https://github.com/HaimLee-4869/HAEON.git
cd HAEON
npm ci
```

### 환경변수

`.env.example`을 참고하여 `.env.local`을 생성합니다.

```env
NEXT_PUBLIC_KAKAO_MAP_KEY=
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=
NEXT_PUBLIC_REPOSITORY_MODE=supabase

DATA_GO_KR_SERVICE_KEY=
SUPABASE_SECRET_KEY=
TELEMETRY_INGEST_TOKEN=
TELEMETRY_STORAGE_MODE=supabase
```

환경변수 검사:

```bash
node --env-file=.env.local scripts/validate-env.mjs
```

### 개발 서버

```bash
npm run dev
```

기본 접속 주소:

```text
http://localhost:3000
```

---

## 13. 텔레메트리 시뮬레이터

실제 하드웨어 연동 전에도 동일한 API 규격으로 전체 데이터 파이프라인을 검증할 수 있습니다.

```bash
TOKEN=$(sed -n 's/^TELEMETRY_INGEST_TOKEN=//p' .env.local)

node scripts/telemetry-simulator.mjs \
  --scenario normal-movement \
  --device-code TAEWAK-0001 \
  --user-code AMA-0001 \
  --sequence-start 1000 \
  --endpoint http://localhost:3000/api/telemetry \
  --token "$TOKEN"
```

지원 옵션:

```text
--scenario
--device-code
--user-code
--sequence-start
--endpoint
--token
```

환경변수로도 테스트 장치를 지정할 수 있습니다.

```env
TELEMETRY_TEST_DEVICE_CODE=
TELEMETRY_TEST_USER_CODE=
```

---

## 14. 테스트

### TypeScript

```bash
npm run typecheck
```

### ESLint

```bash
npm run lint
```

### 단위 테스트

```bash
npm test
```

### E2E 테스트

```bash
npx playwright install chromium
npm run test:e2e
```

E2E 인증 테스트가 필요한 경우 로컬 `.env.local`에만 다음 값을 설정합니다.

```env
E2E_TEST_EMAIL=
E2E_TEST_PASSWORD=
```

### Production Build

```bash
npm run build
```

### 보안 점검

```bash
npm run security-check
npm audit
```

---

## 15. 배포

본 프로젝트는 Vercel에 배포됩니다.

Production Branch:

```text
main
```

`main` 브랜치에 변경사항이 Push되면 Vercel Production 배포가 자동으로 실행됩니다.

### Vercel 환경변수

```text
NEXT_PUBLIC_KAKAO_MAP_KEY
NEXT_PUBLIC_SUPABASE_URL
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
NEXT_PUBLIC_REPOSITORY_MODE
DATA_GO_KR_SERVICE_KEY
SUPABASE_SECRET_KEY
TELEMETRY_INGEST_TOKEN
TELEMETRY_STORAGE_MODE
```

### 외부 서비스 URL 설정

Kakao Developers JavaScript SDK 도메인:

```text
https://haeon-safe.vercel.app
```

Supabase Site URL:

```text
https://haeon-safe.vercel.app
```

Supabase Redirect URL:

```text
https://haeon-safe.vercel.app/auth/callback
```

---

## 16. 향후 고도화 계획

### 하드웨어

- 실제 GPS 모듈 연동
- LoRaWAN 통신 모듈 연동
- 해안 LoRaWAN 게이트웨이 구축
- 방수·충격·염수 환경 실증
- 장치 배터리 최적화
- 긴급 버튼 및 센서 연계

### 데이터 및 분석

- 개인별 정상 이동패턴 학습
- 장시간 체류 및 이상행동 탐지
- 이동경로 이탈 분석
- 사용자별 위험 임계치 최적화
- 사고·구조 이력 기반 모델 고도화
- 위험분석 정확도 및 재현율 검증

### 대응체계

- 가족·어촌계·복지사 문자 알림
- 카카오 알림톡 또는 앱 Push
- 비상 연락망 단계적 전파
- 현장 담당자 배정
- 구조기관 연계
- 대응시간 및 구조성과 분석

### 관제 확장

- 공공 해양관측소 지도 레이어
- 작업구역 설정 및 Geofencing
- 해녀별 작업계획 관리
- 모바일 관제화면
- 다지역·다조직 운영
- 제주 실증 이후 전국 어촌지역 확장

---

## 17. 프로젝트 방향

HAEON:SAFE의 목표는 사고 발생 이후 위치를 확인하는 시스템이 아니라, 위치·활동·환경 데이터를 종합해 위험징후를 먼저 감지하고 공동 대응을 가능하게 하는 것입니다.

> 사고 이후 발견이 아니라, 위험 이전 대응.

---

## 18. 보안 유의사항

다음 정보는 Git 저장소에 커밋하지 않습니다.

- `.env.local`
- Supabase Secret Key
- 공공데이터 Service Key
- Telemetry Ingest Token
- 테스트 계정 비밀번호

서버 전용 환경변수에는 `NEXT_PUBLIC_` 접두사를 사용하지 않습니다.

```text
DATA_GO_KR_SERVICE_KEY
SUPABASE_SECRET_KEY
TELEMETRY_INGEST_TOKEN
```

---

## 19. 운영 주체

**섬루션**

해양환경과 지역사회 문제를 기술로 해결하며, 해녀와 고령 어업인의 안전한 작업환경을 위한 데이터 기반 해양안전 솔루션을 개발합니다.
