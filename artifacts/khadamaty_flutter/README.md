# Khadamaty Flutter

Flutter/Dart mobile app for customers and providers, connected directly to Supabase.

## What is included

- One mobile app with role-based entry: customer or provider
- Supabase Auth for sign in and sign up
- Customer pages: home, services, service detail, orders, profile
- Provider pages: dashboard, my services, add service, incoming orders, profile
- Provider approval flow with Supabase Realtime updates
- Arabic-first UI with RTL

## Required env vars

- `SUPABASE_URL`
- `SUPABASE_ANON_KEY`

## Run

```bash
cd artifacts/khadamaty_flutter
flutter pub get
flutter run --dart-define=SUPABASE_URL=https://YOUR_PROJECT.supabase.co --dart-define=SUPABASE_ANON_KEY=YOUR_ANON_KEY
```

## Notes

- The web admin dashboard remains a separate web app.
- The old Expo app still exists in `artifacts/khadamaty-mobile` as a legacy reference only.
- Apply the SQL files in `supabase/migrations` before running the Flutter app.
