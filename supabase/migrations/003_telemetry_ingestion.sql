begin;

alter table public.device_locations
  add column sequence_number bigint,
  add column signal_strength smallint,
  add column emergency_button boolean not null default false,
  add column raw_payload jsonb;

alter table public.device_locations
  add constraint device_locations_sequence_number_non_negative
    check (sequence_number is null or sequence_number >= 0),
  add constraint device_locations_signal_strength_range
    check (signal_strength is null or signal_strength between -140 and 0),
  add constraint device_locations_raw_payload_object
    check (raw_payload is null or jsonb_typeof(raw_payload) = 'object'),
  add constraint device_locations_device_sequence_key
    unique (device_id, sequence_number);

comment on column public.device_locations.sequence_number is
  'Device-scoped monotonic sequence used for idempotency and ordering.';
comment on column public.device_locations.raw_payload is
  'Original validated JSON payload retained for ingestion audit and conflict diagnosis.';

create index device_locations_device_sequence_desc_idx
  on public.device_locations(device_id, sequence_number desc);

commit;
