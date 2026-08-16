-- HAEON presentation/demo activity seed (admin SQL only)
-- Period: 2026-06-01 through 2026-08-16 (Asia/Seoul timestamps)
-- Idempotency: deterministic UUID primary keys + ON CONFLICT (id) DO NOTHING.
-- This script performs INSERTs only; it does not alter schema, RLS, grants, or existing rows.

begin;

create temporary table demo_users on commit drop as
select
  row_number() over (order by array_position(array['AMA-0178','AMA-0112','AMA-0181','AMA-0244','AMA-0302','AMA-0321'], h.user_code)) - 1 as user_index,
  h.id as haenyeo_id,
  h.user_code,
  d.id as device_id,
  d.device_code,
  case h.user_code
    when 'AMA-0178' then 33.2200 when 'AMA-0112' then 33.4095
    when 'AMA-0181' then 33.3267 when 'AMA-0244' then 33.2384
    when 'AMA-0302' then 33.5282 else 33.3267 end::double precision as base_lat,
  case h.user_code
    when 'AMA-0178' then 126.2500 when 'AMA-0112' then 126.2585
    when 'AMA-0181' then 126.8328 when 'AMA-0244' then 126.2531
    when 'AMA-0302' then 126.8314 else 126.8328 end::double precision as base_lon
from public.haenyeo h
join public.devices d on d.assigned_haenyeo_id = h.id
where h.user_code = any(array['AMA-0178','AMA-0112','AMA-0181','AMA-0244','AMA-0302','AMA-0321'])
  and h.status = 'active';

do $$ begin
  if (select count(*) from demo_users) <> 6 then
    raise exception 'Expected six active, assigned demo users; found %', (select count(*) from demo_users);
  end if;
end $$;

create temporary table demo_session_plan on commit drop as
with days(day, month_group) as (
  select d::date, 'june' from unnest(array['2026-06-02','2026-06-05','2026-06-09','2026-06-12','2026-06-16','2026-06-19','2026-06-23','2026-06-26','2026-06-28','2026-06-30']) d
  union all select d::date, 'july' from unnest(array['2026-07-02','2026-07-04','2026-07-06','2026-07-08','2026-07-10','2026-07-12','2026-07-14','2026-07-16','2026-07-18','2026-07-20','2026-07-22','2026-07-24','2026-07-26','2026-07-28','2026-07-30']) d
  union all select d::date, 'august' from unnest(array['2026-08-01','2026-08-02','2026-08-03','2026-08-04','2026-08-05','2026-08-06','2026-08-07','2026-08-08','2026-08-09','2026-08-10','2026-08-11','2026-08-12','2026-08-13','2026-08-14','2026-08-15']) d
), numbered as (
  select day, month_group, row_number() over(order by day) - 1 as day_index from days
), paired as (
  select day, month_group, day_index, slot,
    case when slot=0 then day_index % 6 else (day_index + 3) % 6 end as user_index
  from numbered cross join generate_series(0,1) slot
), all_rows as (
  select day, month_group, user_index, day_index * 2 + slot as ordinal,
    (case (day_index * 2 + slot) % 3 when 0 then time '06:50' when 1 then time '07:20' else time '08:05' end) as start_time,
    105 + (((day_index * 2 + slot) * 37) % 170) as duration_minutes
  from paired
  union all values
    (date '2026-08-16','august',0::bigint,80::bigint,time '07:10',190),
    (date '2026-08-16','august',2::bigint,81::bigint,time '08:00',155),
    (date '2026-08-16','august',4::bigint,82::bigint,time '09:20',170)
)
select a.*, u.haenyeo_id, u.user_code, u.device_id, u.device_code, u.base_lat, u.base_lon,
  ((a.day + a.start_time) at time zone 'Asia/Seoul') as started_at,
  ((a.day + a.start_time) at time zone 'Asia/Seoul') + make_interval(mins => a.duration_minutes::int) as ended_at,
  md5('demo_seed_202608:session:' || u.user_code || ':' || a.day || ':' || a.start_time)::uuid as session_id
from all_rows a join demo_users u using(user_index);

insert into public.work_sessions
  (id, haenyeo_id, device_id, started_at, ended_at, departure_location, returned_safely, status)
select session_id, haenyeo_id, device_id, started_at, ended_at,
  st_setsrid(st_makepoint(base_lon, base_lat),4326)::geography, true, 'completed'
