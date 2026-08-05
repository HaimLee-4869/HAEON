# HAEON SAFE 데이터베이스 사전 설계

이 문서는 Supabase 프로젝트 생성 전에 준비한 초기 스키마와 mock 데이터 매핑을 설명한다. 현재 애플리케이션은 계속 `src/data`의 mock 데이터를 직접 사용하며, Supabase 연결 코드와 클라이언트 패키지는 포함하지 않는다.

## 테이블 역할

| 테이블 | 역할 |
| --- | --- |
| `organizations` | 어촌계, 지방자치단체, 공공기관, 회사 등 사용자 소속 기관 |
| `haenyeo` | 해녀·어업인 기본 정보와 현재 활동 상태. `emergency_contact`는 향후 사용을 위한 nullable 구조만 제공 |
| `devices` | 스마트 태왁 등 장치와 현재 사용자 배정, 통신·배터리 상태 |
| `device_locations` | 장치가 측정한 시계열 위치, 속도, 활동 상태. 위·경도와 PostGIS `geography(Point, 4326)`를 함께 저장 |
| `work_sessions` | 출발부터 복귀까지의 조업 세션과 안전 복귀 여부 |
| `risk_scores` | 사용자·장치별 시점 위험 점수, 단계, 계산 요인 |
| `alerts` | 위험·기상·통신 등 이벤트의 발생, 확인, 해결 상태 |

## 관계 구조

- `organizations` 1:N `haenyeo`
- `haenyeo` 1:N `device_locations`, `work_sessions`, `risk_scores`, `alerts`
- `devices` 1:N `device_locations`, `work_sessions`, `risk_scores`, `alerts`
- `devices.assigned_haenyeo_id`는 장치의 **현재 배정 사용자 한 명**만 가리킨다. 한 장치가 동시에 여러 사용자에게 배정되는 구조가 아니며, 향후 배정 이력이 필요하면 별도 이력 테이블을 추가한다.
- `alerts`의 사용자와 장치 FK는 지역 기상 알림처럼 특정 대상이 없는 이벤트를 위해 nullable이다.

모든 FK에는 조회용 인덱스가 있고, 주요 시계열 컬럼은 최신순 조회 인덱스를 가진다. `device_locations.location`에는 GIST 공간 인덱스가 있다. `updated_at`이 있는 테이블은 공통 trigger로 수정 시각을 자동 갱신한다.

모든 public 테이블은 RLS가 활성화되어 있지만 정책은 없다. 따라서 Auth 도입 전에는 anon 접근이 허용되지 않는다. 관리자, 어촌계, 가족·보호자 정책은 조직 멤버십과 보호자 연결 모델이 확정된 후 migration 주석 위치에 추가한다.

## 기존 mock 데이터 매핑

| 현재 mock 필드 | DB 컬럼 또는 변환 |
| --- | --- |
| `MonitoringUser.id`, `name` | `haenyeo.user_code`, `display_name` |
| `MonitoringUser.type`의 `해녀` / `어업인` | `haenyeo.user_type`의 `haenyeo` / `fisher` |
| `MonitoringUser.location` | `haenyeo.activity_region` |
| `MonitoringUser.latitude`, `longitude` | `device_locations.latitude`, `longitude`, `location` |
| `MonitoringUser.speed` | 표시 단위를 제거해 `device_locations.speed_kmh`로 변환 |
| `MonitoringUser.activity` | `device_locations.activity_status`의 표시용 번역 |
| `MonitoringUser.updatedAt` | `device_locations.measured_at` 또는 `devices.last_communicated_at`에서 상대시간으로 변환 |
| `MonitoringUser.status`의 `safe/caution/warning/danger` | 최신 `risk_scores.level` |
| `MonitoringUser.status`의 `offline` | `devices.status = 'offline'` |
| `RiskMarker.level` | `risk_scores.level`을 한국어 표시값으로 변환 |
| `RiskAlert.title`, 설명, 시각 | `alerts.title`, `message`, `occurred_at` |
| `RiskAlert.summary.score` | 최신 `risk_scores.score` |
| `RiskAlert.markerId` | repository 조합 단계에서 사용자·장치·알림 ID로부터 생성하는 UI 전용 식별자 |
| `position.left/top`, `tone`, `icon`, 한글 label | DB에 저장하지 않고 UI adapter에서 계산하는 표현 값 |

Seed의 `AMA-0112`, `AMA-0244`, `AMA-0181`, `AMA-0302`, `AMA-0414`, `AMA-0321`, `AMA-0178`, `AMA-0456`은 현재 mock과 일치하는 완전한 가상 사용자 코드다. 실제 이름, 전화번호, 긴급연락처는 포함하지 않는다.

## Supabase 프로젝트 생성 후 실행 순서

1. Supabase Dashboard에서 새 프로젝트를 생성한다.
2. SQL Editor를 열고 `supabase/migrations/001_initial_schema.sql` 전체를 실행한다.
3. 테이블, FK, 인덱스, trigger, RLS 활성화를 확인한다.
4. 이어서 `supabase/seed.sql` 전체를 실행한다.
5. Table Editor에서 기관 3개, 사용자 8명, 장치 8대와 관련 위치·세션·위험점수·알림을 확인한다.
6. 프로젝트 URL과 Publishable Key가 준비된 뒤에만 `.env.example`을 참고해 로컬 환경변수를 설정한다.

반드시 **migration → seed** 순서로 실행한다. Seed는 고정 UUID와 `ON CONFLICT` 갱신을 사용하므로 같은 seed를 반복 실행해도 동일 ID의 행이 중복 생성되지 않는다.

## 향후 Supabase repository로 교체

1. 별도 작업에서 `@supabase/supabase-js`를 설치하고 환경변수 검증 및 클라이언트 생성 모듈을 추가한다.
2. `MonitoringRepository`와 `RiskRepository`를 구현하는 Supabase repository를 새 파일에 작성한다.
3. DB row를 기존 `MonitoringUser`, `RiskMarker`, `RiskAlert` 표시 모델로 변환하는 adapter를 둔다.
4. 애플리케이션 조립 지점에서 `mockMonitoringRepository`와 `mockRiskRepository` 대신 Supabase 구현을 주입한다.
5. UI 컴포넌트는 repository 결과 타입을 유지하고 디자인이나 표시 로직을 변경하지 않는다.

현재 단계에서는 `src/lib/repositories/mock-monitoring-repository.ts`만 구현되어 있으며 기존 화면은 repository를 아직 소비하지 않는다. 이는 Supabase 접속 없이 현재 동작을 그대로 보존하기 위한 의도된 상태다.
