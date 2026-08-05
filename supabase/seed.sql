begin;

insert into public.organizations (id, name, type, region) values
  ('10000000-0000-4000-8000-000000000001', '제주 동부 가상 어촌계', 'fishery_cooperative', '제주 동부'),
  ('10000000-0000-4000-8000-000000000002', '제주 남부 가상 어촌계', 'fishery_cooperative', '제주 남부'),
  ('10000000-0000-4000-8000-000000000003', '제주 해양안전 테스트 기관', 'public_agency', '제주 전역')
on conflict (id) do update set
  name = excluded.name,
  type = excluded.type,
  region = excluded.region;

insert into public.haenyeo (
  id, organization_id, user_code, display_name, user_type, status, activity_region, emergency_contact
) values
  ('20000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000003', 'AMA-0112', '가상 사용자 AMA-0112', 'haenyeo', 'active', '제주 제주시 애월읍', null),
  ('20000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000003', 'AMA-0244', '가상 사용자 AMA-0244', 'fisher', 'active', '제주 서귀포시 대정읍', null),
  ('20000000-0000-4000-8000-000000000003', '10000000-0000-4000-8000-000000000002', 'AMA-0181', '가상 사용자 AMA-0181', 'haenyeo', 'active', '제주 서귀포시 남원읍', null),
  ('20000000-0000-4000-8000-000000000004', '10000000-0000-4000-8000-000000000001', 'AMA-0302', '가상 사용자 AMA-0302', 'fisher', 'active', '제주 제주시 구좌읍', null),
  ('20000000-0000-4000-8000-000000000005', '10000000-0000-4000-8000-000000000001', 'AMA-0414', '가상 사용자 AMA-0414', 'fisher', 'inactive', '제주 서귀포시 성산읍', null),
  ('20000000-0000-4000-8000-000000000006', '10000000-0000-4000-8000-000000000002', 'AMA-0321', '가상 사용자 AMA-0321', 'haenyeo', 'active', '제주 서귀포시 표선면', null),
  ('20000000-0000-4000-8000-000000000007', '10000000-0000-4000-8000-000000000003', 'AMA-0178', '가상 사용자 AMA-0178', 'fisher', 'active', '제주 서부 연안', null),
  ('20000000-0000-4000-8000-000000000008', '10000000-0000-4000-8000-000000000001', 'AMA-0456', '가상 사용자 AMA-0456', 'fisher', 'active', '제주 제주시 구좌읍', null)
on conflict (id) do update set
  organization_id = excluded.organization_id,
  user_code = excluded.user_code,
  display_name = excluded.display_name,
  user_type = excluded.user_type,
  status = excluded.status,
  activity_region = excluded.activity_region,
  emergency_contact = null;

insert into public.devices (
  id, device_code, device_type, network_type, status, battery_level, assigned_haenyeo_id, last_communicated_at
) values
  ('30000000-0000-4000-8000-000000000001', 'TAEWAK-0112', 'smart_taewak', 'lora', 'online', 92, '20000000-0000-4000-8000-000000000001', '2026-08-06 10:30:00+09'),
  ('30000000-0000-4000-8000-000000000002', 'TAEWAK-0244', 'smart_taewak', 'lte', 'online', 78, '20000000-0000-4000-8000-000000000002', '2026-08-06 10:28:00+09'),
  ('30000000-0000-4000-8000-000000000003', 'TAEWAK-0181', 'smart_taewak', 'lora', 'online', 64, '20000000-0000-4000-8000-000000000003', '2026-08-06 10:29:00+09'),
  ('30000000-0000-4000-8000-000000000004', 'TAEWAK-0302', 'smart_taewak', 'lte', 'online', 51, '20000000-0000-4000-8000-000000000004', '2026-08-06 10:27:00+09'),
  ('30000000-0000-4000-8000-000000000005', 'TAEWAK-0414', 'smart_taewak', 'lora', 'offline', 22, '20000000-0000-4000-8000-000000000005', '2026-08-06 10:12:00+09'),
  ('30000000-0000-4000-8000-000000000006', 'TAEWAK-0321', 'smart_taewak', 'lte', 'online', 39, '20000000-0000-4000-8000-000000000006', '2026-08-06 10:29:00+09'),
  ('30000000-0000-4000-8000-000000000007', 'TAEWAK-0178', 'smart_taewak', 'simulator', 'online', 47, '20000000-0000-4000-8000-000000000007', '2026-08-06 10:00:00+09'),
  ('30000000-0000-4000-8000-000000000008', 'TAEWAK-0456', 'smart_taewak', 'simulator', 'online', 88, '20000000-0000-4000-8000-000000000008', '2026-08-06 10:30:00+09')