from demo_session_plan
on conflict (id) do nothing;

insert into public.device_locations
  (id, device_id, haenyeo_id, latitude, longitude, location, speed_kmh, activity_status,
   measured_at, sequence_number, signal_strength, emergency_button, raw_payload)
select
  md5('demo_seed_202608:location:' || p.session_id || ':' || g.point_no)::uuid,
  p.device_id, p.haenyeo_id, coords.lat, coords.lon,
  st_setsrid(st_makepoint(coords.lon, coords.lat),4326)::geography,
  case when g.point_no in (0,8) then 0.4 when g.point_no in (1,2,6,7) then 2.1 else 0.7 end,
  case when g.point_no=0 then 'idle' when g.point_no in (1,2,6,7) then 'moving'
       when g.point_no=8 then 'returned_safe_zone' else 'diving' end,
  p.started_at + make_interval(mins => round(p.duration_minutes * g.point_no / 8.0)::int),
  null, (-67 - (g.point_no % 4) * 3)::smallint, false,
  jsonb_build_object('source','demo_seed_202608','session_id',p.session_id,'point_ordinal',g.point_no,
    'battery_level', 94 - g.point_no * 3)
from demo_session_plan p
cross join generate_series(0,8) g(point_no)
cross join lateral (
  select
    (p.base_lat - sin(pi() * g.point_no / 8.0) * (0.0045 + p.user_index * 0.00015)
      + sin(g.point_no * 1.7) * 0.00018)::double precision lat,
    (p.base_lon + sin(pi() * g.point_no / 8.0) * (0.0058 + p.user_index * 0.00012)
      + cos(g.point_no * 1.3) * 0.00018)::double precision lon
) coords
on conflict (id) do nothing;

insert into public.risk_scores (id, haenyeo_id, device_id, score, level, factors, calculated_at)
select md5('demo_seed_202608:risk:' || p.session_id || ':' || r.sample_no)::uuid,
  p.haenyeo_id, p.device_id, scored.score,
  case when scored.score < 30 then 'safe' when scored.score < 60 then 'caution'
       when scored.score < 80 then 'warning' else 'danger' end,
  jsonb_build_object(
    'source','demo_seed_202608', 'windSpeedMps',case when scored.score >= 30 then 8.6 else 4.2 end,
    'waveHeightM',case when scored.score >= 60 then 2.1 else 0.8 end, 'isInDangerZone',false,
    'factors',case
      when scored.score >= 80 then jsonb_build_array(jsonb_build_object('code','emergency_button','category','device','score',60,'description','긴급 버튼 신호'))
      when scored.score >= 60 then jsonb_build_array(jsonb_build_object('code',case when p.ordinal%2=0 then 'prolonged_inactivity' else 'high_wave' end,'category',case when p.ordinal%2=0 then 'activity' else 'weather' end,'score',scored.score,'description',case when p.ordinal%2=0 then '마지막 움직임 이후 64분 경과' else '최대 파고 2.1m' end))
      when scored.score >= 30 then jsonb_build_array(jsonb_build_object('code',case when p.ordinal%3=0 then 'communication_delayed' else 'strong_wind' end,'category',case when p.ordinal%3=0 then 'device' else 'weather' end,'score',scored.score,'description',case when p.ordinal%3=0 then '마지막 통신 후 18분 경과' else '최대 풍속 8.6m/s' end))
      else '[]'::jsonb end),
  p.started_at + make_interval(mins => round(p.duration_minutes * r.sample_no / 3.0)::int)
from demo_session_plan p cross join generate_series(1,3) r(sample_no)
cross join lateral (
  select case
    when p.user_code='AMA-0178' and p.day='2026-08-16'::date and r.sample_no=3 then 14
    when p.user_code='AMA-0178' and p.ordinal in (18,42) and r.sample_no=2 then case when p.ordinal=18 then 46 else 68 end
    when ((p.ordinal * 3 + r.sample_no) % 100) < 70 then 8 + ((p.ordinal * 3 + r.sample_no) % 18)
    when ((p.ordinal * 3 + r.sample_no) % 100) < 90 then 32 + ((p.ordinal * 3 + r.sample_no) % 20)
    when ((p.ordinal * 3 + r.sample_no) % 100) < 98 then 62 + ((p.ordinal * 3 + r.sample_no) % 14)
    else 84 + ((p.ordinal * 3 + r.sample_no) % 9) end::int score
) scored
on conflict (id) do nothing;

