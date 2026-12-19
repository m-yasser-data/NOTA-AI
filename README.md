# NOTA-AI | أداة نوتة

تطبيق ويب تقدمي (**Local-First PWA**) خفيف وسريع لإدارة الملاحظات، المهام، الأهداف، ومساحة العمل اليومية، مصمم للعمل محلياً وبدون إنترنت (**Offline-Ready**) بحجم إجمالي أقل من 1 ميجابايت مع خط عربي مدمج (`Noto Arabic`).

[![Live App](https://img.shields.io/badge/Live%20App-فتح%20التطبيق-2ea44f?style=for-the-badge)](https://m-yasser-data.github.io/NOTA-AI/)
[![PWA](https://img.shields.io/badge/PWA-Offline%20Ready-0969da?style=for-the-badge)](https://m-yasser-data.github.io/NOTA-AI/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow?style=for-the-badge)](./LICENSE)

---

## التشغيل المباشر والتثبيت على الموبايل

افتح التطبيق مباشرة من الرابط الحي:
**https://m-yasser-data.github.io/NOTA-AI/**

### تثبيته كتطبيق مستقل على الأندرويد (Chrome)
1. افتح الرابط في متصفح **Google Chrome**.
2. اضغط على القائمة (`⋮`) بالأعلى واختار **Install app** (تثبيت التطبيق).
3. بعد التثبيت ستظهر أيقونة **نوتة** على الشاشة الرئيسية وتعمل بشاشة كاملة وبدون إنترنت عبر `Service Worker`.

### تثبيته على الآيفون (Safari)
1. افتح الرابط في متصفح **Safari**.
2. اضغط على زر المشاركة (**Share**) ثم اختار **Add to Home Screen**.

---

## الوحدات الأساسية داخل المشروع

* **النواة والأداء بدون إنترنت:** ملفات `index.html` و `manifest.webmanifest` و `sw.js` مع معالج ذاكرة خلفي (`memory-worker.js`) وخط عربي محلي (`noto-arabic.woff2`).
* **مساحة العمل والإنتاجية:** وحدات المكتب والعمل (`desk.js`, `work.js`)، الصفحات (`pages.js`)، المهام (`tasks.js`)، الأهداف (`goals.js`)، والمخطط (`planner.js`).
* **المساعد والخدمات:** المحرك الرئيسي (`app.js`)، المساعد (`assistant.js`)، والخدمات (`services.js`).
* **الصوت وقراءة النصوص والميديا:** وحدة الصوت (`voice.js`)، استخراج النصوص (`ocr.html`, `ocr.js`)، الميديا والاستوديو (`media.js`, `studio.js`, `art.js`).
* **التخزين والأمان والربط:** التخزين المحلي (`local.js`)، الحماية (`safe.js`)، المزامنة (`sync.js`)، وحدات الربط (`connect.js`, `bridge.js`, `relay.js`)، والمختبر (`lab.js`, `ten.js`).

---

## التشغيل المحلي على الكمبيوتر (Localhost)

لتشغيل المشروع محلياً (يجب استخدام سيرفر محلي وليس فتح `index.html` مباشرة حتى يعمل الـ Service Worker والـ Web Worker):

```bash
git clone https://github.com/m-yasser-data/NOTA-AI.git
cd NOTA-AI
python -m http.server 8080
```

## الإصدار 12

المشتريات قائمة شخصية محلية. سجّل المنتج والكمية والسعر وعلّم عليه بعد الشراء. تظهر المنتجات المنتظرة والمكتملة وحساب المصروف والمتبقي. لا توجد حسابات أو روابط للمتاجر ولا عمليات شراء تلقائية.

### Android 12.0.0 (تجريبي)

- [تحميل APK](./downloads/NOTA-AI-12.apk) — Android 8 أو أحدث. نفس توقيع APK للإصدار السابق.
- [الكود المصدري ودليل البناء](./android/README.md).
- [اختبارات الويب](./test-web.sh) باستخدام Node 24.

نسخة Android المحلية تعمل بدون إنترنت للميزات المحلية. تسجيل الدخول المباشر إلى Google في APK يحتاج إعدادًا إضافيًا. نجحت الاختبارات البرمجية والبناء والتوقيع. التثبيت الفعلي على جهاز Android لم يتم اختباره بعد. لا يتضمن المستودع مفتاح التوقيع الخاص أو مفاتيح API.

