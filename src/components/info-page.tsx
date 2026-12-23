import { PageBreadcrumb } from "@/components/page-breadcrumb";
import { t } from "@/i18n/ka";

// shortcut: placeholder until the owner supplies real legal/contact text; replace before launch.
export function InfoPage({ title }: { title: string }) {
  return (
    <div className="container-page py-10 sm:py-14">
      <PageBreadcrumb label={title} />
      <div className="mt-4 max-w-prose">
        <h1 className="type-title break-words">
          {title}
        </h1>
        <p className="mt-4 text-foreground">{t.info.preparing}</p>
      </div>
    </div>
  );
}
