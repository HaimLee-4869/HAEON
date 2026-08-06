begin;

create or replace function public.ingest_telemetry(
  p_device_code text,
  p_user_code text,
  p_latitude double precision,
  p_longitude double precision,
  p_speed_kmh numeric,
  p_battery_level smallint,
  p_signal_strength smallint,
  p_activity_status text,
  p_emergency_button boolean,
  p_measured_at timestamptz,
  p_sequence_number bigint,
  p_raw_payload jsonb,
  p_risk_score integer,
  p_risk_level text,
  p_risk_factors jsonb,
  p_alerts jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_device public.devices%rowtype;
  v_assigned_user_code text;
  v_existing_raw_payload jsonb;
  v_latest_sequence bigint;
  v_missing_sequences jsonb := '[]'::jsonb;
  v_alert jsonb;
begin
  select * into v_device
  from public.devices
  where device_code = p_device_code
  for update;

  if not found then
    raise exception using errcode = 'P0001', message = 'UNKNOWN_DEVICE';
  end if;
  if v_device.assigned_haenyeo_id is null then
    raise exception using errcode = 'P0001', message = 'UNASSIGNED_DEVICE';
  end if;

  select user_code into v_assigned_user_code
  from public.haenyeo
  where id = v_device.assigned_haenyeo_id;
  if v_assigned_user_code is distinct from p_user_code then
    raise exception using errcode = 'P0001', message = 'USER_MISMATCH';
  end if;

  select raw_payload into v_existing_raw_payload
  from public.device_locations
  where device_id = v_device.id and sequence_number = p_sequence_number;
  if found then
    return jsonb_build_object(
      'status', case when v_existing_raw_payload = p_raw_payload then 'duplicate' else 'conflict' end
    );
  end if;

  select max(sequence_number) into v_latest_sequence
  from public.device_locations
  where device_id = v_device.id and sequence_number is not null;
  if v_latest_sequence is not null and p_sequence_number < v_latest_sequence then
    return jsonb_build_object('status', 'stale', 'latestSequenceNumber', v_latest_sequence);
  end if;
  if v_latest_sequence is not null and p_sequence_number > v_latest_sequence + 1 then
    select coalesce(jsonb_agg(value order by value), '[]'::jsonb) into v_missing_sequences
    from generate_series(v_latest_sequence + 1, p_sequence_number - 1) value;
  end if;

  insert into public.device_locations (
    device_id, haenyeo_id, latitude, longitude, location, speed_kmh,
    activity_status, measured_at, sequence_number, signal_strength,
    emergency_button, raw_payload
  ) values (
    v_device.id, v_device.assigned_haenyeo_id, p_latitude, p_longitude,
    extensions.ST_SetSRID(extensions.ST_MakePoint(p_longitude, p_latitude), 4326)::extensions.geography,
    p_speed_kmh, p_activity_status, p_measured_at, p_sequence_number,
    p_signal_strength, p_emergency_button, p_raw_payload
  );

  update public.devices
  set battery_level = p_battery_level,
      last_communicated_at = p_measured_at,
      status = 'online'
  where id = v_device.id;

  insert into public.risk_scores (
    haenyeo_id, device_id, score, level, factors, calculated_at
  ) values (
    v_device.assigned_haenyeo_id, v_device.id, p_risk_score,
    p_risk_level, p_risk_factors, p_measured_at
  );

  for v_alert in select value from jsonb_array_elements(p_alerts)
  loop
    insert into public.alerts (
      haenyeo_id, device_id, type, severity, title, message, location, occurred_at
    ) values (
      v_device.assigned_haenyeo_id, v_device.id, v_alert->>'type',
      v_alert->>'severity', v_alert->>'title', v_alert->>'message',
      extensions.ST_SetSRID(extensions.ST_MakePoint(p_longitude, p_latitude), 4326)::extensions.geography,
      (v_alert->>'occurredAt')::timestamptz
    );
  end loop;

  return jsonb_build_object(
    'status', 'accepted',
    'missingSequenceNumbers', v_missing_sequences
  );
end;
$$;

revoke all on function public.ingest_telemetry(
  text, text, double precision, double precision, numeric, smallint, smallint,
  text, boolean, timestamptz, bigint, jsonb, integer, text, jsonb, jsonb
) from public, anon, authenticated;
grant execute on function public.ingest_telemetry(
  text, text, double precision, double precision, numeric, smallint, smallint,
  text, boolean, timestamptz, bigint, jsonb, integer, text, jsonb, jsonb
) to service_role;

commit;
