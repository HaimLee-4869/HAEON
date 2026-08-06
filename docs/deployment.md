# Vercel 배포 준비

## 환경변수

Vercel의 Project Settings → Environment Variables에서 아래 값을 Production, Preview에 각각 등록한다. 값은 저장소, 문서, 빌드 로그에 기록하지 않는다.

| 변수 | 노출 범위 | 용도 |
| --- | --- | --- |
| `NEXT_PUBLIC_KAKAO_MAP_KEY` | 브라우저 | Kakao Maps JavaScript 키 |
| `NEXT_PUBLIC_SUPABASE_URL` | 브라우저/서버 | Supabase 프로젝트 URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | 브라우저/서버 | Supabase publishable key |
| `NEXT_PUBLIC_REPOSITORY_MODE` | 브라우저 | 운영에서는 `supabase` |
| `DATA_GO_KR_SERVICE_KEY` | 서버 전용 | 공공데이터포털 decoding 인증키 |
| `SUPABASE_SECRET_KEY` | 서버 전용 | 텔레메트리 저장용 Supabase secret key |
| `TELEMETRY_INGEST_TOKEN` | 서버 전용 | 텔레메트리 Bearer 인증 토큰 |
| `TELEMETRY_STORAGE_MODE` | 서버 전용 | 운영에서는 `supabase` |

`E2E_TEST_EMAIL`, `E2E_TEST_PASSWORD`는 테스트 실행 환경에만 둔다. Vercel 애플리케이션 환경변수로 등록하지 않는다. `NEXT_PUBLIC_` 접두사가 붙은 값은 브라우저 번들에 포함되므로 비밀값을 사용하면 안 된다.

배포 전 로컬에서 `npm run validate:env`로 누락 및 모드 값을 확인한다. 이 명령은 실제 값을 출력하지 않는다.

## 외부 서비스 수동 설정

1. Kakao Developers → 내 애플리케이션 → 플랫폼 → Web에 `https://<vercel-production-domain>`을 등록한다. Preview 배포에서 지도를 확인한다면 해당 Preview 도메인도 별도로 등록한다.
2. Supabase Dashboard → Authentication → URL Configuration에서 Site URL을 운영 URL로 지정하고 Redirect URLs에 `https://<vercel-production-domain>/auth/callback`을 추가한다. Preview 인증이 필요하면 제한된 Preview URL 패턴도 추가한다.
3. Vercel 배포 후 `/login`, 인증 리다이렉트, `/dashboard`, Kakao 지도, 공공데이터 상태를 확인한다.
4. 외부 송신기에서 운영 `/api/telemetry`로 최소 1건을 보내 202 또는 중복 시 200 응답과 Supabase 저장을 확인한다.

현재 애플리케이션에는 Vercel 고유 rewrites, headers, functions 설정이 필요하지 않아 `vercel.json`을 두지 않는다. Next.js 기본 빌드 설정을 사용한다.

## 배포 게이트

```powershell
npm run validate:env
npm run typecheck
npm run lint
npm test
npm run test:e2e
npm run build
npm run security:check
npm audit
git diff --check
```

`/api/public-data/health`는 운영 환경에서 의도적으로 404를 반환한다. 공공데이터 상세 진단은 로컬/CI 개발 서버에서 수행하고, 운영에서는 대시보드의 상태 표시로 확인한다.
