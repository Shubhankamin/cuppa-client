import Link from "next/link";
import { Button } from "@/components/ui/button";

// The full homepage is Phase 3 (docs/implementation-plan.md).
export default function HomePage() {
  return (
    <section className="mx-auto flex max-w-6xl flex-col justify-center px-5 py-20 sm:px-8 md:min-h-[70vh] md:py-28">
      <h1 className="text-5xl leading-[1.05] font-extrabold tracking-tight sm:text-7xl">
        Good coffee.
        <br />
        More places.
        <br />
        One membership.
      </h1>
      <p className="mt-6 max-w-md text-lg text-muted-foreground">
        One membership for independent cafés across Bengaluru. Show your code at the counter and enjoy your coffee.
      </p>
      <div className="mt-10 flex flex-col gap-3 sm:flex-row">
        <Button asChild size="lg">
          <Link href="/plans">See memberships</Link>
        </Button>
        <Button asChild size="lg" variant="outline">
          <Link href="/cafes">Explore cafés</Link>
        </Button>
      </div>
    </section>
  );
}
