import Image from "next/image";
import { cn } from "@/lib/utils";

/** The café's own logo, or its initial. Never a stock photo: that would pass for the real café. */
export function CafeLogo({ name, logoUrl, className }: { name: string; logoUrl: string | null; className?: string }) {
  const frame = "size-14 shrink-0 rounded-lg";
  if (!logoUrl) {
    return (
      <span aria-hidden className={cn(frame, "flex items-center justify-center bg-espresso font-heading text-2xl font-bold text-cream", className)}>
        {name.charAt(0).toUpperCase()}
      </span>
    );
  }
  // Cafés host logos anywhere, so they skip our image optimiser rather than open it to every site.
  return (
    <Image src={logoUrl} alt="" width={112} height={112} unoptimized referrerPolicy="no-referrer" className={cn(frame, "border bg-card object-cover", className)} />
  );
}
