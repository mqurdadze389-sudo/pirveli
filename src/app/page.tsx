import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import {
  ArrowRightIcon,
  BadgeCheckIcon,
  CreditCardIcon,
  TruckIcon,
} from "lucide-react";
import { t } from "@/i18n/ka";
import { HeroActions, HeroTitle } from "@/components/hero/hero-copy";
import { HeroDots } from "@/components/hero/hero-dots";
import { GridSkeleton } from "@/components/catalog/grid-skeleton";
import { ProductGrid } from "@/components/catalog/product-grid";
import { getHomeData, type HomeData, type HomeMaker } from "@/lib/queries/home";
import { ScrollRow } from "@/components/catalog/scroll-row";
import { formatPrice } from "@/lib/money";

const TRUST_ICONS = [BadgeCheckIcon, CreditCardIcon, TruckIcon];
const GIFT_BUDGETS = [50, 100, 200];

export default function HomePage() {
  return (
    <>
      {/* Hero: calm headline beside a dot field that reassembles into craft forms. */}
      <section className="container-page grid items-center gap-10 pt-10 pb-6 sm:pt-14 lg:grid-cols-[1fr_minmax(0,24rem)] lg:gap-12 xl:grid-cols-[1fr_minmax(0,28rem)] xl:gap-20 lg:pt-12">
        <div>
          <HeroTitle />
          <p className="mt-6 max-w-lg text-muted-foreground sm:text-lg">{t.home.heroSubtitle}</p>
          <HeroActions className="mt-9" />
        </div>
        <HeroDots />
      </section>

      {/* Why buy here: true statements from the product spec. */}
      <section className="container-page mt-6">
        <ul className="grid gap-3 sm:grid-cols-3">
          {t.home.trust.map((item, i) => {
            const Icon = TRUST_ICONS[i];
            return (
              <li
                key={item.title}
                className="flex items-start gap-3 rounded-2xl border border-border bg-card p-4"
              >
                <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-olive-soft/60 text-olive-deep">
                  <Icon className="size-4" aria-hidden />
                </span>
                <p className="text-sm text-pretty">
                  <span className="font-medium">{item.title}</span>
                  <span className="block text-muted-foreground max-sm:hidden">
                    {item.text}
                  </span>
                </p>
              </li>
            );
          })}
        </ul>
      </section>

      <Suspense fallback={<CatalogSkeleton />}>
        <HomeCatalog />
      </Suspense>

      {/* Gifts by budget */}
      <section className="container-page mt-20">
        <SectionTitle>{t.home.giftsTitle}</SectionTitle>
        <ul className="mt-5 grid grid-cols-3 gap-3">
          {GIFT_BUDGETS.map((gel) => (
            <li key={gel}>
              <Link
                href={`/search?max=${gel}`}
                className="flex min-h-20 items-center justify-center rounded-2xl border border-border bg-card px-2 text-center font-medium tabular-nums transition-colors hover:border-olive hover:bg-olive hover:text-sand-light sm:min-h-24 sm:text-lg"
              >
                {t.home.giftsUnder(gel)}
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {/* For makers: the single seller pitch on the buyer page. */}
      <section className="container-page mt-20">
        <div className="flex flex-col items-start gap-5 rounded-[2rem] bg-olive-soft/60 p-6 sm:flex-row sm:items-center sm:justify-between sm:p-10">
          <div>
            <h2 className="font-display text-3xl text-olive-deep sm:text-4xl">
              {t.home.makerTitle}
            </h2>
            <p className="mt-2 max-w-xl text-olive-deep/80">
              {t.home.makerText}
            </p>
          </div>
          <Link
            href="/sell"
            className="inline-flex h-12 shrink-0 items-center rounded-full bg-olive-deep px-6 font-medium text-sand-light transition-colors hover:bg-olive"
          >
            {t.home.makerCta}
          </Link>
        </div>
      </section>
    </>
  );
}

function SectionTitle({ children }: { children: string }) {
  return <h2 className="font-display text-2xl sm:text-3xl">{children}</h2>;
}

async function HomeCatalog() {
  // Mongoose isn't a fetch(), so tell Next this reads request-time data.
  await connection();
  const data = await getHomeData();

  return (
    <>
      {data.mode === "error" && process.env.NODE_ENV !== "production" && (
        <div className="container-page mt-6">
          <p className="rounded-xl border border-destructive/40 p-3 text-sm">
            Database not reachable. Check <code>MONGODB_URI</code> in{" "}
            <code>.env.local</code> and <code>/api/health</code>.
          </p>
        </div>
      )}
      <CategoryTiles categories={data.categories} />

      <section className="container-page mt-20">
        <div className="flex items-end justify-between gap-4">
          <SectionTitle>{t.home.newArrivals}</SectionTitle>
          <Link
            href="/search"
            className="inline-flex min-h-11 shrink-0 items-center gap-1 text-sm font-medium whitespace-nowrap text-olive underline-offset-4 hover:underline"
          >
            {t.common.seeAll}
            <ArrowRightIcon className="size-4" aria-hidden />
          </Link>
        </div>
        {data.products.length > 0 ? (
          <div className="mt-6">
            <ProductGrid products={data.products} />
          </div>
        ) : (
          <p className="mt-4 text-muted-foreground">{t.home.emptyProducts}</p>
        )}
      </section>

      {data.makers.length > 0 && (
        <div id="makers" className="container-page mt-20 scroll-mt-24">
          <ScrollRow title={t.home.makersTitle}>
            {data.makers.map((m) => (
              <li
                key={m.shopName}
                className="w-[85%] shrink-0 snap-start sm:w-[26rem]"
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
    <div className="h-full rounded-3xl border border-border bg-card p-4 sm:p-5">
      <div className="flex items-center gap-3">
        <span
          aria-hidden
          className="flex size-11 shrink-0 items-center justify-center rounded-full bg-olive-deep text-lg font-semibold text-sand-light"
        >
          {maker.shopName.charAt(0)}
        </span>
        <div className="min-w-0">
          <h3 className="truncate font-display text-lg">{maker.shopName}</h3>
          <p className="text-sm text-muted-foreground">
            {t.home.makerPieces(maker.count)}
          </p>
        </div>
      </div>
      <ul className="mt-4 grid grid-cols-3 gap-3">
        {maker.items.map((p) => (
          <li key={p.id} className="min-w-0">
            <Link href={`/p/${p.slug}`} className="group block">
              <div className="aspect-[4/5] overflow-hidden rounded-xl bg-sand-deep">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={p.image!}
                  alt={p.title}
                  loading="lazy"
                  className="size-full object-cover transition-transform duration-300 group-hover:scale-105"
                />
              </div>
              <p className="mt-2 truncate text-xs group-hover:underline group-hover:underline-offset-4 sm:text-sm">
                {p.title}
              </p>
              <p className="text-xs font-medium tabular-nums sm:text-sm">
                {formatPrice(p.price)}
              </p>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

function CategoryTiles({ categories }: { categories: HomeData["categories"] }) {
  if (categories.length === 0) return null;
  return (
    <section id="categories" className="container-page mt-16 scroll-mt-24">
      <SectionTitle>{t.home.categoriesTitle}</SectionTitle>
      {/* Horizontal swipe on phones, grid from sm up. */}
      <ul className="-mx-4 mt-5 flex snap-x gap-3 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-4 sm:overflow-visible sm:px-0 lg:grid-cols-8">
        {categories.map((c) => (
          <li key={c.id} className="w-28 shrink-0 snap-start sm:w-auto">
            <Link href={`/c/${c.slug}`} className="group block">
              <div className="flex aspect-square items-center justify-center overflow-hidden rounded-2xl bg-sand-deep">
                {c.image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={c.image}
                    alt=""
                    loading="lazy"
                    className="size-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                ) : (
                  <span
                    aria-hidden
                    className="font-display text-3xl text-olive"
                  >
                    {c.name.charAt(0)}
                  </span>
                )}
              </div>
              <p className="mt-2 text-center text-sm group-hover:text-olive">
                {c.name}
              </p>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

function CatalogSkeleton() {
  return (
    <div className="container-page mt-16 overflow-hidden">
      <div className="h-8 w-56 rounded-full bg-sand-deep" />
      <div className="mt-5 flex gap-3 overflow-hidden">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="size-28 shrink-0 rounded-2xl bg-sand-deep" />
        ))}
      </div>
      <div className="mt-20 h-8 w-56 rounded-full bg-sand-deep" />
      <div className="mt-6">
        <GridSkeleton />
      </div>
    </div>
  );
}
