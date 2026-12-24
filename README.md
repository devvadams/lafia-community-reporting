# Lafia Community Problem Reporting System

Responsive web-based prototype for the **Geolocation-Based Community Problem Reporting System with Hotspot Mapping** scoped to **Lafia Metropolis, Nasarawa State, Nigeria** (see [PRD.md](./PRD.md)).

## Key Features

- **Email-based authentication & server-side RBAC**: Self-registration assigns the `resident` role strictly on the server. Administrators access protected dashboard, review, and map endpoints enforced server-side (and via RLS policies in PostgreSQL/PostGIS).
- **Structured reporting**: Residents submit reports across four controlled categories (`infrastructure`, `flooding`, `security`, `public_health`), description, date/time, optional photograph (JPEG/PNG/WebP, max 5 MB), and location captured via browser geolocation or manual Leaflet map selection.
- **Coordinate validation**: Validates WGS84 coordinates against an approximate Lafia LGA study extent. Ward assignment is explicitly marked unverified until official ward boundary polygons are imported.
- **Separate review decision & operational status**: Stores review decision (`pending_review`, `valid`, `duplicate`, `rejected`) separately from operational status (`submitted`, `acknowledged`, `in_progress`, `resolved`) with independent audit logs.
- **Advisory duplicate flagging**: Flags potentially similar submissions based on category, distance (≤ 350 m), time window (≤ 72 h), and keyword similarity. Flags prompt human review and never auto-delete or auto-reject reports.
- **Interactive mapping & descriptive heatmap**: Built with **Leaflet** and **Leaflet.heat**. Primary heatmap uses only accepted (`valid`) reports. Resident email addresses and personal details are excluded from map views and payloads. Includes explicit interpretation disclaimers and manual refresh.

## Quick Start (Local Prototype Mode)

When Supabase environment variables are not configured, the application automatically runs in **Local Prototype Mode** backed by a persistent server-side JSON store (`.data/lafia-store.json`), `scrypt` password hashing, HMAC-SHA256 signed cookies, and local authenticated photo storage (`.data/uploads/`).

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

### Seeded Demo Accounts (Local Mode Only)

| Role | Email | Password |
| --- | --- | --- |
| Administrator | `admin@lafia-demo.local` | `AdminLafia2026!` |
| Resident | `resident@lafia-demo.local` | `ResidentLafia2026!` |

The local store seeds 19 **controlled spatial test records** across Lafia Metropolis (including an intentional pending possible-duplicate pair near Shendam Road junction and an out-of-extent rejected test record).

## Connecting Supabase + PostGIS (Production Mode)

1. Create a Supabase project and enable the `postgis` and `pg_trgm` extensions (the first migration enables them automatically).
2. Run the SQL migrations in order in the Supabase SQL Editor (or via Supabase CLI / MCP):
   - `supabase/migrations/0001_initial_schema.sql`
   - `supabase/migrations/0002_storage_and_rpc.sql`
   - `supabase/migrations/0003_wards_and_audit_fixes.sql`
   - `supabase/migrations/0004_revoke_trigger_rpc_execute.sql`
3. In **Supabase Dashboard → Authentication → URL Configuration**, add your site URL and redirect URLs:
   - Site URL: `https://lafia-community-reporting.vercel.app` (or `http://localhost:3000` for local testing)
   - Redirect URLs:
     - `https://lafia-community-reporting.vercel.app/auth/callback`
     - `https://lafia-community-reporting.vercel.app/auth/callback/**`
     - `http://localhost:3000/auth/callback`
     - `http://localhost:3000/auth/callback/**`
4. Copy `.env.example` to `.env.local` (and add the same variables in Vercel Project Settings → Environment Variables):
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (legacy `NEXT_PUBLIC_SUPABASE_ANON_KEY` is also accepted as a fallback)
   - `NEXT_PUBLIC_SITE_URL` (`https://lafia-community-reporting.vercel.app`)
5. Register your admin account through `/auth`, then promote it directly in the Supabase SQL Editor:
   ```sql
   update public.profiles set role = 'admin' where email = 'you@example.com';
   ```
6. Deploy to an HTTPS host (such as **Vercel**) so mobile browsers permit live GPS geolocation and camera capture (browsers block both on plain `http://192.168.x.x:3000` LAN addresses).
   - Once `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (or legacy `NEXT_PUBLIC_SUPABASE_ANON_KEY`) are set, the app automatically switches from Local Prototype Mode to Supabase Auth, PostgreSQL/PostGIS, RLS, and private Supabase Storage (`report-images`).
   - Session cookies refresh automatically via `src/middleware.ts` using `getClaims()` with `Cache-Control: private, no-store` header propagation, and unauthenticated requests to `/report`, `/my-reports`, and `/admin/**` redirect to `/auth?next=...`.

## Design System

- **Typography**: Poppins (weights 300–700 via `next/font/google`)
- **Palette**: `#30AFFF` (Azure Accent), `#2391FF` (Civic Primary), `#E00000` (Alert / Critical), `#000000` (Primary Ink), `#FFFFFF` (Canvas)
- **Motion & Feedback**: Framer Motion transitions + Sonner toast notifications

## Scope Limitations (PRD Appendix B)

- Not an emergency-response or government dispatch platform.
- Descriptive heatmap shows relative concentration in the available dataset only—it does not prove incident prevalence or predict future risk.
- Possible duplicate flags are advisory only and never automatically delete or reject reports.
- Ward assignment is not claimed as verified unless an official boundary dataset is imported.
- Real-time map updates and offline report submission are out of scope.
