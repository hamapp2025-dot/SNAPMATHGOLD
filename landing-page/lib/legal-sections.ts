import { SUPPORT_EMAIL } from "./contact";
import { LEGAL_LAST_UPDATED, fillLegalText, legalDocuments } from "./legal-documents";

type Lang = "ar" | "en";
type Doc = "terms" | "privacy";

// The website's early-access form is the only data flow the app doesn't have.
const WEBSITE_ONLY: Record<Doc, { ar: string; en: string; paragraphs: { ar: string; en: string }[] }[]> = {
  terms: [],
  privacy: [
    {
      ar: "نموذج الوصول المبكر على الموقع",
      en: "Website early-access form",
      paragraphs: [
        {
          ar: "إذا أرسلت نموذج الوصول المبكر على هذا الموقع فإننا نستلم الاسم والبريد ورقم الهاتف وصفتك (طالب أو ولي أمر أو معلم) وأي ملاحظات تكتبها، عبر مزود إرسال نماذج يوصلها إلى بريدنا. نستخدمها فقط للتواصل معك بخصوص التطبيق.",
          en: "If you submit the early-access form on this website, we receive your name, email, phone number, role (student, parent or teacher) and any notes you write, through a form-delivery provider that forwards them to our email. We use them only to contact you about the app.",
        },
      ],
    },
  ],
};

export function legalSections(doc: Doc, lang: Lang) {
  const all = [...legalDocuments[doc].sections];
  const extra = WEBSITE_ONLY[doc];
  // Keep contact as the final section.
  all.splice(all.length - 1, 0, ...extra);
  return all.map((section, index) => ({
    title: `${index + 1}. ${section[lang]}`,
    paragraphs: section.paragraphs.map((p) => fillLegalText(p[lang], SUPPORT_EMAIL)),
  }));
}

export function legalEnglish(doc: Doc) {
  return {
    title: legalDocuments[doc].en,
    lastUpdated: LEGAL_LAST_UPDATED.en,
    sections: legalSections(doc, "en"),
  };
}

export const LEGAL_UPDATED_AR = LEGAL_LAST_UPDATED.ar;
