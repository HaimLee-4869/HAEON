begin;

create schema if not exists extensions;
create extension if not exists postgis with schema extensions;

create table public.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  type text not null check (type in ('fishery_cooperative', 'local_government', 'public_agency', 'company')),
  region text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.haenyeo (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete restrict,
  user_code text not null unique,
  display_name text not null,
  user_type text not null check (user_type in ('haenyeo', 'fisher')),
  status text not null default 'active' check (status in ('active', 'inactive')),
  activity_region text not null,
  emergency_contact text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.devices (
  id uuid primary key default gen_random_uuid(),
  device_code text not null unique,
  device_type text not null,
  network_type text not null check (network_type in ('lora', 'lte', 'simulator')),
  status text not null check (status in ('online', 'offline', 'maintenance')),
  battery_level smallint check (battery_level between 0 and 100),
  assigned_haenyeo_id uuid references public.haenyeo(id) on delete set null,
  last_communicated_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on column public.devices.assigned_haenyeo_id is
  'Current assignment. A device row can reference at most one user; assignment history belongs in a future history table.';

create table public.device_locations (
  id uuid primary key default gen_random_uuid(),
  device_id uuid not null references public.devices(id) on delete cascade,
  haenyeo_id uuid not null references public.haenyeo(id) on delete cascade,
  latitude double precision not null check (latitude between -90 and 90),
  longitude double precision not null check (longitude between -180 and 180),
  location extensions.geography(Point, 4326) not null,
  speed_kmh numeric(7, 2) check (speed_kmh >= 0),
  activity_status text not null,
  measured_at timestamptz not null,
  created_at timestamptz not null default now()
);

create table public.work_sessions (
  id uuid primary key default gen_random_uuid(),
  haenyeo_id uuid not null references public.haenyeo(id) on delete restrict,
  device_id uuid not null references public.devices(id) on delete restrict,
  started_at timestamptz not null,
  ended_at timestamptz,
  departure_location extensions.geography(Point, 4326),
  returned_safely boolean,
  status text not null check (status in ('scheduled', 'active', 'completed', 'cancelled')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint work_sessions_time_order check (ended_at is null or ended_at >= started_at),
  constraint work_sessions_active_end check (status <> 'active' or ended_at is null)
);

create table public.risk_scores (
  id uuid primary key default gen_random_uuid(),
  haenyeo_id uuid not null references public.haenyeo(id) on delete cascade,
  device_id uuid not null references public.devices(id) on delete cascade,
  score integer not null check (score between 0 and 100),
  level text not null check (level in ('safe', 'caution', 'warning', 'danger')),
  factors jsonb not null default '{}'::jsonb check (jsonb_typeof(factors) = 'object'),
  calculated_at timestamptz not null,
  created_at timestamptz not null default now()
);

create table public.alerts (
  id uuid primary key default gen_random_uuid(),
  haenyeo_id uuid references public.haenyeo(id) on delete set null,
  device_id uuid references public.devices(id) on delete set null,
  type text not null,
  severity text not null check (severity in ('info', 'caution', 'warning', 'danger')),
  title text not null,
  message text not null,
  location extensions.geography(Point, 4326),
  status text not null default 'open' check (status in ('open', 'acknowledged', 'resolved')),
  occurred_at timestamptz not null,
  acknowledged_at timestamptz,
  resolved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint alerts_acknowledged_after_occurrence check (acknowledged_at is null or acknowledged_at >= occurred_at),
  constraint alerts_resolved_after_occurrence check (resolved_at is null or resolved_at >= occurred_at),
  constraint alerts_status_timestamps check (
    (status = 'open' and acknowledged_at is null and resolved_at is null)
    or (status = 'acknowledged' and acknowledged_at is not null and resolved_at is null)
    or (status = 'resolved' and resolved_at is not null)
  )
);

create index organizations_type_idx on public.organizations(type);
create index organizations_created_at_idx on public.organizations(created_at desc);
create index haenyeo_organization_id_idx on public.haenyeo(organization_id);
create index haenyeo_status_idx on public.haenyeo(status);
create index haenyeo_created_at_idx on public.haenyeo(created_at desc);
create index devices_assigned_haenyeo_id_idx on public.devices(assigned_haenyeo_id);
create index devices_status_idx on public.devices(status);
create index devices_last_communicated_at_idx on public.devices(last_communicated_at desc);
create index devices_created_at_idx on public.devices(created_at desc);
create index device_locations_device_measured_at_idx on public.device_locations(device_id, measured_at desc);
create index device_locations_haenyeo_measured_at_idx on public.device_locations(haenyeo_id, measured_at desc);
create index device_locations_measured_at_idx on public.device_locations(measured_at desc);
create index device_locations_location_gist_idx on public.device_locations using gist(location);
create index work_sessions_haenyeo_started_at_idx on public.work_sessions(haenyeo_id, started_at desc);
create index work_sessions_device_started_at_idx on public.work_sessions(device_id, started_at desc);
create index work_sessions_status_idx on public.work_sessions(status);
create index work_sessions_ended_at_idx on public.work_sessions(ended_at desc) where ended_at is not null;
create index risk_scores_haenyeo_calculated_at_idx on public.risk_scores(haenyeo_id, calculated_at desc);
create index risk_scores_device_calculated_at_idx on public.risk_scores(device_id, calculated_at desc);
create index risk_scores_level_idx on public.risk_scores(level);
create index alerts_haenyeo_occurred_at_idx on public.alerts(haenyeo_id, occurred_at desc);
create index alerts_device_occurred_at_idx on public.alerts(device_id, occurred_at desc);
create index alerts_status_occurred_at_idx on public.alerts(status, occurred_at desc);
create index alerts_severity_occurred_at_idx on public.alerts(severity, occurred_at desc);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger organizations_set_updated_at before update on public.organizations
for each row execute function public.set_updated_at();
create trigger haenyeo_set_updated_at before update on public.haenyeo
for each row execute function public.set_updated_at();
create trigger devices_set_updated_at before update on public.devices
for each row execute function public.set_updated_at();
create trigger work_sessions_set_updated_at before update on public.work_sessions
for each row execute function public.set_updated_at();
create trigger alerts_set_updated_at before update on public.alerts
for each row execute function public.set_updated_at();

alter table public.organizations enable row level security;
alter table public.haenyeo enable row level security;
alter table public.devices enable row level security;
alter table public.device_locations enable row level security;
alter table public.work_sessions enable row level security;
alter table public.risk_scores enable row level security;
alter table public.alerts enable row level security;

-- Future RLS policies belong here after Auth and membership tables exist:
-- 1. administrators: organization-wide management and audit access
-- 2. fishery cooperatives: rows scoped to their organization_id
-- 3. family/guardians: explicitly linked users with read-only, minimum access
-- No anon policy is intentionally defined in this migration.

commit;
