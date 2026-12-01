import type { Metadata } from "next";
import { LegalPage } from "../../components/legal-page";
import { LEGAL_UPDATED_AR, legalEnglish, legalSections } from "../../lib/legal-sections";

export const metadata: Metadata = {
  title: "سياسة الخصوصية | SnapMath Academy",
  description:
    "كيف يتعامل تطبيق SnapMath Academy مع بيانات الحساب والتعلّم والذكاء الاصطناعي والاشتراكات. Privacy Policy in Arabic and English.",
};

export default function PrivacyPage() {
  return (
    <LegalPage
      eyebrow="Privacy Policy"
      title="سياسة الخصوصية"
      subtitle="توضح هذه السياسة ما يجمعه تطبيق SnapMath Academy وموقعه من بيانات، وكيف نستخدمها، ومع من نشاركها، وكيف تطلب حذفها."
      lastUpdated={LEGAL_UPDATED_AR}
      sections={legalSections("privacy", "ar")}
      english={legalEnglish("privacy")}
    />
  );
}
