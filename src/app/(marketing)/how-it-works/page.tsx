import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Container, PageHeading, SectionHeading } from "@/components/marketing/section";
import { Steps } from "@/components/marketing/steps";
import { MembershipRules } from "@/components/membership/membership-rules";
import { Button } from "@/components/ui/button";
import { photos } from "@/config/photos";

export const metadata: Metadata = {
  title: "How it works",
  description: "Choose a Cuppa membership, find an independent café and show your QR code to get your coffee.",
  alternates: { canonical: "/how-it-works" },
};

export default function HowItWorksPage() {
  return (
    <>
      <Container>
        <PageHeading title="How Cuppa works">Three steps from sofa to coffee.</PageHeading>
        <Steps />
      </Container>
      <Container className="py-20">
        <Image
          {...photos.pourOver}
          alt={photos.pourOver.alt}
          placeholder="blur"
          sizes="(min-width: 1152px) 1088px, 100vw"
          className="aspect-3/2 w-full rounded-lg object-cover sm:aspect-21/9"
        />
      </Container>
      <Container className="grid gap-10 pb-20 md:grid-cols-2 md:gap-14">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">At the counter</h2>
          <ol className="mt-6 list-decimal space-y-3 pl-5 marker:font-semibold marker:text-coffee">
            <li>Open Cuppa and tap Redeem. You&apos;ll see a QR code with a short countdown.</li>
            <li>Tell the barista which drink you&apos;d like, and let them scan the code.</li>
            <li>Your screen confirms the drink, and your credits are updated.</li>
          </ol>
        </div>
        <div>
          <h2 className="text-3xl font-bold tracking-tight">If a code runs out</h2>
          <p className="mt-6 text-muted-foreground">
            Codes last a short time and work once, so nobody can reuse a screenshot. If yours expires in the queue, tap
            for a new one. Credits are only taken when a barista scans the code and chooses your drink.
          </p>
        </div>
      </Container>
      <section className="border-t bg-card py-20">
        <Container>
          <SectionHeading title="The rules, in short" />
          <MembershipRules />
          <Button asChild size="lg" className="mt-12">
            <Link href="/plans">See memberships</Link>
          </Button>
        </Container>
      </section>
    </>
  );
}
