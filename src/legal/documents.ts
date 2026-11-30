// Existing March 2026 website policies, with English translations for the app.
// Source: landing-page/app/{terms,privacy}/page.tsx. No new policy commitments.
type Section = { ar: string; en: string; paragraphs: { ar: string; en: string }[] };
export const legalDocuments: Record<'terms' | 'privacy', { ar: string; en: string; sections: Section[] }> = {
  terms: {
    ar: 'الشروط والأحكام', en: 'Terms & Conditions',
    sections: [
      { ar: 'استخدام المنصة', en: 'Using the platform', paragraphs: [
        { ar: 'يهدف SnapMath Academy إلى تقديم تجربة تعليمية موجهة لطلاب التوجيهي من خلال محتوى بصري، أدوات تشخيص، وميزات دعم ذكي.', en: 'SnapMath Academy provides a learning experience for Tawjihi students through visual content, diagnostic tools and intelligent support.' },
        { ar: 'باستخدامك للموقع أو التطبيق، فإنك توافق على استخدام الخدمة بصورة مشروعة ومسؤولة ووفق الغرض التعليمي المقصود.', en: 'By using the website or app, you agree to use the service lawfully, responsibly and for its intended educational purpose.' },
      ] },
      { ar: 'الحسابات والاشتراكات', en: 'Accounts and subscriptions', paragraphs: [
        { ar: 'بعض الميزات قد تتطلب حساباً أو اشتراكاً مدفوعاً. عند تفعيل هذه الميزات، يجب تقديم معلومات صحيحة وحديثة لإدارة الوصول والدعم.', en: 'Some features may require an account or paid subscription. When using these features, provide accurate, current information to manage access and support.' },
        { ar: 'قد تكون الاشتراكات مخصصة لجهاز واحد أو حساب واحد وفق الخطة المعروضة، وأي شروط إضافية سيتم توضيحها داخل صفحة الاشتراك أو التطبيق.', en: 'Subscriptions may be limited to one device or one account, according to the displayed plan. Additional terms will be explained on the subscription page or in the app.' },
      ] },
      { ar: 'الملكية الفكرية', en: 'Intellectual property', paragraphs: [
        { ar: 'جميع المواد التعليمية، التصاميم، النصوص، الفيديوهات، الرسوم، والعناصر البصرية المعروضة ضمن SnapMath Academy مملوكة للمنصة أو مرخصة لها.', en: 'Educational materials, designs, text, videos, illustrations and visual elements in SnapMath Academy are owned by or licensed to the platform.' },
        { ar: 'لا يجوز نسخ المحتوى أو إعادة توزيعه أو إعادة بيعه أو نشره خارج حدود الاستخدام الشخصي والتعليمي المسموح به دون إذن خطي مسبق.', en: 'Content may not be copied, redistributed, resold or published beyond permitted personal and educational use without prior written permission.' },
      ] },
      { ar: 'حدود الخدمة', en: 'Service limitations', paragraphs: [
        { ar: 'نسعى لتقديم موقع وخدمة مستقرة وموثوقة، لكن قد تحدث تحديثات، تغييرات، أو فترات صيانة تؤثر مؤقتاً على بعض الصفحات أو الميزات.', en: 'We aim to provide a stable, reliable service. Updates, changes or maintenance may temporarily affect some pages or features.' },
        { ar: 'قد يتم تعديل المحتوى أو الأسعار أو خصائص الاشتراك أو تجربة الاستخدام مع تطور المنتج وتحسينه.', en: 'Content, prices, subscription features or the user experience may change as the product develops and improves.' },
      ] },
      { ar: 'التواصل والاستفسارات', en: 'Contact and questions', paragraphs: [
        { ar: 'إذا كنت تحتاج استفساراً بخصوص الاستخدام أو الاشتراك أو حقوق المحتوى، يمكنك التواصل عبر: hello@snapmathacademy.com', en: 'For questions about use, subscriptions, partnerships or content rights, contact hello@snapmathacademy.com and include enough detail for us to help.' },
      ] },
    ],
  },
  privacy: {
    ar: 'سياسة الخصوصية', en: 'Privacy Policy',
    sections: [
      { ar: 'المعلومات التي نجمعها', en: 'Information we collect', paragraphs: [
        { ar: 'قد نجمع بيانات أساسية مثل الاسم، البريد الإلكتروني، اللغة المفضلة، ومعلومات الاستخدام داخل الموقع أو التطبيق عندما تتوفر هذه الخدمات.', en: 'We may collect basic information such as your name, email, preferred language and use of the website or app when these services are available.' },
        { ar: 'إذا قمت بإرسال نموذج الوصول المبكر أو قائمة الانتظار، فقد نستقبل أيضاً رقم الهاتف، صفة المستخدم (طالب، ولي أمر، أو معلم)، وأي ملاحظات تشاركها معنا طوعاً.', en: 'If you submit an early-access or waiting-list form, we may also receive your phone number, role (student, parent or teacher) and notes you voluntarily share.' },
        { ar: 'إذا تم ربط الموقع لاحقاً بعمليات تسجيل أو اشتراك، فقد تتم معالجة بيانات إضافية لازمة لإدارة الحسابات والاشتراكات والدعم الفني.', en: 'If sign-up or subscriptions are later connected to the website, additional information needed for account, subscription and support management may be processed.' },
      ] },
      { ar: 'كيف نستخدم هذه المعلومات', en: 'How we use information', paragraphs: [
        { ar: 'نستخدم البيانات لتحسين تجربة الطالب، قياس جودة المحتوى، تطوير المنصة، والرد على طلبات الوصول أو الاشتراك أو الدعم.', en: 'We use information to improve the student experience, measure content quality, develop the platform and respond to access, subscription or support requests.' },
        { ar: 'قد نستخدم تحليلات أساسية لفهم الصفحات الأكثر زيارة، والأقسام التي تحتاج تحسيناً، وسلوك التفاعل العام مع الموقع.', en: 'We may use basic analytics to understand the most visited pages, areas needing improvement and general interaction with the website.' },
      ] },
      { ar: 'مشاركة البيانات', en: 'Sharing information', paragraphs: [
        { ar: 'لا نبيع بيانات المستخدمين. قد تتم مشاركة معلومات محدودة مع مزودي خدمات موثوقين فقط عند الحاجة التقنية، مثل الاستضافة، التحليلات، أو خدمات البريد والتواصل.', en: 'We do not sell user data. Limited information may be shared with trusted service providers when technically necessary, such as hosting, analytics, email or communication services.' },
        { ar: 'قد يتم تمرير بيانات نماذج التواصل أو الانتظار عبر مزود تقني مختص بإرسال النماذج إلى بريد SnapMath Academy حتى نتمكن من متابعة الطلبات بسرعة.', en: 'Contact or waiting-list form information may pass through a specialist provider that sends forms to SnapMath Academy email so we can follow up promptly.' },
        { ar: 'أي مشاركة تتم فقط بما يخدم تشغيل SnapMath Academy وتحسينه، وبالحد الأدنى اللازم لتنفيذ الخدمة.', en: 'Sharing is limited to what is necessary to operate and improve SnapMath Academy.' },
      ] },
      { ar: 'ملفات الارتباط والتحليلات', en: 'Cookies and analytics', paragraphs: [
        { ar: 'قد يستخدم الموقع ملفات تعريف ارتباط أو أدوات مشابهة لقياس الأداء، حفظ التفضيلات، وتحسين سرعة التصفح وتجربة الاستخدام.', en: 'The website may use cookies or similar tools to measure performance, save preferences and improve browsing speed and experience.' },
        { ar: 'إذا تم تفعيل أدوات تحليل أو تتبع لاحقاً، فسيكون استخدامها بهدف تطوير المنصة ورفع جودة تجربة الطالب فقط.', en: 'If analytics or tracking tools are enabled later, their use will be to develop the platform and improve the student experience.' },
      ] },
      { ar: 'التواصل معنا', en: 'Contact us', paragraphs: [
        { ar: 'إذا كان لديك أي سؤال بخصوص الخصوصية أو طلب متعلق ببياناتك، يمكنك التواصل عبر البريد الإلكتروني: hello@snapmathacademy.com', en: 'For privacy questions or requests about your data, contact hello@snapmathacademy.com.' },
      ] },
    ],
  },
};
