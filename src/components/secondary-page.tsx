"use client";

import { useMemo, useState } from "react";
import { AlertTriangle, BatteryCharging, BellRing, CheckCircle2, Clock3, MapPin, Radio, Search, ShieldAlert, UsersRound, Waves } from "lucide-react";
import { activityTrend, alertRows, monitoringRows, operationRows, riskTypes, type Tone } from "@/data/secondary-pages-data";
import styles from "./secondary-page.module.css";

type PageKind = "monitoring" | "alerts" | "analytics" | "operations" | "settings";

function Status({ tone, children }: { tone: Tone; children: React.ReactNode }) {
  return <span className={`${styles.status} ${styles[tone]}`}><i />{children}</span>;
}

function StatCard({ label, value, note, icon: Icon, tone = "brand" }: { label: string; value: string; note: string; icon: typeof UsersRound; tone?: Tone }) {
  return <article className={styles.statCard}><span className={`${styles.statIcon} ${styles[tone]}`}><Icon /></span><div><p>{label}</p><strong>{value}</strong><small>{note}</small></div></article>;
}

function SearchFilter({ value, onChange, children }: { value: string; onChange: (value: string) => void; children?: React.ReactNode }) {
  return <div className={styles.filters}><label className={styles.search}><Search /><input value={value} onChange={(event) => onChange(event.target.value)} placeholder="이름·ID 검색" /></label>{children}</div>;
}

function EmptyRow({ columns }: { columns: number }) { return <tr><td className={styles.empty} colSpan={columns}>조건에 맞는 데이터가 없습니다.</td></tr>; }

function MonitoringPage() {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("전체 상태");
  const rows = useMemo(() => monitoringRows.filter((row) => (`${row.diver}${row.device}${row.village}`).includes(query) && (status === "전체 상태" || row.status === status)), [query, status]);
  return <div className={styles.page}>
    <section className={styles.stats}>
      <StatCard label="모니터링 해녀" value="128명" note="활동 중 98명" icon={UsersRound} />
      <StatCard label="연결 장치" value="124대" note="연결률 96.9%" icon={Radio} tone="safe" />
      <StatCard label="주의·위험" value="7건" note="즉시 확인 필요" icon={ShieldAlert} tone="danger" />
      <StatCard label="평균 배터리" value="82%" note="점검 필요 3대" icon={BatteryCharging} tone="caution" />
    </section>
    <section className={`${styles.panel} ${styles.monitoringLayout}`}>
      <div className={styles.locationBoard}><div className={styles.panelTitle}><div><h2>위치 분포</h2><p>제주 동부권 mock 위치 현황</p></div><span className={styles.live}><i />LIVE</span></div>
        <div className={styles.mockMap} aria-label="해녀와 장치의 mock 위치 분포">
          <div className={styles.coastline} /><span className={styles.mapLabel}>제주 동부 해역</span>
          {monitoringRows.map((row, index) => <span key={row.id} className={`${styles.marker} ${styles[row.tone]}`} style={{ left: `${22 + index * 13}%`, top: `${29 + (index % 3) * 18}%` }} title={`${row.diver} · ${row.status}`}><MapPin /></span>)}
          <div className={styles.mapLegend}><span><i className={styles.safe} />정상</span><span><i className={styles.caution} />주의</span><span><i className={styles.danger} />위험</span><span><i className={styles.offline} />오프라인</span></div>
        </div>
      </div>
      <div className={styles.listSide}><div className={styles.panelTitle}><div><h2>위치·장치 목록</h2><p>총 {rows.length}건 표시</p></div></div>
        <SearchFilter value={query} onChange={setQuery}><select value={status} onChange={(event) => setStatus(event.target.value)}><option>전체 상태</option><option>활동 중</option><option>주의</option><option>위험</option><option>연결 끊김</option></select></SearchFilter>
        <div className={styles.tableWrap}><table><thead><tr><th>해녀 / 장치</th><th>어촌계</th><th>현재 위치</th><th>상태</th><th>갱신</th></tr></thead><tbody>{rows.map((row) => <tr key={row.id}><td><b>{row.diver}</b><small>{row.id} · {row.device}</small></td><td>{row.village}</td><td>{row.location}</td><td><Status tone={row.tone}>{row.status}</Status></td><td>{row.updated}</td></tr>)}{rows.length === 0 && <EmptyRow columns={5} />}</tbody></table></div>
      </div>
    </section>
  </div>;
}

