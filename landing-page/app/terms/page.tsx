import type { Metadata } from "next";
import { LegalPage } from "../../components/legal-page";
import { LEGAL_UPDATED_AR, legalEnglish, legalSections } from "../../lib/legal-sections";

export const metadata: Metadata = {
  title: "الشروط والأحكام | SnapMath Academy",
  description:
    "شروط استخدام تطبيق SnapMath Academy واشتراك Premium والمساعدة بالذكاء الاصطناعي. Terms & Conditions in Arabic and English.",
};

export default function TermsPage() {
  return (
    <LegalPage
      eyebrow="Terms & Conditions"
      title="الشروط والأحكام"
      subtitle="شروط استخدام تطبيق SnapMath Academy وموقعه، بما في ذلك الحساب واشتراك Premium والمساعدة بالذكاء الاصطناعي."
      lastUpdated={LEGAL_UPDATED_AR}
      sections={legalSections("terms", "ar")}
      english={legalEnglish("terms")}
    />
  );
}
