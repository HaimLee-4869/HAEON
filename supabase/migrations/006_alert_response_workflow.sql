alter table public.alerts
  add column if not exists assigned_profile_id uuid references public.profiles(id) on delete set null,
  add column if not exists response_started_at timestamptz;

alter table public.alerts drop constraint if exists alerts_status_check;
alter table public.alerts drop constraint if exists alerts_status_timestamps;
alter table public.alerts drop constraint if exists alerts_response_after_occurrence;

alter table public.alerts
  add constraint alerts_status_check
    check (status in ('open', 'acknowledged', 'responding', 'resolved')),
  add constraint alerts_response_after_occurrence
    check (response_started_at is null or response_started_at >= occurred_at),
  add constraint alerts_status_timestamps check (
    (status = 'open' and acknowledged_at is null and response_started_at is null and resolved_at is null)
    or (status = 'acknowledged' and acknowledged_at is not null and response_started_at is null and resolved_at is null)
    or (status = 'responding' and acknowledged_at is not null and response_started_at is not null and resolved_at is null)
    or (status = 'resolved' and resolved_at is not null)
  );

create index if not exists alerts_assigned_profile_status_idx
  on public.alerts(assigned_profile_id, status, occurred_at desc);