on conflict (id) do update set
  device_code = excluded.device_code,
  device_type = excluded.device_type,
  network_type = excluded.network_type,
  status = excluded.status,
  battery_level = excluded.battery_level,
  assigned_haenyeo_id = excluded.assigned_haenyeo_id,
  last_communicated_at = excluded.last_communicated_at;

insert into public.device_locations (
  id, device_id, haenyeo_id, latitude, longitude, location, speed_kmh, activity_status, measured_at
) values
  ('40000000-0000-4000-8000-000000000001', '30000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000001', 33.4621, 126.3112, extensions.st_setsrid(extensions.st_makepoint(126.3112, 33.4621), 4326)::extensions.geography, 0.8, 'working', '2026-08-06 10:30:00+09'),
  ('40000000-0000-4000-8000-000000000002', '30000000-0000-4000-8000-000000000002', '20000000-0000-4000-8000-000000000002', 33.2384, 126.2531, extensions.st_setsrid(extensions.st_makepoint(126.2531, 33.2384), 4326)::extensions.geography, 2.4, 'moving', '2026-08-06 10:28:00+09'),
  ('40000000-0000-4000-8000-000000000003', '30000000-0000-4000-8000-000000000003', '20000000-0000-4000-8000-000000000003', 33.2718, 126.7012, extensions.st_setsrid(extensions.st_makepoint(126.7012, 33.2718), 4326)::extensions.geography, 0.4, 'diving', '2026-08-06 10:29:00+09'),
  ('40000000-0000-4000-8000-000000000004', '30000000-0000-4000-8000-000000000004', '20000000-0000-4000-8000-000000000004', 33.5282, 126.8314, extensions.st_setsrid(extensions.st_makepoint(126.8314, 33.5282), 4326)::extensions.geography, 3.1, 'moving_high_wave', '2026-08-06 10:27:00+09'),
  ('40000000-0000-4000-8000-000000000005', '30000000-0000-4000-8000-000000000005', '20000000-0000-4000-8000-000000000005', 33.4026, 126.9224, extensions.st_setsrid(extensions.st_makepoint(126.9224, 33.4026), 4326)::extensions.geography, null, 'unknown', '2026-08-06 10:12:00+09'),
  ('40000000-0000-4000-8000-000000000006', '30000000-0000-4000-8000-000000000006', '20000000-0000-4000-8000-000000000006', 33.3267, 126.8328, extensions.st_setsrid(extensions.st_makepoint(126.8328, 33.3267), 4326)::extensions.geography, 1.2, 'working', '2026-08-06 10:29:00+09'),
  ('40000000-0000-4000-8000-000000000007', '30000000-0000-4000-8000-000000000007', '20000000-0000-4000-8000-000000000007', 33.2200, 126.2500, extensions.st_setsrid(extensions.st_makepoint(126.2500, 33.2200), 4326)::extensions.geography, 0.0, 'idle', '2026-08-06 10:00:00+09'),
  ('40000000-0000-4000-8000-000000000008', '30000000-0000-4000-8000-000000000008', '20000000-0000-4000-8000-000000000008', 33.3900, 126.9100, extensions.st_setsrid(extensions.st_makepoint(126.9100, 33.3900), 4326)::extensions.geography, 1.1, 'returned_safe_zone', '2026-08-06 10:30:00+09')
on conflict (id) do update set
  device_id = excluded.device_id,
  haenyeo_id = excluded.haenyeo_id,
  latitude = excluded.latitude,
  longitude = excluded.longitude,
  location = excluded.location,
  speed_kmh = excluded.speed_kmh,
  activity_status = excluded.activity_status,
  measured_at = excluded.measured_at;

