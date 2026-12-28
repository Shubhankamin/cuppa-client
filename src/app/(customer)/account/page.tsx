import type { Metadata } from "next";
import Link from "next/link";
import { AccountSummary } from "@/components/account/account-summary";
import { SignOutButton } from "@/components/auth/sign-out-button";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = { title: "Account" };

// Profile editing, phone, history and notifications join in Phase 7 (docs/implementation-plan.md).
export default function AccountPage() {
  return (
    <div className="max-w-xl">
      <h1 className="mb-6 text-3xl font-bold tracking-tight">Account</h1>
      <AccountSummary />
      <div className="mt-8 flex flex-wrap gap-3">
        <Button asChild variant="outline">
          <Link href="/account/security">Password and security</Link>
        </Button>
        <SignOutButton />
      </div>
    </div>
  );
}
