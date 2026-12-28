import { SignedInBottomNav } from "@/components/navigation/signed-in-bottom-nav";
import { SiteFooter } from "@/components/navigation/site-footer";
import { SiteHeader } from "@/components/navigation/site-header";
import { SkipLink } from "@/components/navigation/skip-link";

export default function MarketingLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <SkipLink />
      <SiteHeader />
      <main id="main" className="flex-1">
        {children}
      </main>
      <SiteFooter />
      <SignedInBottomNav />
    </>
  );
}
