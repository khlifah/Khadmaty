# Khadamaty — منصة خدمات (Khadamaty)

نظرة عامة

Khadamaty هو مشروع متكامل لتقديم وإدارة الخدمات بين العملاء ومقدمي الخدمة، مبني بشكل أساسي باستخدام TypeScript وSupabase للـ backend، مع تطبيقات Flutter للهواتف المحمولة.

المزايا الأساسية

- تسجيل ومصادقة المستخدمين عبر Supabase Auth
- نظام أدوار: customer / provider / admin
- لوحة إدارة وRealtime لتحديث الطلبات
- واجهة عربية (RTL) للتجربة المحلية

التقنيات

- Backend: Supabase (Postgres + RLS + Storage)
- Mobile: Flutter / Dart
- Web dashboard: TypeScript / React / Vite (راجع مجلدات المشروع)

تشغيل محلي (موجز)

1. إعداد Supabase: أنشئ مشروع Supabase ونسخ مفاتيح env.
2. تطبيق قواعد البيانات: شغّل سكربتات SQL في `supabase/migrations` بالترتيب.
3. تشغيل الواجهة:
   - لوحة الويب (إذا كانت موجودة): اتبع README داخل المجلد الرئيسي.
   - تطبيق Flutter: انتقل إلى `artifacts/khadamaty_flutter` ثم:
     ```bash
     flutter pub get
     flutter run --dart-define=SUPABASE_URL=https://YOUR_PROJECT.supabase.co --dart-define=SUPABASE_ANON_KEY=YOUR_ANON_KEY
     ```

محتويات مهمة

- `supabase/` — ملفات المايجريشن وملفات الإعداد
- `artifacts/khadamaty_flutter/` — تطبيق Flutter للعملاء والمزودين

ملاحظات نشر

- يمكن نشر الويب على خدمات مثل Render أو Vercel. تأكد من إعداد متغيرات البيئة بشكل صحيح.

الاتصال

- مطوّر المشروع: خليفـة طاهر — [GitHub](https://github.com/khlifah) · [LinkedIn](https://www.linkedin.com/in/khlifah-taher-5657a340a)
- البريد: khlifahalmrwni@gmail.com

---

شكراً لمراجعتك — إن أردت أضيف لقطة شاشة للتطبيق أو أدرج روابط العرض الحي، أرسل الصور وسأضمّنها في هذا README.