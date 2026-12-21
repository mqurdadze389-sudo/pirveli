import type { Metadata } from "next";
import { InfoPage } from "@/components/info-page";
import { t } from "@/i18n/ka";

export const metadata: Metadata = { title: t.info.terms };

export default function TermsPage() {
  return <InfoPage title={t.info.terms} />;
}
