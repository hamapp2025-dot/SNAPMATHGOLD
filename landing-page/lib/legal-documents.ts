// GENERATED from src/legal/documents.ts by scripts/sync-legal-website.cjs. Do not edit.
// SnapMath Academy Terms and Privacy Policy (Arabic + English), written from the
// app's actual data flows. The website pages in landing-page/app/{terms,privacy}
// mirror this file. `{email}` is replaced with SUPPORT_EMAIL at render time.
// Items that still need owner/legal sign-off are listed in docs/LEGAL_REVIEW.md.
type Paragraph = { ar: string; en: string };
type Section = { ar: string; en: string; paragraphs: Paragraph[] };
type LegalDocument = { ar: string; en: string; sections: Section[] };

export const LEGAL_LAST_UPDATED = { ar: 'آخر تحديث: ديسمبر 2026', en: 'Last updated: December 2026' };

export const legalDocuments: Record<'terms' | 'privacy', LegalDocument> = {
  terms: {
    ar: 'الشروط والأحكام', en: 'Terms & Conditions',
    sections: [
      { ar: 'عن الخدمة', en: 'About the service', paragraphs: [
        { ar: 'SnapMath Academy تطبيق تعليمي لمساعدة طلاب الصف الثاني عشر (التوجيهي) في الرياضيات من خلال دروس قصيرة وتمارين موجهة وأدوات مساعدة بالذكاء الاصطناعي.', en: 'SnapMath Academy is a learning app that helps Grade 12 (Tawjihi) students with mathematics through short lessons, guided practice and AI-assisted tools.' },
        { ar: 'باستخدامك للتطبيق فإنك توافق على هذه الشروط وعلى سياسة الخصوصية. إذا كنت دون السن القانونية في بلدك فاستخدم التطبيق بموافقة ولي أمرك.', en: 'By using the app you agree to these terms and to the Privacy Policy. If you are under the legal age in your country, use the app with a parent or guardian’s permission.' },
      ] },
      { ar: 'الحساب', en: 'Your account', paragraphs: [
        { ar: 'يمكنك إنشاء حساب بالبريد الإلكتروني أو تسجيل الدخول عبر Apple أو Google حيث يتوفر ذلك. أنت مسؤول عن الحفاظ على سرية بيانات الدخول وعن دقة المعلومات التي تقدمها.', en: 'You can create an account with email or sign in with Apple or Google where available. You are responsible for keeping your sign-in details secure and for the accuracy of the information you provide.' },
        { ar: 'يمكنك حذف حسابك في أي وقت من الإعدادات، أو بمراسلتنا على {email}. حذف الحساب لا يلغي اشتراك Apple، فألغِه من إعدادات حساب Apple.', en: 'You can delete your account at any time in Settings, or by emailing {email}. Deleting your account does not cancel an Apple subscription; cancel it in your Apple account settings.' },
      ] },
      { ar: 'اشتراك Premium', en: 'Premium subscription', paragraphs: [
        { ar: 'بعض الميزات تتطلب اشتراك Premium. الخطط المتاحة هي الشهرية ونصف السنوية والسنوية، وتظهر الأسعار الفعلية بعملتك داخل التطبيق قبل الشراء.', en: 'Some features require a Premium subscription. The available plans are monthly, six-month and annual; the actual price in your currency is shown in the app before you buy.' },
        { ar: 'تتم عملية الدفع عبر حساب Apple ID الخاص بك. يتجدد الاشتراك تلقائياً ما لم يتم إلغاؤه قبل 24 ساعة على الأقل من نهاية الفترة الحالية، ويمكنك إدارة الاشتراك أو إلغاؤه من إعدادات حساب Apple.', en: 'Payment is charged to your Apple ID account. The subscription renews automatically unless cancelled at least 24 hours before the end of the current period. You can manage or cancel it in your Apple account settings.' },
        { ar: 'إذا تضمّن العرض فترة تجريبية مجانية فسيبدأ الاشتراك المدفوع تلقائياً عند انتهائها ما لم تُلغِه قبل ذلك. تخضع طلبات استرداد المبالغ لسياسات Apple.', en: 'If an offer includes a free trial, the paid subscription starts automatically when the trial ends unless you cancel before then. Refund requests are handled under Apple’s policies.' },
        { ar: 'تنطبق كذلك اتفاقية ترخيص المستخدم النهائي القياسية من Apple على استخدام التطبيق.', en: 'Apple’s standard End User License Agreement also applies to your use of the app.' },
      ] },
      { ar: 'المساعدة بالذكاء الاصطناعي', en: 'AI assistance', paragraphs: [
        { ar: 'يستخدم المدرّب الذكي و حلّ بالصورة نماذج ذكاء اصطناعي لشرح الحلول. قد تحتوي الإجابات أحياناً على أخطاء، لذا راجع الخطوات وتأكد منها مع معلمك أو كتابك المدرسي.', en: 'The AI tutor and MathScan use AI models to explain solutions. Answers can sometimes contain mistakes, so check the steps and confirm them with your teacher or textbook.' },
        { ar: 'التطبيق أداة مساعدة للتعلّم ولا يضمن نتيجة معينة في الامتحانات. لا تستخدم التطبيق للغش في الامتحانات أو لمخالفة تعليمات مدرستك.', en: 'The app is a learning aid and does not guarantee any exam result. Do not use it to cheat in exams or to break your school’s rules.' },
      ] },
      { ar: 'الاستخدام المقبول والملكية الفكرية', en: 'Acceptable use and intellectual property', paragraphs: [
        { ar: 'الدروس والفيديوهات والتمارين والتصاميم في التطبيق مملوكة لـ SnapMath Academy أو مرخصة لها، ومسموح باستخدامها للتعلّم الشخصي فقط. لا يجوز نسخها أو إعادة نشرها أو بيعها دون إذن خطي.', en: 'Lessons, videos, exercises and designs in the app are owned by or licensed to SnapMath Academy and may be used for personal learning only. They may not be copied, republished or sold without written permission.' },
        { ar: 'لا يجوز إساءة استخدام الخدمة، مثل محاولة تجاوز حدود الاستخدام أو الوصول غير المصرح به أو إرسال محتوى مسيء.', en: 'You may not misuse the service, for example by trying to bypass usage limits, gaining unauthorised access or sending abusive content.' },
      ] },
      { ar: 'التغييرات وحدود الخدمة', en: 'Changes and service limits', paragraphs: [
        { ar: 'قد نحدّث المحتوى والميزات والأسعار مع تطوير التطبيق، وقد تتوقف بعض الميزات مؤقتاً أثناء الصيانة. سنعرض أي تغيير جوهري على هذه الشروط داخل التطبيق.', en: 'We may update content, features and prices as the app develops, and some features may be temporarily unavailable during maintenance. Material changes to these terms will be shown in the app.' },
      ] },
      { ar: 'التواصل', en: 'Contact', paragraphs: [
        { ar: 'لأي سؤال حول هذه الشروط أو اشتراكك راسلنا على {email}.', en: 'For questions about these terms or your subscription, email {email}.' },
      ] },
    ],
  },
  privacy: {
    ar: 'سياسة الخصوصية', en: 'Privacy Policy',
    sections: [
      { ar: 'المعلومات التي نجمعها', en: 'Information we collect', paragraphs: [
        { ar: 'بيانات الحساب: البريد الإلكتروني والاسم ومعرّف الحساب عند التسجيل بالبريد أو عبر Apple أو Google. عند استخدام Apple يمكنك اختيار إخفاء بريدك.', en: 'Account data: your email, name and account ID when you sign up with email, Apple or Google. With Apple you can choose to hide your email.' },
        { ar: 'بيانات التعلّم: الصف ونقاط الخبرة وسلسلة الأيام وسجل الدروس والإشارات المرجعية، وتتم مزامنتها مع حسابك لتستعيدها على أجهزتك. نتائج اختبار تحديد المستوى وتفضيلاتك تبقى محفوظة على جهازك.', en: 'Learning data: your grade, XP, streak, lesson history and bookmarks, synced to your account so you can restore them on your devices. Placement results and preferences stay stored on your device.' },
        { ar: 'تقييمات الدروس: عند تقييم درس نرسل التقييم والتعليق واسم الدرس ولغة التطبيق ونوع الجهاز وإصدار التطبيق إلى فريقنا لتحسين الدروس، دون ربطها باسمك أو بريدك أو حسابك. لا تكتب معلومات شخصية في التعليق.', en: 'Lesson ratings: when you rate a lesson, we send the rating, your comment, the lesson name, app language, device type and app version to our team to improve lessons, without linking them to your name, email or account. Please do not write personal details in the comment.' },
        { ar: 'محتوى الذكاء الاصطناعي: الرسائل التي تكتبها للمدرّب الذكي والصور أو الحلول التي ترسلها عبر حلّ بالصورة أو ميزة تصحيح الحل.', en: 'AI content: messages you write to the AI tutor and photos or working you send through MathScan or the check-my-work feature.' },
        { ar: 'بيانات الاشتراك: حالة الاشتراك وسجل المشتريات المرتبط بمعرّف التطبيق. لا نستلم بيانات بطاقتك البنكية أبداً.', en: 'Subscription data: your subscription status and purchase records linked to an app user ID. We never receive your card details.' },
      ] },
      { ar: 'الكاميرا والصور والإشعارات', en: 'Camera, photos and notifications', paragraphs: [
        { ar: 'نستخدم الكاميرا فقط عندما تختار تصوير مسألة، ونستخدم مكتبة الصور فقط عندما تختار صورة. الإشعارات تذكيرات يومية بالتدريب تُفعَّل بموافقتك ويمكن إيقافها من إعدادات الجهاز.', en: 'We use the camera only when you choose to photograph a problem, and the photo library only when you choose a picture. Notifications are daily practice reminders that you opt into and can turn off in device settings.' },
      ] },
      { ar: 'كيف نستخدم المعلومات', en: 'How we use information', paragraphs: [
        { ar: 'نستخدم المعلومات لتشغيل حسابك ومزامنة تقدّمك، وتقديم الشروحات والتمارين، وتفعيل اشتراك Premium، ومنع إساءة الاستخدام، وتحسين الدروس، والرد على طلبات الدعم.', en: 'We use information to run your account and sync your progress, provide explanations and practice, activate Premium, prevent misuse, improve lessons and answer support requests.' },
        { ar: 'لا نبيع بياناتك، ولا نعرض إعلانات، ولا نستخدم بياناتك لتتبعك عبر تطبيقات أو مواقع أخرى.', en: 'We do not sell your data, show ads or use your data to track you across other apps or websites.' },
      ] },
      { ar: 'مزودو الخدمة', en: 'Service providers', paragraphs: [
        { ar: 'Google Firebase: تسجيل الدخول وحفظ بيانات التعلّم المتزامنة وتقييمات الدروس.', en: 'Google Firebase: sign-in and storage of synced learning data and lesson ratings.' },
        { ar: 'OpenAI: معالجة رسائل المدرّب الذكي وصور حلّ بالصورة لإنتاج الشرح. تمر الطلبات عبر خادمنا الذي يتحقق من حسابك ولا يحتفظ بنص الرسائل أو الصور.', en: 'OpenAI: processing AI tutor messages and MathScan photos to produce explanations. Requests pass through our server, which verifies your account and does not keep the message text or photos.' },
        { ar: 'Apple و RevenueCat: معالجة المشتريات والتحقق من حالة الاشتراك، بما في ذلك تحقق خادمنا من اشتراكك قبل طلبات الذكاء الاصطناعي.', en: 'Apple and RevenueCat: processing purchases and checking subscription status, including our server checking your subscription before AI requests.' },
        { ar: 'نتجنّب إرسال معلومات شخصية لا حاجة لها. لا تضمّن في الصور أو الرسائل اسمك الكامل أو رقم هاتفك أو أي معلومات شخصية أخرى.', en: 'We avoid sending personal information that is not needed. Please do not include your full name, phone number or other personal details in photos or messages.' },
      ] },
      { ar: 'الاحتفاظ بالبيانات وحذفها', en: 'Keeping and deleting data', paragraphs: [
        { ar: 'نحتفظ ببيانات حسابك وتقدّمك المتزامن طالما كان حسابك فعّالاً. يمكنك حذف حسابك من الإعدادات فيُحذف الحساب وبيانات التعلّم المتزامنة فوراً، أو طلب الحذف عبر {email} فنحذفها ونؤكد لك بالبريد.', en: 'We keep your account and synced progress while your account is active. You can delete your account in Settings, which removes the account and synced learning data immediately, or ask at {email} and we will delete them and confirm by email.' },
        { ar: 'البيانات المحفوظة على جهازك فقط تبقى على ذلك الجهاز، وتُحذف عند حذف التطبيق. سجلات الشراء تحتفظ بها Apple وفق سياساتها. تقييمات الدروس غير مرتبطة بحسابك، لذا لا تُحذف مع الحساب.', en: 'Data stored only on your device stays on that device and is removed when you delete the app. Purchase records are kept by Apple under its own policies. Lesson ratings are not linked to your account, so they are not removed with it.' },
      ] },
      { ar: 'الطلاب القاصرون', en: 'Students under 18', paragraphs: [
        { ar: 'التطبيق مخصص لطلاب المرحلة الثانوية. إذا كان عمرك دون السن المطلوبة للموافقة على معالجة البيانات في بلدك فيجب أن يوافق ولي أمرك على استخدامك للتطبيق. يمكن لولي الأمر مراسلتنا لمراجعة بيانات الطالب أو حذفها.', en: 'The app is intended for secondary-school students. If you are below the age of digital consent in your country, a parent or guardian must agree to your use of the app. Parents or guardians can contact us to review or delete a student’s data.' },
      ] },
      { ar: 'حقوقك والتواصل', en: 'Your rights and contact', paragraphs: [
        { ar: 'يمكنك طلب نسخة من بياناتك أو تصحيحها أو حذفها. لأي سؤال أو طلب يتعلق بالخصوصية راسلنا على {email}.', en: 'You can ask for a copy of your data, or for it to be corrected or deleted. For privacy questions or requests, email {email}.' },
        { ar: 'سنعرض أي تغيير جوهري على هذه السياسة داخل التطبيق.', en: 'Material changes to this policy will be shown in the app.' },
      ] },
    ],
  },
};

export function fillLegalText(text: string, email: string): string {
  return text.split('{email}').join(email);
}
