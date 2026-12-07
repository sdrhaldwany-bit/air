# ERGO AI

واجهة عربية RTL لمحادثات النص مع Amazon Ergo 1.0.

## الملفات
- `index.html`: واجهة الموقع.
- `worker.js`: Cloudflare Worker الذي يمرر الطلبات إلى Amazon Bedrock.

## النشر
الموقع موجود في مجلد `ergo/` داخل مستودع GitHub Pages الحالي:
`https://sdrhaldwany-bit.github.io/air/ergo/`

واجهة API:
`https://ergo-ai-api.sdrhaldwane.workers.dev`

## إعداد اتصال Amazon Bedrock
1. فعّل الوصول إلى Amazon Ergo 1.0 في حساب Amazon Bedrock.
2. أنشئ Bedrock API key (AWS_BEARER_TOKEN_BEDROCK) وفق وثائق AWS.
3. في Cloudflare Dashboard افتح Worker باسم `ergo-ai-api`.
4. افتح Settings → Variables and Secrets → Add → Secret.
5. الاسم: `AWS_BEARER_TOKEN_BEDROCK`، والقيمة: المفتاح الذي أنشأته في AWS.
6. احفظ الإعداد ثم اختبر `GET /` على عنوان الـ Worker؛ يجب أن تصبح `configured: true`.

لا تضع المفتاح في ملفات GitHub أو في كود المتصفح. استدعاءات النموذج عبر Bedrock مدفوعة حسب الاستخدام؛ تحقق من الأسعار وحدود الحساب قبل تفعيلها.

## ملاحظات
- الموديل المستخدم: `global.amazon.ergo-1.0`.
- Ergo نموذج نصّي؛ لا يدعم إدخال الصور في هذا الموقع.
- سجل المحادثات والملاحظات محفوظ محلياً في المتصفح فقط.
