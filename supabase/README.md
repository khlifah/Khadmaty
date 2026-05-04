# Supabase Backend

This folder is the new source of truth for the backend.

## Contents

- `migrations/202605040001_base_schema.sql`
  Creates auth-linked tables, triggers, helper functions, and core relations.
- `migrations/202605040002_rls_policies.sql`
  Enables Row Level Security and adds policies for customer, provider, and admin access.
- `migrations/202605040003_storage.sql`
  Creates storage buckets and object policies.
- `migrations/202605040004_mobile_rpc.sql`
  Adds helper RPCs for the Flutter app without opening wider read access.
- `migrations/202605040005_realtime.sql`
  Adds the main tables to `supabase_realtime`.
- `seed.sql.example`
  Example SQL to promote the first user into an admin.

## Required Supabase env vars

- `SUPABASE_URL`
- `SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`

## Important assumptions

- `profiles.id` is the same as `auth.users.id`
- Public signup only creates `customer` or `provider` users
- `admin` users are created manually, then promoted through `seed.sql.example`
- Signup uses Supabase Auth metadata:
  - `full_name`
  - `phone`
  - `role`
  - `profession` for providers
- New providers are created with `verification_status = 'pending'`

## Apply manually for now

Supabase CLI is not installed in the current environment, so these SQL files are ready to run in:

- Supabase SQL Editor
- or Supabase CLI later after installation

Suggested order:

1. `202605040001_base_schema.sql`
2. `202605040002_rls_policies.sql`
3. `202605040003_storage.sql`
4. `202605040004_mobile_rpc.sql`
5. `202605040005_realtime.sql`
6. `seed.sql.example` after creating the first admin account

## App env vars

Flutter mobile app:

- `SUPABASE_URL`
- `SUPABASE_ANON_KEY`

Admin dashboard:

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`
