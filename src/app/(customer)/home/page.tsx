import { Coffee } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { EmptyState } from "@/components/feedback/empty-state";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = { title: "Home" };

// The dashboard is Phase 5 (docs/implementation-plan.md).
export default function CustomerHomePage() {
  return (
    <>
      <h1 className="text-3xl font-bold tracking-tight">Home</h1>
      <EmptyState
        icon={Coffee}
        title="Your dashboard is on its way"
        description="Your membership, credits and recent coffees will appear here."
        action={
          <Button asChild variant="outline">
            <Link href="/cafes">Explore cafés</Link>
          </Button>
        }
      />
    </>
  );
}
