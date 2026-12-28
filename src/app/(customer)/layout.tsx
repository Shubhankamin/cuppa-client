import type { Metadata } from "next";
import { BottomNav } from "@/components/navigation/bottom-nav";
import { CustomerHeader } from "@/components/navigation/customer-header";
import { SkipLink } from "@/components/navigation/skip-link";

export const metadata: Metadata = { robots: { index: false, follow: false } };

// Phase 2 puts the session check here. Until then nothing below may show customer data.
export default function CustomerLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <SkipLink />
      <CustomerHeader />
      {/* Bottom padding keeps content clear of the fixed phone navigation. */}
      <main
        id="main"
        className="mx-auto w-full max-w-6xl flex-1 px-5 pt-8 pb-[calc(6rem+env(safe-area-inset-bottom))] sm:px-8 md:pb-16"
      >
        {children}
      </main>
      <BottomNav />
    </>
  );
}
