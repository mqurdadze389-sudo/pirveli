import type { Metadata } from "next";
import { InfoPage } from "@/components/info-page";
import { t } from "@/i18n/ka";

export const metadata: Metadata = { title: t.info.privacy };

export default function PrivacyPage() {
  // Browsers cannot hyphenate Georgian: a soft hyphen lets the 18-letter word break cleanly on phones.
  return <InfoPage title={t.info.privacy.replace("ციალურობის", "ცია\u00ADლურობის")} />;
}
