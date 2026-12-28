import { MapPin } from "lucide-react";
import Link from "next/link";
import { listLocalities } from "@/lib/cafes";
import { plural } from "@/lib/plural";
import type { CafeSummary } from "@/types/api";
import { CafeLogo } from "./cafe-logo";

export function CafeCard({ cafe }: { cafe: CafeSummary }) {
  return (
    <article className="relative flex h-full flex-col rounded-lg border bg-card p-5 transition-colors hover:border-caramel">
      <CafeLogo name={cafe.name} logoUrl={cafe.logoUrl} />
      <h3 className="mt-5 text-lg font-semibold">
        <Link href={`/cafes/${cafe.slug}`} className="after:absolute after:inset-0 after:rounded-lg">
          {cafe.name}
        </Link>
      </h3>
      {cafe.description && <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{cafe.description}</p>}
      <div className="mt-auto pt-5 text-sm">
        <p className="flex items-start gap-1.5">
          <MapPin aria-hidden className="mt-0.5 size-4 shrink-0 text-caramel" />
          {listLocalities(cafe)}
        </p>
        <p className="mt-1.5 text-muted-foreground">
          {cafe.redeemableBeverageCount > 0
            ? `${plural(cafe.redeemableBeverageCount, "drink")} with credits`
            : "Drinks coming soon"}
        </p>
      </div>
    </article>
  );
}

export function CafeGrid({ cafes }: { cafes: CafeSummary[] }) {
  return (
    <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {cafes.map((cafe) => (
        <li key={cafe.id}>
          <CafeCard cafe={cafe} />
        </li>
      ))}
    </ul>
  );
}
