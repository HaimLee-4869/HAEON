# Supabase Auth and RLS

This authorization model is in place before login UI is added. All application policies apply only to the `authenticated` database role; `anon` has no table privileges or policies for the nine application tables.

## Create a development user

1. Open the HAEON project in Supabase Dashboard.
2. Go to **Authentication → Users → Add user**.
3. Enter a development-only email and password and create the user.
4. Copy the generated user UUID. Do not commit the email, password, UUID, secret key, or service-role key.

Creating an Auth user adds a row to `auth.users`; it does not automatically create a `profiles` row. In Dashboard SQL Editor, connect the Auth user to a profile with placeholders replaced locally:

```sql
insert into public.profiles (id, display_name, email)
select id, '<DISPLAY_NAME>', email
from auth.users
where id = '<AUTH_USER_UUID>'::uuid;
```

## Bootstrap the first super admin

The bootstrap must be performed in Dashboard SQL Editor by a trusted project administrator. A super admin membership is attached to one existing organization for uniqueness and audit purposes, but grants global access through the RLS helper.

```sql
insert into public.organization_memberships (
  organization_id,
  profile_id,
  role
)
values (
  '<EXISTING_ORGANIZATION_UUID>'::uuid,
  '<AUTH_USER_UUID>'::uuid,
  'super_admin'
);
```

Do not run bootstrap SQL through a browser client. After the first super admin exists, future membership administration can use an authenticated, audited server-side flow governed by RLS.

## Add an organization membership

Run this as the trusted bootstrap administrator or, later, through the super-admin management flow:

```sql
insert into public.organization_memberships (
  organization_id,
  profile_id,
  role,
  status
)
values (
  '<ORGANIZATION_UUID>'::uuid,
  '<PROFILE_UUID>'::uuid,
  '<organization_admin|operator|viewer>',
  'active'
);
```

Each profile can have at most one membership per organization. Inactive profiles or memberships grant no organization access.

## Permission matrix

| Role | Organizations | Profiles and memberships | Haenyeo and devices | Locations, sessions, risks, alerts |
| --- | --- | --- | --- | --- |
| `anon` | Denied | Denied | Denied | Denied |
| `viewer` | Read own organizations | Read self and same-organization members | Read own organization | Read own organization |
| `operator` | Read own organizations | Read self and same-organization members | Read own organization | Read, insert, and update own organization; no delete |
| `organization_admin` | Read and update own organizations | Read self and same-organization members; cannot change roles | Manage own organization | Manage own organization |
| `super_admin` | Manage all | Manage all | Manage all | Manage all, including global alerts without a linked person or device |

Devices inherit organization scope from their assigned haenyeo. Unassigned devices are visible only to super admins. Related records validate every non-null haenyeo and device link; a row combining links from different organizations is not accessible to either organization. Alerts with neither link are global and super-admin-only.

## RLS test procedure

Use separate development users for each role. Inspect both successful results and Supabase errors; never test with a service-role key because it bypasses RLS.

1. **anon:** sign out, then attempt `select` on every application table. Every request must be denied.
2. **viewer:** verify reads in the assigned organization succeed. Verify inserts, updates, deletes, and rows from another organization fail.
3. **operator:** verify organization-scoped reads succeed. Verify insert/update for `device_locations`, `work_sessions`, `risk_scores`, and `alerts`; verify delete and changes to organizations, profiles, memberships, haenyeo, and devices fail.
4. **organization_admin:** verify CRUD for organization-scoped business data and organization updates. Verify other organizations and membership/profile changes fail.
5. **super_admin:** verify access across organizations and management of profiles and memberships.
6. For cross-organization tests, use two organizations with different haenyeo/device rows and verify IDs from organization B cannot be read or written by organization A users.
7. Set a profile or membership to `inactive` and verify its organization access stops.

After testing, delete only the temporary Auth users and authorization rows created for the test. Do not place credentials in migrations or seed files.
