# 🎬 Sabri Studios — صبري ستوديوز

**استوديو فيديو بالذكاء الاصطناعي، مفتوح المصدر ومجاني أولًا — وعقل كانو هو اللي بيسوقه.**

Sabri Studios is an open-source, free-first AI video studio: cinema-grade camera
presets, consistent characters, image/text-to-video across multiple models,
VFX presets, lipsync, storyboard planning — all drivable by an AI agent
(Kano) through tool definitions. Clean-room implementation: original code,
original preset wording, no proprietary assets. Inspired by the *feature
categories* of commercial AI video platforms, built our own way.

جزء من منظومة **Non-Human** بتاعة أحمد صبري. الفكرة: بدل ما تدفع اشتراك
لمنصة مقفولة، يبقى عندك استوديو بتاعك، أدواته مفتوحة، والموديلات اللي
وراه مجانية أو محلية أو بمفتاحك إنت (BYOK) — وكانو (الوكيل) يقدر يخطط
اللقطات وينفذها بالأدوات دي.

## خريطة المميزات / Feature map

| الفئة | الحالة في v0.2 | الخطة |
|---|---|---|
| Cinema Studio — بريسيتات كاميرا وعدسات وإضاءة | ✅ 64 حركة كاميرا + 20 عدسة + 22 إضاءة + 20 إحساس | مكتبة أكبر + معاينة فيديو لكل بريسيت |
| ثبات الشخصية Character consistency | ✅ Character sheet بيتحول لـ anchor في البرومبت | صور مرجعية + face/identity embeddings |
| Text-to-Video متعدد الموديلات | 🟡 Prompt compiler + provider adapters (stubs) | Wan / LTX محلي، Veo / Kling بـ BYOK |
| Image-to-Video | 🟡 في تعريف الأداة (`imageUrl`) | ربط فعلي بالمزودين |
| VFX / بريسيتات فيرال | ✅ 35 بريسيت VFX أصلية الصياغة | معاينات + ترندات مصرية/عربية |
| Lipsync / أفاتار بيتكلم | 🟡 تعريف أداة جاهز | موديلات مفتوحة محلية |
| UGC / Marketing studio | ⏳ مخطط | قوالب إعلانات + منتج + سكريبت |
| Canvas: inpaint / outpaint | 🟡 تعريف أداة جاهز | محرر كانفس في الويب |
| Storyboard | ✅ `compileStoryboard` + أداة وكيل | توليد صور لكل لقطة + تصدير |
| عقل الوكيل Agent / MCP | ✅ `tools/agent-tools.json` | خادم MCP فعلي يسوقه كانو |

## استراتيجية المزودين: مجاني أولًا / Free-first providers

1. **مجاني بدون مفتاح** — Pollinations للصور (مستخدم أصلًا في تطبيق
   Non-Human كمحرك صور افتراضي).
2. **محلي مفتوح المصدر** — Wan و LTX-Video و HunyuanVideo على جهازك
   (سيرفر البيت)؛ التكلفة كهربا بس.
3. **BYOK** — موديلات مدفوعة زي Veo و Kling و Runway بمفتاح المستخدم
   نفسه فقط. **ممنوع** أي مفتاح يتحط في الكود أو الريبو، وممنوع الصرف
   من غير قرار صريح من صاحب الحساب.

## جرّب دلوقتي / Quick start

```bash
# الواجهة التجريبية — من غير أي تثبيت
open apps/web/index.html        # أو افتح الملف في المتصفح

# اختبار الـ prompt compiler
node packages/core/test/compiler.test.js
```

اختار حركة كاميرا وعدسة وإضاءة وVFX، وهتشوف البرومبت الجاهز للموديل
بيتبني لايف، مع negative prompt وشخصية ثابتة. ودوس «ولّد صورة مجانًا»
عشان تولّد still فعلي بـ Pollinations (مجاني، من غير مفتاح) وتنزّله.

## البنية / Structure

```
sabri-studios/
├── apps/web/            واجهة تجريبية ثابتة (بدون build)
├── packages/core/       prompt compiler + preset engine
├── packages/providers/  provider adapters (free / local / BYOK)
├── data/presets/        مكتبة البريسيتات (JSON، عربي + إنجليزي)
├── tools/               تعريفات أدوات الوكيل (MCP-shaped)
├── ARCHITECTURE.md      المعمارية بالتفصيل
└── README.md
```

## خارطة الطريق / Roadmap

- **Phase 1:** سقالة + بريسيتات + compiler + واجهة تجريبية.
- **Phase 2 (دلوقتي):** توليد صور Pollinations شغال فعليًا في الواجهة ✅، وبعده فيديو LTX/Wan محلي على سيرفر
  البيت، job queue، حفظ المشاريع والشخصيات.
- **Phase 3:** lipsync محلي، canvas inpaint/outpaint، UGC templates،
  storyboard بالصور.
- **Phase 4:** خادم MCP كامل — كانو يخطط وينفذ فيديو كامل من جملة واحدة،
  ونشر الريبو open source على GitHub.

## الترخيص

MIT — شوف [LICENSE](LICENSE). المساهمة: [CONTRIBUTING.md](CONTRIBUTING.md).
