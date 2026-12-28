import type { Metadata } from "next";
import { Suspense } from "react";
import { RequireCustomer } from "@/components/auth/require-customer";
import { VerifyEmailNotice } from "@/components/auth/verify-email-notice";
import { CustomerBottomNav } from "@/components/navigation/customer-bottom-nav";
import { CustomerHeader } from "@/components/navigation/customer-header";
import { SkipLink } from "@/components/navigation/skip-link";

export const metadata: Metadata = { robots: { index: false, follow: false } };

export default function CustomerLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <SkipLink />
      {/* Both navigations mark the current page, which is not known in advance on pages with a parameter. */}
      <Suspense fallback={<div className="h-16 border-b" />}>
        <CustomerHeader />
      </Suspense>
      {/* Bottom padding keeps content clear of the fixed phone navigation. */}
      <main
        id="main"
        className="mx-auto w-full max-w-6xl flex-1 px-5 pt-8 pb-[calc(6rem+env(safe-area-inset-bottom))] sm:px-8 md:pb-16"
      >
        <RequireCustomer>
          <VerifyEmailNotice />
          {children}
        </RequireCustomer>
      </main>
      <Suspense>
        <CustomerBottomNav />
      </Suspense>
    </>
  );
}
