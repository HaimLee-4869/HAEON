import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { PublicDataError, PublicDataNoDataError } from "../errors";
import { createPublicDataParser } from ".";
import type { PublicDataService } from "../types";

const cases: Array<[PublicDataService, Record<string, unknown>, string]> = [
  ["weather-alert", { tm: "20260806120000", stnId: "108", warnStress: "주의보" }, "level"],
  ["short-term-forecast", { fcstDate: "20260806", fcstTime: "1300", nx: 60, category: "WAV", fcstValue: "1" }, "category"],
  ["wave-observation", { record_time: "2026-08-06 12:00", obs_code: "TW_0062", wave_height: "1.2" }, "waveHeight"],
  ["tidal-current", { record_time: "2026-08-06 12:00", current_dir: "225", current_speed: "0.7" }, "currentDirection"],
  ["tidal-observation", { record_time: "2026-08-06 12:00", tide_level: "132" }, "tideLevel"],
  ["tide-forecast", { tide_time: "2026-08-06 12:00", tph_level: "245", hl_code: "고조" }, "tideType"],
  ["ocean-buoy", { record_time: "2026-08-06 12:00", water_temp: "24.1", wave_height: "0.8" }, "waterTemperature"],
  ["marine-forecast", { tm: "20260806120000", stnId: "12A00000", wfSv: "앞바다 파고 1~2m" }, "text"],
];

describe("service parsers", () => {
  for (const [service, item, expectedKey] of cases) {
    it(`${service} JSON fixture를 공통 응답으로 정규화한다`, () => {
      const fixture = { response: { header: { resultCode: "00", resultMsg: "NORMAL_SERVICE" }, body: { pageNo: 1, numOfRows: 10, totalCount: 1, items: { item: [item] } } } };
      const result = createPublicDataParser(service).parse(fixture);
      assert.equal(result.items.length, 1);
      assert.ok(expectedKey in result.items[0].values);
      assert.equal(result.service, service);
    });
  }

  it("XML fixture를 자동 감지해 정규화한다", () => {
    const xml = `<response><header><resultCode>00</resultCode><resultMsg>NORMAL_SERVICE</resultMsg></header><body><totalCount>1</totalCount><items><item><record_time>2026-08-06 12:00</record_time><obs_code>TW_0062</obs_code><wave_height>1.2</wave_height></item></items></body></response>`;
    const result = createPublicDataParser("wave-observation").parse(xml);
    assert.equal(result.meta.format, "xml");
    assert.equal(result.items[0].values.waveHeight, "1.2");
  });

  it("데이터 없음 코드를 구분한다", () => {
    assert.throws(() => createPublicDataParser("weather-alert").parse({ response: { header: { resultCode: "03", resultMsg: "NO_DATA" }, body: {} } }), PublicDataNoDataError);
  });

  it("업스트림 오류 코드를 구분한다", () => {
    assert.throws(() => createPublicDataParser("weather-alert").parse({ response: { header: { resultCode: "30", resultMsg: "SERVICE_KEY_IS_NOT_REGISTERED_ERROR" } } }), PublicDataError);
  });

  it("HTTP 200 XML 인증 오류를 AUTHENTICATION으로 구분한다", () => {
    const xml = `<OpenAPI_ServiceResponse><cmmMsgHeader><errMsg>SERVICE_KEY_IS_NOT_REGISTERED_ERROR</errMsg><returnAuthMsg>등록되지 않은 서비스키</returnAuthMsg><returnReasonCode>30</returnReasonCode></cmmMsgHeader></OpenAPI_ServiceResponse>`;
    assert.throws(
      () => createPublicDataParser("marine-forecast").parse(xml),
      (error: unknown) => error instanceof PublicDataError && error.code === "AUTHENTICATION",
    );
  });

  it("HTTP 200 기관 오류를 UPSTREAM_ERROR로 구분한다", () => {
    assert.throws(
      () => createPublicDataParser("wave-observation").parse({ header: { resultCode: "99", resultMsg: "UNKNOWN_ERROR" } }),
      (error: unknown) => error instanceof PublicDataError && error.code === "UPSTREAM_ERROR",
    );
  });
});
