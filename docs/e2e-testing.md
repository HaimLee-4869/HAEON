# E2E 테스트

## 준비

Playwright Chromium을 최초 한 번 설치한다.

```powershell
npx playwright install chromium
```

`.env.local` 또는 실행 프로세스의 환경에 애플리케이션 필수 변수와 아래 테스트 전용 변수를 설정한다.

```text
E2E_TEST_EMAIL=<dedicated-test-user>
E2E_TEST_PASSWORD=<test-user-password>
```

테스트 계정은 운영 관리자 계정과 분리하고 필요한 최소 역할만 부여한다. 계정 값은 커밋하거나 CI 로그에 출력하지 않는다. 텔레메트리 E2E에는 `TELEMETRY_INGEST_TOKEN`이 필요하며 로컬 저장소 모드로 안전하게 실행하려면 `TELEMETRY_STORAGE_MODE=mock`을 사용한다.

## 실행

```powershell
npm run test:e2e
```

기본 설정은 `127.0.0.1:3100`에서 개발 서버를 자동 시작한다. 이미 배포된 Preview를 검사할 때는 `PLAYWRIGHT_BASE_URL`을 해당 origin으로 설정한다. 단, 운영 빌드에서는 `/api/public-data/health`가 404이므로 health 테스트는 로컬/CI 개발 서버에서 실행한다.

계정 변수가 없으면 인증 후 흐름은 명시적으로 skip된다. 익명 리다이렉트, 잘못된 로그인, 공공데이터 health는 계속 실행되며 텔레메트리 토큰이 없으면 텔레메트리 API 묶음도 skip된다. 전체 운영 전 검증에서는 skip 없이 실행해야 한다.

검증 범위는 다음과 같다.

- `/dashboard` 익명 접근의 `/login` 리다이렉트
- 잘못된 로그인 오류 메시지
- 로그인 후 `/dashboard`, `/risk`, 보조 페이지 이동
- 공공데이터 상태와 Kakao 지도 canvas 로드
- 로그아웃
- 공공데이터 health 응답 구조
- 텔레메트리 무인증 401, 잘못된 payload 422, 정상 payload 200/202
- API 응답의 텔레메트리 토큰 및 Supabase secret 비노출
