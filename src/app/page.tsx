import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import {
  AmphoraIcon,
  ArrowRightIcon,
  BadgeCheckIcon,
  CreditCardIcon,
  FeatherIcon,
  GemIcon,
  HandbagIcon,
  LampIcon,
  PaletteIcon,
  ShapesIcon,
  SpoolIcon,
  TreePineIcon,
  TruckIcon,
  type LucideIcon,
} from "lucide-react";
import { t } from "@/i18n/ka";
import { HeroActions, HeroTitle } from "@/components/hero/hero-copy";
import { HeroDots } from "@/components/hero/hero-dots";
import { GridSkeleton } from "@/components/catalog/grid-skeleton";
import { ProductGrid } from "@/components/catalog/product-grid";
import { getHomeData, type HomeData, type HomeMaker } from "@/lib/queries/home";
import { ScrollRow } from "@/components/catalog/scroll-row";
import { imageUrl } from "@/lib/image-url";
import { formatPrice } from "@/lib/money";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

const TRUST_ICONS = [BadgeCheckIcon, CreditCardIcon, TruckIcon];
const GIFT_BUDGETS = [50, 100, 200];
/** By category slug (scripts/seed.ts); categories added later fall back to ShapesIcon. */
const CATEGORY_ICONS: Record<string, LucideIcon> = {
  jewelry: GemIcon,
  ceramics: AmphoraIcon,
  felt: FeatherIcon,
  textiles: SpoolIcon,
  wood: TreePineIcon,
  leather: HandbagIcon,
  art: PaletteIcon,
  "home-decor": LampIcon,
};

