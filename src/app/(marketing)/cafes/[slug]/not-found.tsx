import Link from "next/link";
import { EmptyState } from "@/components/feedback/empty-state";
import { Button } from "@/components/ui/button";

export default function CafeNotFound() {
  return (
    <div className="mx-auto max-w-6xl px-5 py-16 sm:px-8">
      <EmptyState
        title="We couldn't find that café"
        description="It may have left Cuppa, or the link may be wrong."
        action={
          <Button asChild>
            <Link href="/cafes">See all cafés</Link>
          </Button>
        }
      />
    </div>
  );
}
