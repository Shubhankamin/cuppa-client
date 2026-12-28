import type { Metadata } from "next";
import Link from "next/link";
import { Greeting } from "@/components/dashboard/greeting";
import { RecentActivity } from "@/components/dashboard/recent-activity";
import { CurrentMembership } from "@/components/membership/current-membership";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = { title: "Home" };

export default function CustomerHomePage() {
  return (
    <div className="space-y-8">
      <Greeting />
      <CurrentMembership />
      <nav aria-label="Quick actions" className="flex flex-wrap gap-3">
        <Button asChild variant="outline">
          <Link href="/cafes">Find a café</Link>
        </Button>
        <Button asChild variant="outline">
          <Link href="/membership">Membership and credits</Link>
        </Button>
        <Button asChild variant="outline">
          <Link href="/plans">Buy a membership</Link>
        </Button>
      </nav>
      <RecentActivity />
    </div>
  );
}