export default function HomePage() {
  return (
    <>
      {/* Hero: calm headline beside a dot field that reassembles into craft forms. */}
      <section className="container-page grid items-center gap-10 pt-10 pb-8 sm:pt-14 lg:grid-cols-[1fr_minmax(0,26rem)] lg:gap-10 xl:grid-cols-[1fr_minmax(0,34rem)] xl:gap-16">
        <div>
          <HeroTitle />
          <p className="mt-6 type-lead text-muted-foreground">{t.home.heroSubtitle}</p>
          <HeroActions className="mt-10" />
        </div>
        <HeroDots />
      </section>

      {/* Why buy here: true statements from the product spec. */}
      <section className="container-page mt-8">
        <ul className="grid gap-4 md:grid-cols-3 lg:gap-6">
          {t.home.trust.map((item, i) => {
            const Icon = TRUST_ICONS[i];
            return (
              <li key={item.title} className="grid">
                <Card>
                  <CardHeader className="max-md:grid-cols-[auto_1fr] max-md:gap-x-5">
                    <span className="flex size-14 items-center justify-center rounded-full bg-olive-soft/60 text-olive-deep max-md:row-span-2 md:mb-3 md:size-16">
                      <Icon className="size-7" aria-hidden />
                    </span>
                    <CardTitle className="text-pretty max-md:text-lg">{item.title}</CardTitle>
                    <CardDescription className="text-pretty md:text-base">{item.text}</CardDescription>
                  </CardHeader>
                </Card>
              </li>
            );
          })}
        </ul>
      </section>

      <Suspense fallback={<CatalogSkeleton />}>
        <HomeCatalog />
      </Suspense>

      {/* Gifts by budget */}
      <section className="container-page mt-24 lg:mt-32">
        <SectionTitle>{t.home.giftsTitle}</SectionTitle>
        <ul className="mt-7 grid gap-4 sm:grid-cols-3 lg:gap-6">
          {GIFT_BUDGETS.map((gel) => (
            <li key={gel}>
              <Link
                href={`/search?max=${gel}`}
                className={buttonVariants({
                  variant: "outline",
                  className: "h-24 w-full rounded-3xl text-2xl font-semibold tabular-nums hover:border-olive hover:bg-olive hover:text-sand-light sm:h-40 lg:text-3xl",
                })}
              >
                {t.home.giftsUnder(gel)}
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {/* For makers: the single seller pitch on the buyer page. */}
      <section className="container-page mt-24 lg:mt-32">
        <Card className="bg-olive-soft/60 ring-0 sm:[--card-spacing:--spacing(14)]">
          <CardContent className="flex flex-col items-start gap-8 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <h2 className="type-section text-olive-deep">
                {t.home.makerTitle}
              </h2>
              <p className="mt-3 type-lead text-olive-deep/85">
                {t.home.makerText}
              </p>
            </div>
            <Link
              href="/sell"
              className={buttonVariants({ size: "lg" })}
            >
              {t.home.makerCta}
            </Link>
          </CardContent>
        </Card>
      </section>
    </>
  );
}

function SectionTitle({ children }: { children: string }) {
  return <h2 className="type-section">{children}</h2>;
}

async function HomeCatalog() {
  // Mongoose isn't a fetch(), so tell Next this reads request-time data.
  await connection();
  const data = await getHomeData();

  return (
    <>
      {data.mode === "error" && process.env.NODE_ENV !== "production" && (
        <div className="container-page mt-6">
          <Alert variant="destructive">
            <AlertDescription>
              Database not reachable. Check <code>MONGODB_URI</code> in <code>.env.local</code> and{" "}
              <code>/api/health</code>.
            </AlertDescription>
          </Alert>
        </div>
      )}
      <CategoryTiles categories={data.categories} />

      <section className="container-page mt-24 lg:mt-32">
        <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-1">
          <SectionTitle>{t.home.newArrivals}</SectionTitle>
          <Link
            href="/search"
            className={buttonVariants({ variant: "link", className: "px-0 text-base" })}
          >
            {t.common.seeAll}
            <ArrowRightIcon aria-hidden />
          </Link>
        </div>
        {data.products.length > 0 ? (
          <div className="mt-7">
            <ProductGrid products={data.products} />
          </div>
        ) : (
          <p className="mt-5 text-lg text-muted-foreground">{t.home.emptyProducts}</p>
        )}
      </section>

      {data.makers.length > 0 && (
        <div id="makers" className="container-page mt-24 lg:mt-32 scroll-mt-32">
          <ScrollRow title={t.home.makersTitle}>
            {data.makers.map((m) => (
              <li
                key={m.shopName}
                className="grid w-[88%] shrink-0 snap-start sm:w-[34rem]"
              >
                <MakerCard maker={m} />
              </li>
            ))}
          </ScrollRow>
        </div>
      )}
    </>
  );
}

function MakerCard({ maker }: { maker: HomeMaker }) {
  return (
    <Card>
      <CardContent>
        <div className="flex items-center gap-4">
          <Avatar size="lg" aria-hidden>
            <AvatarFallback>{maker.shopName.charAt(0)}</AvatarFallback>
          </Avatar>
          <div className="min-w-0">
            <h3 className="truncate text-xl leading-snug font-semibold">{maker.shopName}</h3>
            <p className="text-muted-foreground">
              {t.home.makerPieces(maker.count)}
            </p>
          </div>
        </div>
        <ul className="mt-6 grid grid-cols-3 gap-3 sm:gap-4">
          {maker.items.map((p) => (
            <li key={p.id} className="min-w-0">
              <Link href={`/p/${p.slug}`} className="group block">
                <div className="aspect-[4/5] overflow-hidden rounded-2xl bg-sand-deep">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={imageUrl(p.image!, 400)}
                    alt={p.title}
                    loading="lazy"
                    className="size-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                </div>
                <p className="mt-3 truncate text-sm group-hover:underline group-hover:underline-offset-4">
                  {p.title}
                </p>
                <p className="text-sm font-semibold tabular-nums sm:text-base">
                  {formatPrice(p.price)}
                </p>
              </Link>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}

function CategoryTiles({ categories }: { categories: HomeData["categories"] }) {
  if (categories.length === 0) return null;
  return (
    <section id="categories" className="container-page mt-24 scroll-mt-32">
      <SectionTitle>{t.home.categoriesTitle}</SectionTitle>
      <ul className="mt-7 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4 lg:gap-6">
        {categories.map((c) => {
          const Icon = CATEGORY_ICONS[c.slug] ?? ShapesIcon;
          return (
            <li key={c.id} className="grid">
              <Link href={`/c/${c.slug}`} className="group grid rounded-3xl outline-none focus-visible:ring-3 focus-visible:ring-ring">
                <Card size="sm" className="transition-colors group-hover:bg-olive group-hover:text-sand-light sm:[--card-spacing:--spacing(7)]">
                  <CardContent className="flex h-full flex-col justify-between gap-8 sm:gap-12">
                    {c.image ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={imageUrl(c.image, 600)} alt="" loading="lazy" className="aspect-[4/3] w-full rounded-2xl object-cover" />
                    ) : (
                      <Icon className="size-10 text-olive transition-colors group-hover:text-sand-light sm:size-14" strokeWidth={1.4} aria-hidden />
                    )}
                    <span className="text-base font-semibold break-words sm:text-xl">{c.name}</span>
                  </CardContent>
                </Card>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function CatalogSkeleton() {
  return (
    <div className="container-page mt-24">
      <Skeleton className="h-10 w-72" />
      <div className="mt-7 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4 lg:gap-6">
        {Array.from({ length: 8 }).map((_, i) => (
          <Skeleton key={i} className="h-40 rounded-3xl sm:h-48" />
        ))}
      </div>
      <Skeleton className="mt-24 h-10 w-72 lg:mt-32" />
      <div className="mt-7">
        <GridSkeleton />
      </div>
    </div>
  );
}
