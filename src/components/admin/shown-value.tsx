import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { t } from "@/i18n/ka";
import type { Shown } from "@/lib/admin/types";
import { imageUrl } from "@/lib/image-url";

export function ShownValue({ value }: { value: Shown }) {
  const { text, href, badge, pre, images } = value;
  if (images?.length) {
    return (
      <ul className="flex flex-wrap gap-2">
        {images.map((url, i) => (
          <li key={url}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={imageUrl(url, 200)} alt={t.seller.photoAlt(value.label, i + 1)} loading="lazy" className="size-20 rounded-xl bg-sand-deep object-cover" />
          </li>
        ))}
      </ul>
    );
  }
  if (!text) return <span className="text-muted-foreground">{t.admin.none}</span>;
  if (href) {
    return (
      <Link href={href} className="text-primary underline underline-offset-4 hover:text-olive-deep">
        {text}
      </Link>
    );
  }
  if (badge) return <Badge variant="secondary">{text}</Badge>;
  if (pre) return <pre className="max-h-96 overflow-auto rounded-xl bg-muted p-4 font-mono text-xs">{text}</pre>;
  return <>{text}</>;
}
