import type { Metadata } from "next";
import { Suspense } from "react";
import { CafeExplorer } from "@/components/cafes/cafe-explorer";
import { CafeGrid } from "@/components/cafes/cafe-card";
import { CafeGridSkeleton } from "@/components/cafes/cafe-grid-skeleton";
import { Container, PageHeading } from "@/components/marketing/section";
import { CAFES_PER_PAGE, collectLocalities } from "@/lib/cafes";
import { loadCafes } from "@/lib/catalogue";

export const metadata: Metadata = {
  title: "Cafés",
  description: "Independent cafés where you can use your Cuppa membership. Find the ones near you, or search by name or area.",
  alternates: { canonical: "/cafes" },
};

export default function CafesPage() {
  return (
    <Container className="pb-20">
      <PageHeading title="Find your next favourite coffee.">Use your credits at any of these independent cafés.</PageHeading>
      <Suspense fallback={<CafeGridSkeleton />}>
        <Explorer />
      </Suspense>
    </Container>
  );
}

async function Explorer() {
  const [first, forAreas] = await Promise.all([
    loadCafes({ page: 1, limit: CAFES_PER_PAGE }),
    loadCafes({ limit: 100 }),
  ]);
  return (
    // The address is only known in the browser. Until then, and to search engines, show the first page.
    <Suspense fallback={first.ok ? <CafeGrid cafes={first.data} /> : <CafeGridSkeleton />}>
      <CafeExplorer
        initial={first.ok ? { data: first.data, meta: first.meta } : null}
        localities={forAreas.ok ? collectLocalities(forAreas.data) : []}
      />
    </Suspense>
  );
}