function AlertsPage() {
  const [query, setQuery] = useState(""); const [filter, setFilter] = useState("전체 상태");
  const rows = useMemo(() => alertRows.filter((row) => (`${row.id}${row.type}${row.target}`).includes(query) && (filter === "전체 상태" || row.status === filter)), [filter, query]);
  return <div className={styles.page}><section className={styles.stats}>
    <StatCard label="오늘 발생" value="23건" note="어제보다 5건 증가" icon={BellRing} tone="brand" /><StatCard label="미처리" value="4건" note="확인 필요" icon={AlertTriangle} tone="danger" /><StatCard label="처리 중" value="3건" note="담당자 대응 중" icon={Clock3} tone="caution" /><StatCard label="처리 완료" value="16건" note="완료율 69.6%" icon={CheckCircle2} tone="safe" />
  </section><section className={styles.panel}><div className={styles.panelTitle}><div><h2>위험 알림 목록</h2><p>발생 시간순으로 표시됩니다.</p></div></div><SearchFilter value={query} onChange={setQuery}><select value={filter} onChange={(event) => setFilter(event.target.value)}><option>전체 상태</option><option>미처리</option><option>처리 중</option><option>완료</option></select><select aria-label="위험 등급"><option>전체 등급</option><option>긴급</option><option>경고</option><option>주의</option></select></SearchFilter>
    <div className={styles.tableWrap}><table><thead><tr><th>알림 ID / 발생</th><th>등급</th><th>유형</th><th>대상</th><th>위치</th><th>처리 상태</th><th>담당자</th></tr></thead><tbody>{rows.map((row) => <tr key={row.id}><td><b>{row.id}</b><small>{row.occurred}</small></td><td><Status tone={row.tone}>{row.level}</Status></td><td>{row.type}</td><td>{row.target}</td><td>{row.location}</td><td><span className={`${styles.process} ${row.status === "완료" ? styles.done : row.status === "처리 중" ? styles.working : ""}`}>{row.status}</span></td><td>{row.manager}</td></tr>)}{rows.length === 0 && <EmptyRow columns={7} />}</tbody></table></div>
  </section></div>;
}

function AnalyticsPage() {
  return <div className={styles.page}><div className={styles.period}><button className={styles.selected}>최근 7일</button><button>최근 30일</button><button>최근 3개월</button><select aria-label="어촌계 선택"><option>전체 어촌계</option><option>성산 어촌계</option><option>하도 어촌계</option></select></div><section className={styles.stats}>
    <StatCard label="누적 활동" value="684시간" note="지난주 대비 8.2% 증가" icon={Waves} /><StatCard label="활동 인원" value="112명" note="평균 5.4시간" icon={UsersRound} tone="safe" /><StatCard label="위험 발생" value="48건" note="지난주 대비 6건 감소" icon={ShieldAlert} tone="danger" /><StatCard label="평균 대응" value="4분 12초" note="목표 이내 91.7%" icon={Clock3} tone="caution" />
  </section><section className={styles.analyticsGrid}><article className={styles.panel}><div className={styles.panelTitle}><div><h2>일별 활동·위험 추이</h2><p>활동 지수와 위험 발생 건수</p></div><div className={styles.chartLegend}><span><i className={styles.brand} />활동</span><span><i className={styles.danger} />위험</span></div></div><div className={styles.barChart}>{activityTrend.map((item) => <div className={styles.barGroup} key={item.day}><div><i className={styles.activityBar} style={{ height: `${item.activity}%` }} /><i className={styles.riskBar} style={{ height: `${item.risk}%` }} /></div><span>{item.day}</span></div>)}</div></article>
    <article className={styles.panel}><div className={styles.panelTitle}><div><h2>위험 유형 분포</h2><p>총 48건 기준</p></div></div><div className={styles.riskBreakdown}>{riskTypes.map((risk) => <div key={risk.label}><div><span>{risk.label}</span><b>{risk.count}건 · {risk.value}%</b></div><span className={styles.progress}><i className={styles[risk.tone]} style={{ width: `${risk.value}%` }} /></span></div>)}</div></article>
  </section><section className={styles.panel}><div className={styles.panelTitle}><div><h2>어촌계별 활동 요약</h2><p>mock 집계 데이터</p></div></div><div className={styles.tableWrap}><table><thead><tr><th>어촌계</th><th>활동 인원</th><th>누적 활동</th><th>위험 발생</th><th>평균 대응 시간</th><th>안전 지수</th></tr></thead><tbody>{[["성산 어촌계","28명","172시간","9건","3분 42초","92점"],["하도 어촌계","24명","148시간","14건","4분 08초","84점"],["월정 어촌계","21명","126시간","8건","3분 55초","90점"],["표선 어촌계","20명","119시간","11건","5분 02초","81점"]].map((row) => <tr key={row[0]}>{row.map((cell, index) => <td key={cell}>{index === 0 ? <b>{cell}</b> : cell}</td>)}</tr>)}</tbody></table></div></section></div>;
}

