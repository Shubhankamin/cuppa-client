import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { CafeGrid } from "@/components/cafes/cafe-card";
import { CafeGridSkeleton } from "@/components/cafes/cafe-grid-skeleton";
import { EmptyState } from "@/components/feedback/empty-state";
import { ReloadError } from "@/components/feedback/reload-error";
import { FaqList } from "@/components/marketing/faq-list";
import { Container, SectionHeading } from "@/components/marketing/section";
import { Steps } from "@/components/marketing/steps";
import { PlanCards, PlanCardsSkeleton } from "@/components/membership/plan-cards";
import { Button } from "@/components/ui/button";
import { businessRules } from "@/config/business-rules";
import { faqs } from "@/config/faqs";
import { photos } from "@/config/photos";
import { loadCafes } from "@/lib/catalogue";

export const metadata: Metadata = { alternates: { canonical: "/" } };

const commonQuestions = faqs.flatMap((group) => group.items).filter((_, index) => [0, 2, 4, 6].includes(index));

export default function HomePage() {
  return (
    <>
      <section className="mx-auto grid max-w-6xl gap-10 px-5 pt-12 sm:px-8 md:grid-cols-[1.1fr_1fr] md:items-center md:gap-14 md:py-16">
        <div>
          <h1 className="text-[2.75rem] leading-[1.05] font-extrabold tracking-tight sm:text-6xl lg:text-7xl">
            Good coffee.
            <br />
            More places.
            <br />
            One membership.
          </h1>
          <p className="mt-6 max-w-md text-lg text-muted-foreground">
            One membership for independent cafés across Bengaluru. Show your code at the counter and enjoy your coffee.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Button asChild size="lg">
              <Link href="/plans">See memberships</Link>
            </Button>
            <Button asChild size="lg" variant="outline">
              <Link href="/cafes">Explore cafés</Link>
            </Button>
          </div>
        </div>
        <Image
          {...photos.hero}
          alt={photos.hero.alt}
          preload
          placeholder="blur"
          sizes="(min-width: 1152px) 520px, (min-width: 768px) 45vw, 100vw"
          className="aspect-4/5 w-full rounded-lg object-cover max-md:aspect-square"
        />
      </section>

      <Container className="py-20 md:py-28">
        <SectionHeading title="How Cuppa works" />
        <Steps />
      </Container>

      <section className="border-y bg-card py-20 md:py-28">
        <Container>
          <SectionHeading
            title="Cafés on Cuppa"
            action={
              <Button asChild variant="outline">
                <Link href="/cafes">See all cafés</Link>
              </Button>
            }
          >
            Independent places, each with its own way of doing things.
          </SectionHeading>
          <Suspense fallback={<CafeGridSkeleton count={3} />}>
            <CafePreview />
          </Suspense>
        </Container>
      </section>

      <Container className="py-20 md:py-28">
        <SectionHeading title="Choose your membership">Pay once, then use your credits when you like.</SectionHeading>
        <Suspense fallback={<PlanCardsSkeleton />}>
          <PlanCards />
        </Suspense>
      </Container>

      <section className="bg-espresso text-cream">
        <div className="mx-auto grid max-w-6xl md:grid-cols-2">
          <Image
            {...photos.cheers}
            alt={photos.cheers.alt}
            placeholder="blur"
            sizes="(min-width: 768px) 576px, 100vw"
            className="h-72 w-full object-cover md:h-full"
          />
          <div className="px-5 py-14 sm:px-8 md:px-14 md:py-24">
            <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">Why Cuppa</h2>
            <dl className="mt-8 space-y-6">
              {[
                ["Not one chain", "Your credits work at every café on Cuppa, so your usual can be somewhere new."],
                ["Nothing to work out", "Each drink shows its cost in credits before you order."],
                ["Room to change your mind", `Your first membership comes with a ${businessRules.refundWindowDays}-day guarantee.`],
              ].map(([title, body]) => (
                <div key={title}>
                  <dt className="font-semibold">{title}</dt>
                  <dd className="mt-1 text-cream/80">{body}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </section>

      <Container className="grid gap-10 py-20 md:grid-cols-[1fr_2fr] md:py-28">
        <div>
          <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">Questions</h2>
          <Link href="/faq" className="mt-3 inline-flex min-h-11 items-center underline underline-offset-4">
            Read all answers
          </Link>
        </div>
        <FaqList items={commonQuestions} />
      </Container>
    </>
  );
}

async function CafePreview() {
  const cafes = await loadCafes({ limit: 3 });
  if (!cafes.ok) return <ReloadError what="cafés" />;
  if (cafes.data.length === 0) return <EmptyState title="Cafés are on their way" />;
  return <CafeGrid cafes={cafes.data} />;
}
