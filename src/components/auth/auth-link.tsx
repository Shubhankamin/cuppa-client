"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { type ReactNode, Suspense } from "react";

type AuthLinkProps = { href: "/login" | "/register"; children: ReactNode };

const className = "font-medium text-foreground underline underline-offset-4";

/** Links login and registration to each other without losing where the customer was going. */
export function AuthLink(props: AuthLinkProps) {
  return (
    <Suspense fallback={<Link className={className} {...props} />}>
      <LinkWithNext {...props} />
    </Suspense>
  );
}

function LinkWithNext({ href, children }: AuthLinkProps) {
  const next = useSearchParams().get("next");
  return (
    <Link className={className} href={next ? `${href}?next=${encodeURIComponent(next)}` : href}>
      {children}
    </Link>
  );
}
