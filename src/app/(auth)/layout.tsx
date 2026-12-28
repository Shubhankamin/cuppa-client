import { SkipLink } from "@/components/navigation/skip-link";
import { Wordmark } from "@/components/navigation/wordmark";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <SkipLink />
      <header className="mx-auto w-full max-w-md px-5 pt-6">
        <Wordmark />
      </header>
      <main id="main" className="mx-auto w-full max-w-md flex-1 px-5 pt-10 pb-16">
        {children}
      </main>
    </>
  );
}