create temporary table demo_alert_plan on commit drop as
select * from (values
 (0,'2026-06-09 09:20'::timestamp,'danger_zone_entry','warning','위험구역 접근','지정 작업 경계 인근 접근이 감지되었습니다.'),
 (1,'2026-06-19 10:10','severe_weather','caution','기상 악화 주의','연안 풍속과 파고가 높아져 주의가 필요합니다.'),
 (2,'2026-06-28 08:45','communication_delayed','warning','통신 지연','장치 통신이 평소보다 지연되었습니다.'),
 (3,'2026-07-04 11:05','prolonged_inactivity','warning','장시간 무활동','일정 시간 움직임이 감지되지 않았습니다.'),
 (4,'2026-07-10 09:35','low_battery','caution','장치 배터리 부족','작업 종료 전 장치 충전 상태를 확인하세요.'),
 (5,'2026-07-16 10:25','emergency_button','danger','긴급 버튼 작동','현장 확인 후 안전 복귀가 확인되었습니다.'),
 (0,'2026-07-20 08:55','danger_zone_entry','warning','위험구역 접근','지정 작업 경계 인근 접근이 감지되었습니다.'),
 (1,'2026-07-24 12:10','severe_weather','caution','기상 악화 주의','연안 풍속과 파고가 높아져 주의가 필요합니다.'),
 (2,'2026-07-28 09:15','communication_delayed','warning','통신 지연','장치 통신이 평소보다 지연되었습니다.'),
 (3,'2026-08-02 10:40','prolonged_inactivity','warning','장시간 무활동','일정 시간 움직임이 감지되지 않았습니다.'),
 (4,'2026-08-05 08:35','low_battery','caution','장치 배터리 부족','작업 종료 전 장치 충전 상태를 확인하세요.'),
 (5,'2026-08-07 11:20','danger_zone_entry','warning','위험구역 접근','지정 작업 경계 인근 접근이 감지되었습니다.'),
 (0,'2026-08-08 09:50','severe_weather','caution','기상 악화 주의','연안 풍속과 파고가 높아져 주의가 필요합니다.'),
 (1,'2026-08-11 10:15','communication_delayed','warning','통신 지연','장치 통신이 평소보다 지연되었습니다.'),
 (2,'2026-08-12 09:40','emergency_button','danger','긴급 버튼 작동','관제 확인 후 안전 상태를 확인 중입니다.'),
 (3,'2026-08-14 11:05','prolonged_inactivity','warning','장시간 무활동','일정 시간 움직임이 감지되지 않았습니다.'),
 (4,'2026-08-15 10:20','low_battery','caution','장치 배터리 부족','작업 종료 전 장치 충전 상태를 확인하세요.'),
 (0,'2026-08-16 09:05','danger_zone_entry','caution','작업 경계 접근','작업 경계 인근 접근이 감지되어 확인했습니다.')
) a(user_index, local_time, type, severity, title, message);

insert into public.alerts
 (id,haenyeo_id,device_id,type,severity,title,message,location,status,occurred_at,acknowledged_at,resolved_at,response_started_at)
select md5('demo_seed_202608:alert:' || u.user_code || ':' || a.local_time || ':' || a.type)::uuid,
 u.haenyeo_id,u.device_id,a.type,a.severity,a.title,a.message,
 st_setsrid(st_makepoint(u.base_lon,u.base_lat),4326)::geography,
 case when a.local_time::date < '2026-08-10' then 'resolved'
      when a.local_time::date in ('2026-08-11','2026-08-16') then 'acknowledged'
      when a.local_time::date='2026-08-12' then 'responding' else 'open' end,
 a.local_time at time zone 'Asia/Seoul',
 case when a.local_time::date < '2026-08-10' or a.local_time::date in ('2026-08-11','2026-08-12','2026-08-16') then a.local_time at time zone 'Asia/Seoul' + interval '8 minutes' end,
 case when a.local_time::date < '2026-08-10' then a.local_time at time zone 'Asia/Seoul' + interval '35 minutes' end,
 case when a.local_time::date='2026-08-12' then a.local_time at time zone 'Asia/Seoul' + interval '12 minutes' end
from demo_alert_plan a join demo_users u using(user_index)
on conflict (id) do nothing;

commit;
