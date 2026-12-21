import type { Metadata } from "next";
import { InfoPage } from "@/components/info-page";
import { t } from "@/i18n/ka";

export const metadata: Metadata = { title: t.info.contact };

export default function ContactPage() {
  return <InfoPage title={t.info.contact} />;
}
