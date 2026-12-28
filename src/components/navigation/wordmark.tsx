import Link from "next/link";
import { site } from "@/config/site";
import { cn } from "@/lib/utils";

/** Text only until Cuppa has a logo. */
export function Wordmark({ href = "/", className }: { href?: `/${string}`; className?: string }) {
  return (
    <Link href={href} className={cn("inline-flex min-h-11 items-center font-heading text-2xl font-extrabold tracking-tight", className)}>
      {site.name}
    </Link>
  );
}
