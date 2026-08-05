begin;

create schema if not exists private;

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null,
  email text not null,
  status text not null default 'active' check (status in ('active', 'inactive')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.organization_memberships (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  profile_id uuid not null references public.profiles(id) on delete cascade,
  role text not null check (role in ('super_admin', 'organization_admin', 'operator', 'viewer')),
  status text not null default 'active' check (status in ('active', 'inactive')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint organization_memberships_organization_profile_key
    unique (organization_id, profile_id)
);

create index organization_memberships_profile_id_idx
  on public.organization_memberships(profile_id);
create index organization_memberships_organization_role_idx
  on public.organization_memberships(organization_id, role)
  where status = 'active';

create trigger profiles_set_updated_at before update on public.profiles
for each row execute function public.set_updated_at();
create trigger organization_memberships_set_updated_at
before update on public.organization_memberships
for each row execute function public.set_updated_at();

alter table public.profiles enable row level security;
alter table public.organization_memberships enable row level security;

create or replace function private.is_super_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.organization_memberships membership
    join public.profiles profile on profile.id = membership.profile_id
    where membership.profile_id = (select auth.uid())
      and membership.role = 'super_admin'
      and membership.status = 'active'
      and profile.status = 'active'
  );
$$;

create or replace function private.has_org_role(
  target_organization_id uuid,
  allowed_roles text[]
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select private.is_super_admin()
    or exists (
      select 1
      from public.organization_memberships membership
      join public.profiles profile on profile.id = membership.profile_id
      where membership.profile_id = (select auth.uid())
        and membership.organization_id = target_organization_id
        and membership.role = any (allowed_roles)
        and membership.status = 'active'
        and profile.status = 'active'
    );
$$;

create or replace function private.shares_org_with_profile(target_profile_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select private.is_super_admin()
    or exists (
      select 1
      from public.organization_memberships mine
      join public.organization_memberships target
        on target.organization_id = mine.organization_id
      join public.profiles my_profile on my_profile.id = mine.profile_id
      where mine.profile_id = (select auth.uid())
        and target.profile_id = target_profile_id
        and mine.status = 'active'
        and target.status = 'active'
        and my_profile.status = 'active'
    );
$$;

create or replace function private.can_access_haenyeo(
  target_haenyeo_id uuid,
  allowed_roles text[]
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select private.is_super_admin()
    or exists (
      select 1
      from public.haenyeo person
      where person.id = target_haenyeo_id
        and private.has_org_role(person.organization_id, allowed_roles)
    );
$$;

create or replace function private.can_access_device(
  target_device_id uuid,
  allowed_roles text[]
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select private.is_super_admin()
    or exists (
      select 1
      from public.devices device
      join public.haenyeo person on person.id = device.assigned_haenyeo_id
      where device.id = target_device_id
        and private.has_org_role(person.organization_id, allowed_roles)
    );
$$;

create or replace function private.can_access_related_data(
  target_haenyeo_id uuid,
  target_device_id uuid,
  allowed_roles text[]
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select private.is_super_admin()
    or (
      (target_haenyeo_id is not null or target_device_id is not null)
      and (
        target_haenyeo_id is null
        or private.can_access_haenyeo(target_haenyeo_id, allowed_roles)
      )
      and (
        target_device_id is null
        or private.can_access_device(target_device_id, allowed_roles)
      )
    );
$$;

revoke all on schema private from public, anon;
grant usage on schema private to authenticated;

revoke all on function private.is_super_admin() from public, anon, authenticated;
revoke all on function private.has_org_role(uuid, text[]) from public, anon, authenticated;
revoke all on function private.shares_org_with_profile(uuid) from public, anon, authenticated;
revoke all on function private.can_access_haenyeo(uuid, text[]) from public, anon, authenticated;
revoke all on function private.can_access_device(uuid, text[]) from public, anon, authenticated;
revoke all on function private.can_access_related_data(uuid, uuid, text[]) from public, anon, authenticated;

grant execute on function private.is_super_admin() to authenticated;
grant execute on function private.has_org_role(uuid, text[]) to authenticated;
grant execute on function private.shares_org_with_profile(uuid) to authenticated;
grant execute on function private.can_access_haenyeo(uuid, text[]) to authenticated;
grant execute on function private.can_access_device(uuid, text[]) to authenticated;
grant execute on function private.can_access_related_data(uuid, uuid, text[]) to authenticated;

revoke all on table public.organizations, public.profiles,
  public.organization_memberships, public.haenyeo, public.devices,
  public.device_locations, public.work_sessions, public.risk_scores,
  public.alerts from anon;

grant select, insert, update, delete on table public.organizations,
  public.profiles, public.organization_memberships, public.haenyeo,
  public.devices, public.device_locations, public.work_sessions,
  public.risk_scores, public.alerts to authenticated;

create policy organizations_read on public.organizations
for select to authenticated
using (
  private.has_org_role(
    id,
    array['organization_admin', 'operator', 'viewer']::text[]
  )
);

create policy organizations_super_admin_manage on public.organizations
for all to authenticated
using (private.is_super_admin())
with check (private.is_super_admin());

create policy organizations_admin_update on public.organizations
for update to authenticated
using (private.has_org_role(id, array['organization_admin']::text[]))
with check (private.has_org_role(id, array['organization_admin']::text[]));

create policy profiles_read on public.profiles
for select to authenticated
using (
  id = (select auth.uid())
  or private.shares_org_with_profile(id)
);

create policy profiles_super_admin_manage on public.profiles
for all to authenticated
using (private.is_super_admin())
with check (private.is_super_admin());

create policy organization_memberships_read on public.organization_memberships
for select to authenticated
using (
  profile_id = (select auth.uid())
  or private.has_org_role(
    organization_id,
    array['organization_admin', 'operator', 'viewer']::text[]
  )
);

create policy organization_memberships_super_admin_manage
on public.organization_memberships
for all to authenticated
using (private.is_super_admin())
with check (private.is_super_admin());

create policy haenyeo_read on public.haenyeo
for select to authenticated
using (
  private.has_org_role(
    organization_id,
    array['organization_admin', 'operator', 'viewer']::text[]
  )
);

create policy haenyeo_admin_manage on public.haenyeo
for all to authenticated
using (private.has_org_role(organization_id, array['organization_admin']::text[]))
with check (private.has_org_role(organization_id, array['organization_admin']::text[]));

create policy devices_read on public.devices
for select to authenticated
using (
  private.can_access_haenyeo(
    assigned_haenyeo_id,
    array['organization_admin', 'operator', 'viewer']::text[]
  )
);

create policy devices_admin_manage on public.devices
for all to authenticated
using (
  private.can_access_haenyeo(
    assigned_haenyeo_id,
    array['organization_admin']::text[]
  )
)
with check (
  private.can_access_haenyeo(
    assigned_haenyeo_id,
    array['organization_admin']::text[]
  )
);

create policy device_locations_read on public.device_locations
for select to authenticated
using (
  private.can_access_related_data(
    haenyeo_id,
    device_id,
    array['organization_admin', 'operator', 'viewer']::text[]
  )
);

create policy device_locations_admin_manage on public.device_locations
for all to authenticated
using (
  private.can_access_related_data(
    haenyeo_id,
    device_id,
    array['organization_admin']::text[]
  )
)
with check (
  private.can_access_related_data(
    haenyeo_id,
    device_id,
    array['organization_admin']::text[]
  )
);

create policy device_locations_operator_insert on public.device_locations
for insert to authenticated
with check (
  private.can_access_related_data(
    haenyeo_id,
    device_id,
    array['operator']::text[]
  )
);

create policy device_locations_operator_update on public.device_locations
for update to authenticated
using (
  private.can_access_related_data(
    haenyeo_id,
    device_id,
    array['operator']::text[]
  )
)
with check (
  private.can_access_related_data(
    haenyeo_id,
    device_id,
    array['operator']::text[]
  )
);

create policy work_sessions_read on public.work_sessions
for select to authenticated
using (
  private.can_access_related_data(
    haenyeo_id,
    device_id,
    array['organization_admin', 'operator', 'viewer']::text[]
  )
);

create policy work_sessions_admin_manage on public.work_sessions
for all to authenticated
using (
  private.can_access_related_data(
    haenyeo_id,
    device_id,
    array['organization_admin']::text[]
  )
)
with check (
  private.can_access_related_data(
    haenyeo_id,
    device_id,
    array['organization_admin']::text[]
  )
);

create policy work_sessions_operator_insert on public.work_sessions
for insert to authenticated
with check (
  private.can_access_related_data(
    haenyeo_id,
    device_id,
    array['operator']::text[]
  )
);

create policy work_sessions_operator_update on public.work_sessions
for update to authenticated
using (
  private.can_access_related_data(
    haenyeo_id,
    device_id,
    array['operator']::text[]
  )
)
with check (
  private.can_access_related_data(
    haenyeo_id,
    device_id,
    array['operator']::text[]
  )
);

create policy risk_scores_read on public.risk_scores
for select to authenticated
using (
  private.can_access_related_data(
    haenyeo_id,
    device_id,
    array['organization_admin', 'operator', 'viewer']::text[]
  )
);

create policy risk_scores_admin_manage on public.risk_scores
for all to authenticated
using (
  private.can_access_related_data(
    haenyeo_id,
    device_id,
    array['organization_admin']::text[]
  )
)
with check (
  private.can_access_related_data(
    haenyeo_id,
    device_id,
    array['organization_admin']::text[]
  )
);

create policy risk_scores_operator_insert on public.risk_scores
for insert to authenticated
with check (
  private.can_access_related_data(
    haenyeo_id,
    device_id,
    array['operator']::text[]
  )
);

create policy risk_scores_operator_update on public.risk_scores
for update to authenticated
using (
  private.can_access_related_data(
    haenyeo_id,
    device_id,
    array['operator']::text[]
  )
)
with check (
  private.can_access_related_data(
    haenyeo_id,
    device_id,
    array['operator']::text[]
  )
);

create policy alerts_read on public.alerts
for select to authenticated
using (
  private.can_access_related_data(
    haenyeo_id,
    device_id,
    array['organization_admin', 'operator', 'viewer']::text[]
  )
);

create policy alerts_admin_manage on public.alerts
for all to authenticated
using (
  private.can_access_related_data(
    haenyeo_id,
    device_id,
    array['organization_admin']::text[]
  )
)
with check (
  private.can_access_related_data(
    haenyeo_id,
    device_id,
    array['organization_admin']::text[]
  )
);

create policy alerts_operator_insert on public.alerts
for insert to authenticated
with check (
  private.can_access_related_data(
    haenyeo_id,
    device_id,
    array['operator']::text[]
  )
);

create policy alerts_operator_update on public.alerts
for update to authenticated
using (
  private.can_access_related_data(
    haenyeo_id,
    device_id,
    array['operator']::text[]
  )
)
with check (
  private.can_access_related_data(
    haenyeo_id,
    device_id,
    array['operator']::text[]
  )
);

commit;
