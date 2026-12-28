import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Container, PageHeading } from "@/components/marketing/section";
import { Button } from "@/components/ui/button";
import { photos } from "@/config/photos";

export const metadata: Metadata = {
  title: "About",
  description: "Cuppa is a coffee membership for independent cafés, starting in Bengaluru.",
  alternates: { canonical: "/about" },
};

export default function AboutPage() {
  return (
    <Container className="pb-20">
      <PageHeading title="Good coffee, wherever you are in the city" />
      <div className="grid gap-10 md:grid-cols-2 md:gap-14">
        <Image
          {...photos.table}
          alt={photos.table.alt}
          placeholder="blur"
          sizes="(min-width: 768px) 520px, 100vw"
          className="aspect-4/3 w-full rounded-lg object-cover"
        />
        <div className="space-y-5 text-lg">
          <p>
            Cuppa is one coffee membership that works at many independent cafés. We&apos;re starting in Bengaluru.
          </p>
          <p>
            Loyalty cards keep you in one place. We think the best part of coffee is having a favourite near home, another
            near work, and one you haven&apos;t found yet.
          </p>
          <p>
            Cafés choose which drinks to offer, and Cuppa pays them for every one you redeem.
          </p>
          <Button asChild size="lg" variant="outline">
            <Link href="/cafes">Explore cafés</Link>
          </Button>
        </div>
      </div>
    </Container>
  );
}
