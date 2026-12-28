import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { BranchList } from "@/components/cafes/branch-list";
import { CafeLogo } from "@/components/cafes/cafe-logo";
import { CafeMenu } from "@/components/cafes/cafe-menu";
import { EmptyState } from "@/components/feedback/empty-state";
import { LoadingList } from "@/components/feedback/loading-list";
import { ReloadError } from "@/components/feedback/reload-error";
import { Container } from "@/components/marketing/section";
import { Button } from "@/components/ui/button";
import { businessRules } from "@/config/business-rules";
import { listLocalities } from "@/lib/cafes";
import { loadCafe } from "@/lib/catalogue";
import { cafeJsonLd, toJsonLdScript } from "@/lib/json-ld";

type Props = PageProps<"/cafes/[slug]">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const cafe = await loadCafe(slug);
  if (!cafe.ok) return { title: "Café", robots: { index: false } };
  const { name, description } = cafe.data;
  const places = listLocalities(cafe.data);
  return {
    title: `${name}, ${places}`,
    description: description ?? `${name} in ${places}, on Cuppa.`,
    alternates: { canonical: `/cafes/${cafe.data.slug}` },
  };
}

export default function CafePage({ params }: Props) {
  return (
    <Container className="pt-6 pb-20">
      <Link href="/cafes" className="inline-flex min-h-11 items-center gap-1.5 text-sm text-muted-foreground hover:underline">
        <ArrowLeft aria-hidden className="size-4" /> All cafés
      </Link>
      <Suspense fallback={<LoadingList rows={5} label="Loading café" />}>
        <Cafe params={params} />
      </Suspense>
    </Container>
  );
}

async function Cafe({ params }: Pick<Props, "params">) {
  const { slug } = await params;
  const result = await loadCafe(slug);
  if (!result.ok) {
    if (result.notFound) notFound();
    return <ReloadError what="this café" />;
  }
  const cafe = result.data;
  return (
    <article>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: toJsonLdScript(cafeJsonLd(cafe)) }} />
      <header className="flex flex-col gap-5 pt-4 pb-10 sm:flex-row sm:items-center">
        <CafeLogo name={cafe.name} logoUrl={cafe.logoUrl} className="size-20 text-4xl" />
        <div className="max-w-2xl">
          <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl">{cafe.name}</h1>
          {cafe.description && <p className="mt-3 text-lg text-muted-foreground">{cafe.description}</p>}
        </div>
      </header>
      <div className="grid gap-14 md:grid-cols-[3fr_2fr]">
        <section aria-labelledby="menu">
          <h2 id="menu" className="mb-6 text-2xl font-bold tracking-tight">
            Drinks with credits
          </h2>
          {cafe.menu.length > 0 ? (
            <CafeMenu menu={cafe.menu} />
          ) : (
            <EmptyState title="No drinks yet" description="This café is still choosing which drinks to offer on Cuppa." />
          )}
          <div className="mt-10 rounded-lg bg-secondary p-6">
            <p className="font-semibold">One membership, every café</p>
            <p className="mt-1 text-sm">
              Use your credits here once a day, and up to {businessRules.maxDrinksPerDay} times a day across Cuppa.
            </p>
            <Button asChild className="mt-4">
              <Link href="/plans">See memberships</Link>
            </Button>
          </div>
        </section>
        <section aria-labelledby="branches">
          <h2 id="branches" className="mb-6 text-2xl font-bold tracking-tight">
            {cafe.branches.length === 1 ? "Where to find it" : "Branches"}
          </h2>
          <BranchList cafeName={cafe.name} branches={cafe.branches} />
        </section>
      </div>
    </article>
  );
}
