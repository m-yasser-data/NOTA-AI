'use strict';
desk.on('privacy',()=>{
 const {frame,tile,tip,button,row,close}=desk;
 const android=location.origin==='https://appassets.androidplatform.net';
 const external=(url,label)=>'<a href="'+url+'" target="_blank" rel="noopener noreferrer" class="a-link">'+esc(label)+'</a>';
 frame('privacy',
  tip('الربط اختياري. كل الأدوات المحلية شغالة من غير حساب أو مفتاح API.')+
  '<h3>إدارة الصلاحيات</h3>'+
  tile(()=>{close();notaServices.open('google')},'Google',android?'استخدام يدوي · تسجيل الدخول المباشر غير مفعّل':notaServices.connected()?'جلسة تفويض متصلة · إدارة أو إلغاء الصلاحيات':'ربط اختياري · لا يوجد تفويض نشط','plug','sky')+
  '<p class="d-muted">تقدر تلغي تفويض Google حتى لو الجلسة انتهت: '+external('https://myaccount.google.com/connections','إدارة الوصول عند Google')+'</p>'+
  '<h3>إيه اللي بيتشارك؟</h3>'+
  '<p>Google: بريد ومعرّف الحساب، وعنوان ووقت الموعد عند حفظه، أو نسخة من الملاحظات العادية والتصنيفات والمهام في Drive بعد موافقتك. ملف النسخة غير مشفّر من طرف نوتة. مفيش صلاحية Gmail أو جهات الاتصال أو كل ملفات Drive.</p>'+
  '<p>Microsoft وTelegram: فتح الخدمة أو مشاركة يدوية، من غير وصول مستمر للحساب. استيراد Trello وGranola ممكن بملف نصّي مصدّر من الخدمة، مش اتصال مباشر.</p>'+
  '<p>الذكاء الخارجي وMCP والوكيل: الطلبات اللي بتختار إرسالها بتروح للمزوّد اللي حددته. مفاتيح AI في الذاكرة، أو مشفّرة بكلمة سر لو اخترت الحفظ. قبل مشاركة نص خاص راجع سياسة المزوّد.</p>'+
  '<p>الملاحظات العادية محلية وغير مشفّرة على مستوى التطبيق. الخزنة مشفّرة بكلمة سر ومنفصلة عن النسخ والمزامنة، والفضفضة المؤقتة لا تُضم للنسخ. ردود الفضفضة محلية افتراضيًا؛ اختيار AI والإرسال يشارك آخر ١٢ رسالة مع مزوّدك وقد يحتفظ بها وفق سياسته. مفيش إعلانات أو أدوات تحليلات مضافة في نوتة، لكن خدمات الاستضافة والمزوّدين ليها سياساتها.</p>'+
  '<h3>التحكم والحذف</h3>'+
  '<p>احذف ملاحظاتك من السلة نهائيًا، أو امسح بيانات التطبيق من إعدادات الجهاز بعد التصدير. لازم تحذف النسخ السحابية من Drive أو OneDrive بنفسك؛ فصل الحساب مش بيحذف الملفات. لإزالة مفتاح API المحفوظ، استخدم إعدادات المساعد. قفل الخزنة والمساعد قبل مشاركة جهازك.</p>'+
  row(button(()=>{notaAssistant.lock();toast('اتقفلت جلسة مفتاح AI')},'قفل مفتاح AI الآن','lock'))+
  '<p class="d-muted">الربط الرسمي مش ضمان لاعتماد التطبيق: كل مزوّد له تسجيل ومراجعة وصلاحيات مستقلة.</p>'+
  (android?'':'<p><a class="a-link" href="./privacy.html" target="_blank" rel="noopener noreferrer">سياسة الخصوصية الكاملة</a></p>')+
  '<p class="d-muted">'+external('https://policies.google.com/privacy','خصوصية Google')+' · '+external('https://privacy.microsoft.com/privacystatement','خصوصية Microsoft')+' · '+external('https://telegram.org/privacy','خصوصية Telegram')+'</p>',
  'links','الخصوصية والصلاحيات')
});
