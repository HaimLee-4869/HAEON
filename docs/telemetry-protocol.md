# HAEON SAFE 스마트 태왁 텔레메트리 규격

## 전송 형식

- 인코딩: UTF-8 JSON object
- 향후 수신 주소: `POST /api/telemetry`
- 요청 헤더: `Content-Type: application/json`
- 시각: UTC ISO 8601 (`YYYY-MM-DDTHH:mm:ss.sssZ`)
- 좌표계: WGS84 decimal degrees
- 운용 좌표 범위: 위도 `33.1`–`33.6`, 경도 `126.1`–`126.95` (제주도와 인접 연안)

| 필드 | 형식 | 허용값 / 단위 | 결측 처리 |
| --- | --- | --- | --- |
| `deviceCode` | string | 1–64자 태왁 식별자 | 거부 |
| `userCode` | string | 1–64자 사용자 식별자 | 거부 |
| `latitude` | number | 33.1–33.6, WGS84 | 거부 |
| `longitude` | number | 126.1–126.95, WGS84 | 거부 |
| `speedKmh` | number \| null | 0–100 km/h | `null`로 정규화, 경고 |
| `batteryLevel` | number \| null | 0–100 % | `null`로 정규화, 경고 |
| `signalStrength` | number \| null | -140–0 dBm | `null`로 정규화, 경고 |
| `activityStatus` | string | `MOVING`, `STATIONARY`, `DANGER_ZONE`, `UNKNOWN` | `UNKNOWN`으로 정규화, 경고 |
| `emergencyButton` | boolean | `true`, `false` | `false`로 정규화, 경고 |
| `measuredAt` | string | 유효한 ISO 8601 시각 | 거부 |
| `sequenceNumber` | integer | 0 이상의 JavaScript safe integer | 거부 |

결측 정규화는 필드가 없거나 `null`인 경우에만 적용한다. 잘못된 타입이나 범위를 벗어난 값은 자동 보정하지 않고 payload 전체를 거부한다. 수신 시 정규화된 payload와 경고를 함께 남기는 것을 권장한다.

## JSON payload 예시

```json
{
  "deviceCode": "TW-JEJU-0001",
  "userCode": "USER-0001",
  "latitude": 33.2456,
  "longitude": 126.5632,
  "speedKmh": 4.2,
  "batteryLevel": 86,
  "signalStrength": -72,
  "activityStatus": "MOVING",
  "emergencyButton": false,
  "measuredAt": "2026-08-06T00:00:00.000Z",
  "sequenceNumber": 1000
}
```

## 순서, 중복, 유실 처리 기준

순번의 비교 범위는 `deviceCode`별로 독립적이다. 정상 수신한 가장 큰 순번을 high-water mark로 관리한다.

1. 새 순번이 high-water mark보다 크면 수락한다. 1보다 큰 차이는 통신 유실 구간으로 기록하되 새 payload는 수락한다.
2. 이미 수락한 `(deviceCode, sequenceNumber)`와 payload가 완전히 같으면 재전송 중복으로 보고 성공(idempotent) 처리하되 다시 저장하거나 이벤트를 발생시키지 않는다.
3. 같은 키인데 내용이 다르면 충돌로 거부하고 감사 로그 대상으로 분류한다.
4. high-water mark보다 작은 미수신 순번은 순서 역전(stale)으로 거부한다. `measuredAt`이 더 최신이어도 순번보다 우선하지 않는다.
5. 장치 교체, 초기화 또는 순번 소진 때는 서버와 장치가 합의한 새 장치 세션/식별자로 시작한다. 임의로 순번을 0으로 되돌리지 않는다.

현재 구현은 payload 단건 검증까지만 제공한다. 위 상태 기반 중복·순서 판정은 향후 API/저장 계층의 책임이며 이번 범위에는 포함하지 않는다.

## 시나리오

- `normal-movement`: 서귀포 인근에서 위치와 속도가 연속적으로 변한다.
- `long-stationary`: 같은 좌표와 0 km/h가 장시간 유지된다.
- `danger-zone-entry`: 이동 중 `DANGER_ZONE`으로 전환되고 이후 비상 버튼이 눌린다.
- `communication-loss`: 약한 RSSI 뒤 순번과 시각에 공백이 생기고 재접속한다. 누락 payload 자체는 전송하지 않는다.
- `low-battery`: 배터리가 18%에서 임계 수준까지 점진적으로 감소한다.

예제는 `fixtures/telemetry/`에 있으며 모두 제주 운용 범위 안의 가상 좌표를 사용한다.

## 시뮬레이터 실행

기본값은 API를 호출하지 않고 JSON Lines를 표준 출력한다.

```sh
node scripts/telemetry-simulator.mjs --scenario normal-movement --interval-ms 0
node scripts/telemetry-simulator.mjs --scenario communication-loss --interval-ms 1000
```

향후 API가 구현되면 별도 코드 변경 없이 endpoint를 지정할 수 있다.

```sh
node scripts/telemetry-simulator.mjs --scenario low-battery --endpoint http://localhost:3000/api/telemetry
```

사용 가능한 인자는 `node scripts/telemetry-simulator.mjs --help`로 확인한다. `--endpoint`를 생략하는 것이 현재의 안전한 dry-run 기본값이다.
