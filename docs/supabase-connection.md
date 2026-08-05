# Supabase connection foundation

HAEON SAFE uses separate typed Supabase clients for browser and server code. The UI still reads mock data; these clients only establish the connection foundation.

## Environment variables

Copy the existing placeholders from `.env.example` into `.env.local` and fill them with the HAEON project's public values:

```dotenv
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=
```

The URL must be an HTTPS `*.supabase.co` project URL. The key must be a current `sb_publishable_...` key. Client creation throws a clear error when either value is missing or malformed.

Both values are public browser configuration, but they must still point to the intended project. Never place a secret key or service-role key in a `NEXT_PUBLIC_` variable or browser code. Service-role credentials bypass RLS and are outside this connection layer.

## Browser client

Use `createClient` from `@/lib/supabase/client` inside Client Components or other browser-only modules:

```tsx
"use client";

import { createClient } from "@/lib/supabase/client";

const supabase = createClient();
```

## Server client

Use the asynchronous factory from `@/lib/supabase/server` in Server Components, Server Actions, and Route Handlers:

```tsx
import { createClient } from "@/lib/supabase/server";

const supabase = await createClient();
```

The server client reads request cookies using the asynchronous Next.js App Router `cookies()` API. Cookie writes are tolerated in read-only Server Component contexts; the future auth proxy will be responsible for refreshing sessions and writing updated cookies.

## Current access behavior

All seven application tables have RLS enabled and currently have no policies. Supabase clients initialize normally without an Auth session, but queries made with the publishable key cannot read table rows. An empty result or permission-related response at this stage reflects the intentional RLS deny-by-default posture, not a client initialization failure.

The dashboard and risk pages therefore continue to use mock data. This step does not connect UI repositories to Supabase.

## Next Auth and RLS stage

1. Define the user, organization-membership, and role model.
2. Implement Supabase Auth login and session refresh through an App Router proxy.
3. Add least-privilege RLS policies scoped by organization and role.
4. Test anonymous, authenticated, cross-organization, and privileged access separately.
5. Run Supabase security and performance advisors.
6. Only after access tests pass, introduce typed repositories and migrate individual UI reads from mock data.
