import type { Metadata } from "next";
import Link from "next/link";
import { EmptyState } from "@/components/feedback/empty-state";
import { Wordmark } from "@/components/navigation/wordmark";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center">
      <Wordmark />
      <EmptyState
        title="We couldn't find that page"
        description="It may have moved, or the link may be wrong."
        action={
          <Button asChild>
            <Link href="/">Go to the homepage</Link>
          </Button>
        }
      />
    </main>
  );
}