insert into public.work_sessions (
  id, haenyeo_id, device_id, started_at, ended_at, departure_location, returned_safely, status
) values
  ('50000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000001', '30000000-0000-4000-8000-000000000001', '2026-08-06 07:40:00+09', null, extensions.st_setsrid(extensions.st_makepoint(126.3090, 33.4660), 4326)::extensions.geography, null, 'active'),
  ('50000000-0000-4000-8000-000000000002', '20000000-0000-4000-8000-000000000002', '30000000-0000-4000-8000-000000000002', '2026-08-06 08:05:00+09', null, extensions.st_setsrid(extensions.st_makepoint(126.2480, 33.2420), 4326)::extensions.geography, null, 'active'),
  ('50000000-0000-4000-8000-000000000003', '20000000-0000-4000-8000-000000000003', '30000000-0000-4000-8000-000000000003', '2026-08-06 07:55:00+09', null, extensions.st_setsrid(extensions.st_makepoint(126.7060, 33.2750), 4326)::extensions.geography, null, 'active'),
  ('50000000-0000-4000-8000-000000000004', '20000000-0000-4000-8000-000000000004', '30000000-0000-4000-8000-000000000004', '2026-08-06 08:15:00+09', null, extensions.st_setsrid(extensions.st_makepoint(126.8280, 33.5320), 4326)::extensions.geography, null, 'active'),
  ('50000000-0000-4000-8000-000000000005', '20000000-0000-4000-8000-000000000005', '30000000-0000-4000-8000-000000000005', '2026-08-06 06:50:00+09', '2026-08-06 09:40:00+09', extensions.st_setsrid(extensions.st_makepoint(126.9180, 33.4070), 4326)::extensions.geography, true, 'completed'),
  ('50000000-0000-4000-8000-000000000006', '20000000-0000-4000-8000-000000000006', '30000000-0000-4000-8000-000000000006', '2026-08-06 07:35:00+09', null, extensions.st_setsrid(extensions.st_makepoint(126.8370, 33.3310), 4326)::extensions.geography, null, 'active'),
  ('50000000-0000-4000-8000-000000000007', '20000000-0000-4000-8000-000000000007', '30000000-0000-4000-8000-000000000007', '2026-08-06 07:30:00+09', null, extensions.st_setsrid(extensions.st_makepoint(126.2460, 33.2250), 4326)::extensions.geography, null, 'active'),
  ('50000000-0000-4000-8000-000000000008', '20000000-0000-4000-8000-000000000008', '30000000-0000-4000-8000-000000000008', '2026-08-06 06:45:00+09', '2026-08-06 09:58:00+09', extensions.st_setsrid(extensions.st_makepoint(126.9060, 33.3950), 4326)::extensions.geography, true, 'completed')
on conflict (id) do update set
  haenyeo_id = excluded.haenyeo_id,
  device_id = excluded.device_id,
  started_at = excluded.started_at,
  ended_at = excluded.ended_at,
  departure_location = excluded.departure_location,
  returned_safely = excluded.returned_safely,
  status = excluded.status;

insert into public.risk_scores (
  id, haenyeo_id, device_id, score, level, factors, calculated_at
) values
  ('60000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000001', '30000000-0000-4000-8000-000000000001', 18, 'safe', '{"weather": "clear", "activity": "normal"}', '2026-08-06 10:30:00+09'),
  ('60000000-0000-4000-8000-000000000002', '20000000-0000-4000-8000-000000000002', '30000000-0000-4000-8000-000000000002', 22, 'safe', '{"movement": "normal"}', '2026-08-06 10:30:00+09'),
  ('60000000-0000-4000-8000-000000000003', '20000000-0000-4000-8000-000000000003', '30000000-0000-4000-8000-000000000003', 52, 'caution', '{"wave_height_m": 1.9, "wind_speed_mps": 7.1}', '2026-08-06 10:30:00+09'),
  ('60000000-0000-4000-8000-000000000004', '20000000-0000-4000-8000-000000000004', '30000000-0000-4000-8000-000000000004', 66, 'warning', '{"wave_height_m": 2.5, "route": "high_wave"}', '2026-08-06 10:30:00+09'),
  ('60000000-0000-4000-8000-000000000005', '20000000-0000-4000-8000-000000000005', '30000000-0000-4000-8000-000000000005', 58, 'warning', '{"communication": "offline"}', '2026-08-06 10:30:00+09'),
  ('60000000-0000-4000-8000-000000000006', '20000000-0000-4000-8000-000000000006', '30000000-0000-4000-8000-000000000006', 78, 'danger', '{"restricted_zone": true, "wave_height_m": 2.5}', '2026-08-06 10:30:00+09'),
  ('60000000-0000-4000-8000-000000000007', '20000000-0000-4000-8000-000000000007', '30000000-0000-4000-8000-000000000007', 66, 'warning', '{"idle_minutes": 30}', '2026-08-06 10:30:00+09'),
  ('60000000-0000-4000-8000-000000000008', '20000000-0000-4000-8000-000000000008', '30000000-0000-4000-8000-000000000008', 18, 'safe', '{"safe_zone": true}', '2026-08-06 10:30:00+09')
