# NOTA AI for Android · 14.0.0 preview

التطبيق بيعرض ملفات نوتة المحلية في Android WebView. حدّث Android System WebView قبل التجربة. يحتاج Android 8 أو أحدث. سجّل الملاحظات وجرب إعادة الفتح بدون إنترنت. التثبيت منفصل عن المتصفح. انقل الملاحظات عبر تصدير نسخة JSON واستيرادها من الإعدادات. المرفقات والخزنة وسجل الإصدارات غير مدرجين في النسخة العادية. احفظ نسخة الخزنة المشفرة منفصلة. صدّر قبل حذف التطبيق.

الإملاء بيفتح خدمة التعرف على الصوت في الجهاز وقد يستخدم الإنترنت. القراءة تحتاج صوتًا مثبتًا أو موافقة على الصوت الشبكي. الميكروفون للتسجيل عند الطلب. المشاركة وفتح الروابط خارج التطبيق. لا يوجد تسجيل Google مباشر في هذه التجربة. الخدمات الخارجية اختيارية وتعتمد على توافق الخادم مع CORS للمصدر https://appassets.androidplatform.net . لا تستخدم هذا المصدر المشترك كإثبات هوية. لا تضع أسرارًا في الكود. تنبيهات الويب أثناء التشغيل فقط. التقاط الشاشة محظور داخل التطبيق.

## Build
Linux, JDK 17+, Android SDK platform 35, build-tools 35.0.0 and zip. Set ANDROID_HOME and run bash build.sh. Alternatively set BT and JAR to the build-tools directory and android.jar respectively. Optional ECJ points to the Eclipse compiler jar. For preview builds the script generates a local test key. This distribution contains no signing key. Use a separate application ID and your own securely retained key for production. Provide NOTA_STORE (path to single-key keystore) and NOTA_PASS through the build environment. Future updates require a compatible signing certificate. Export data before removing a differently signed preview.

## Tests
From this directory use Node 24 and Bash. Tests mock device APIs and network providers.
```
ln -s assets dist
for t in tests/*.cjs; do node "$t" || exit 1; done
```

المشتريات قائمة محلية بدون ربط بمتاجر أو تنفيذ شراء.

إصدار 13: شاشة الخصوصية والصلاحيات، مشاركة Telegram يدويًا، لا تفويض Google داخل WebView. لا توجد موافقة رسمية من المزوّدين حتى الآن.

إصدار 14: واجهات الأهداف والأرشيف والمفضلة الجديدة، زر الرجوع بالأسفل، NOTA AI بالاتجاه الصحيح، MCP Streamable HTTP الحديث والقديم، وفضفضة مؤقتة محلية أو AI اختياري بعد الموافقة. لا OAuth تلقائي لـ MCP.