function OperationsPage() {
  const [kind, setKind] = useState("전체"); const [query, setQuery] = useState("");
  const rows = operationRows.filter((row) => (kind === "전체" || row.kind === kind) && (`${row.id}${row.name}${row.group}`).includes(query));
  return <div className={styles.page}><section className={styles.stats}><StatCard label="등록 해녀" value="128명" note="활성 112명" icon={UsersRound} /><StatCard label="등록 어촌계" value="12개" note="전체 정상 운영" icon={Waves} tone="safe" /><StatCard label="스마트 태왁" value="136대" note="운영 124대" icon={Radio} tone="brand" /><StatCard label="점검 필요" value="7건" note="오프라인 4대" icon={AlertTriangle} tone="caution" /></section><section className={styles.panel}><div className={styles.panelTitle}><div><h2>운영 대상 관리</h2><p>등록 정보와 장치 운영 상태</p></div><button className={styles.primaryButton}>+ 신규 등록</button></div><div className={styles.tabs}>{["전체","해녀","어촌계","스마트 태왁"].map((item) => <button className={kind === item ? styles.selected : ""} onClick={() => setKind(item)} key={item}>{item}</button>)}</div><SearchFilter value={query} onChange={setQuery}><select aria-label="운영 상태"><option>전체 상태</option><option>정상</option><option>점검 필요</option><option>오프라인</option></select></SearchFilter><div className={styles.tableWrap}><table><thead><tr><th>ID</th><th>이름</th><th>구분</th><th>소속·배정</th><th>연락처·배터리</th><th>상태</th><th>최근 활동</th></tr></thead><tbody>{rows.map((row) => <tr key={row.id}><td><b>{row.id}</b></td><td>{row.name}</td><td><span className={styles.kind}>{row.kind}</span></td><td>{row.group}</td><td>{row.contact}</td><td><Status tone={row.tone}>{row.status}</Status></td><td>{row.lastActive}</td></tr>)}{rows.length === 0 && <EmptyRow columns={7} />}</tbody></table></div></section></div>;
}

function SettingsPage() {
  const [saved, setSaved] = useState(false); const [notifications, setNotifications] = useState({ emergency: true, warning: true, device: true, summary: false });
  const toggle = (key: keyof typeof notifications) => setNotifications((current) => ({ ...current, [key]: !current[key] }));
  return <div className={styles.page}><div className={styles.settingsHeader}><div><h2>운영 정책 설정</h2><p>화면의 값은 저장되지 않는 mock 설정입니다.</p></div><button className={styles.primaryButton} onClick={() => { setSaved(true); window.setTimeout(() => setSaved(false), 1800); }}>{saved ? "저장됨" : "변경사항 저장"}</button></div><section className={styles.settingsGrid}>
    <article className={styles.panel}><div className={styles.panelTitle}><div><h2>위험 판단 기준</h2><p>알림 발생 임계값</p></div></div><div className={styles.formBody}><label>최대 안전 파고<span><input type="number" defaultValue="2.0" /><em>m</em></span></label><label>최대 안전 풍속<span><input type="number" defaultValue="12" /><em>m/s</em></span></label><label>무활동 감지 시간<span><input type="number" defaultValue="20" /><em>분</em></span></label><label>위험구역 접근 거리<span><input type="number" defaultValue="300" /><em>m</em></span></label></div></article>
    <article className={styles.panel}><div className={styles.panelTitle}><div><h2>알림 설정</h2><p>상황별 알림 수신 여부</p></div></div><div className={styles.toggleList}>{[["emergency","긴급 위험 알림","관제 관리자·해경에 즉시 알림"],["warning","경고·주의 알림","위험 수준 변화 시 알림"],["device","장치 이상 알림","연결 끊김·배터리 부족 알림"],["summary","일일 요약 알림","매일 18시 운영 요약 발송"]].map(([key, label, note]) => <div key={key}><span><b>{label}</b><small>{note}</small></span><button type="button" role="switch" aria-checked={notifications[key as keyof typeof notifications]} className={notifications[key as keyof typeof notifications] ? styles.on : ""} onClick={() => toggle(key as keyof typeof notifications)}><i /></button></div>)}</div></article>
    <article className={styles.panel}><div className={styles.panelTitle}><div><h2>시스템 설정</h2><p>표시와 데이터 갱신 주기</p></div></div><div className={styles.selectBody}><label>위치 갱신 주기<select defaultValue="1분"><option>30초</option><option>1분</option><option>5분</option></select></label><label>기본 지도 범위<select defaultValue="제주 동부권"><option>제주 전체</option><option>제주 동부권</option><option>제주 서부권</option></select></label><label>표시 언어<select><option>한국어</option><option>English</option></select></label></div></article>
    <article className={styles.panel}><div className={styles.panelTitle}><div><h2>연계 상태</h2><p>mock 시스템 연결 정보</p></div></div><div className={styles.connectionList}>{[["관제 서버","정상","safe"],["장치 통신망","정상","safe"],["알림 발송 서버","정상","safe"],["데이터 백업","대기","caution"]].map(([label, value, tone]) => <div key={label}><span>{label}</span><Status tone={tone as Tone}>{value}</Status></div>)}</div></article>
  </section></div>;
}

export function SecondaryPage({ page }: { page: PageKind }) {
  if (page === "monitoring") return <MonitoringPage />;
  if (page === "alerts") return <AlertsPage />;
  if (page === "analytics") return <AnalyticsPage />;
  if (page === "operations") return <OperationsPage />;
  return <SettingsPage />;
}