on conflict (id) do update set
  haenyeo_id = excluded.haenyeo_id,
  device_id = excluded.device_id,
  score = excluded.score,
  level = excluded.level,
  factors = excluded.factors,
  calculated_at = excluded.calculated_at;

insert into public.alerts (
  id, haenyeo_id, device_id, type, severity, title, message, location, status, occurred_at, acknowledged_at, resolved_at
) values
  ('70000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000006', '30000000-0000-4000-8000-000000000006', 'danger_zone_entry', 'danger', '위험구역 접근 경고', '가상 사용자 AMA-0321이 위험구역에 접근했습니다.', extensions.st_setsrid(extensions.st_makepoint(126.8328, 33.3267), 4326)::extensions.geography, 'open', '2026-08-06 10:25:00+09', null, null),
  ('70000000-0000-4000-8000-000000000002', null, null, 'severe_weather', 'danger', '기상 악화 경고', '제주 남부 연안에 높은 파도가 관측되었습니다.', extensions.st_setsrid(extensions.st_makepoint(126.6100, 33.1700), 4326)::extensions.geography, 'open', '2026-08-06 10:18:00+09', null, null),
  ('70000000-0000-4000-8000-000000000003', '20000000-0000-4000-8000-000000000007', '30000000-0000-4000-8000-000000000007', 'prolonged_idle', 'warning', '장시간 활동 없음', '가상 사용자 AMA-0178의 활동이 30분 동안 감지되지 않았습니다.', extensions.st_setsrid(extensions.st_makepoint(126.2500, 33.2200), 4326)::extensions.geography, 'acknowledged', '2026-08-06 10:10:00+09', '2026-08-06 10:14:00+09', null),
  ('70000000-0000-4000-8000-000000000004', '20000000-0000-4000-8000-000000000008', '30000000-0000-4000-8000-000000000008', 'safe_zone_arrival', 'info', '안전지역 이동 완료', '가상 사용자 AMA-0456이 안전지역으로 이동했습니다.', extensions.st_setsrid(extensions.st_makepoint(126.9100, 33.3900), 4326)::extensions.geography, 'resolved', '2026-08-06 09:58:00+09', '2026-08-06 09:59:00+09', '2026-08-06 10:00:00+09'),
  ('70000000-0000-4000-8000-000000000005', '20000000-0000-4000-8000-000000000003', '30000000-0000-4000-8000-000000000003', 'risk_prediction_update', 'caution', 'AI 위험 예측 업데이트', '제주 동부 연안의 오후 위험도가 상승할 것으로 예측됩니다.', extensions.st_setsrid(extensions.st_makepoint(126.8400, 33.5050), 4326)::extensions.geography, 'open', '2026-08-06 09:45:00+09', null, null)
on conflict (id) do update set
  haenyeo_id = excluded.haenyeo_id,
  device_id = excluded.device_id,
  type = excluded.type,
  severity = excluded.severity,
  title = excluded.title,
  message = excluded.message,
  location = excluded.location,
  status = excluded.status,
  occurred_at = excluded.occurred_at,
  acknowledged_at = excluded.acknowledged_at,
  resolved_at = excluded.resolved_at;

commit;
