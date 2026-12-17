# Contributing to Sabri Studios

أهلًا بيك. Sabri Studios مشروع مفتوح المصدر، عربي أولًا، ومجاني أولًا.

## قواعد أساسية

- **Clean-room:** ممنوع نسخ كود أو أصول أو بريسيتات من أي منصة تجارية.
  اكتب صياغتك الأصلية دايمًا.
- **Free-first:** أي مزود جديد لازم يبقى مجاني أو محلي أو BYOK.
  ممنوع مفاتيح API في الكود أو الريبو نهائيًا.
- **عربي + إنجليزي:** كل بريسيت جديد له `name_ar` و `name_en`.

## تضيف بريسيت إزاي

1. افتح الملف المناسب في `data/presets/` (camera-moves / lenses /
   lighting / emotions / vfx).
2. ضيف عنصر: `id` فريد بالإنجليزي، `name_en`، `name_ar`، `prompt`
   (جزء برومبت بصياغتك)، و `category`/`intensity` لو الملف بيستخدمهم.
3. شغّل الاختبار: `node packages/core/test/compiler.test.js`
4. حدّث `apps/web/presets.js` من الـ JSON (هيبقى فيه سكريبت توليد قريب).

## تضيف مزود إزاي

نفّذ واجهة `submit`/`poll` في `packages/providers/` وصرّح بفئة التكلفة
(`free` / `free-tier` / `local` / `byok`) وحدود المعدل بصراحة.
