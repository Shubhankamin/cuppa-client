import { ArrowRight, MapPin } from "lucide-react";
import Link from "next/link";
import { listLocalities } from "@/lib/cafes";
import { formatDistance, type NearbyCafe } from "@/lib/nearby";
import { plural } from "@/lib/plural";
import type { CafeSummary } from "@/types/api";
import { CafeLogo } from "./cafe-logo";

/** With `nearest`, shows the distance to that branch instead of every area the café is in. */
export function CafeCard({ cafe, nearest }: { cafe: CafeSummary; nearest?: NearbyCafe }) {
  return (
    <article className="relative flex h-full flex-col rounded-lg border bg-card p-5 transition-colors hover:border-caramel">
      <div className="flex items-start justify-between gap-3">
        <CafeLogo name={cafe.name} logoUrl={cafe.logoUrl} />
        {nearest && (
          <p className="rounded-full bg-secondary px-3 py-1 text-sm font-medium text-secondary-foreground">
            {formatDistance(nearest.metres)}
            <span className="sr-only"> away</span>
          </p>
        )}
      </div>
      <h3 className="mt-5 text-lg font-semibold">
        <Link href={`/cafes/${cafe.slug}`} className="after:absolute after:inset-0 after:rounded-lg">
          {cafe.name}
        </Link>
      </h3>
      {cafe.description && <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{cafe.description}</p>}
      <div className="mt-auto pt-5 text-sm">
        <p className="flex items-start gap-1.5">
          <MapPin aria-hidden className="mt-0.5 size-4 shrink-0 text-caramel" />
          {nearest ? nearest.branch.locality : listLocalities(cafe)}
        </p>
        <p className="mt-1.5 text-muted-foreground">
          {cafe.redeemableBeverageCount > 0
            ? `${plural(cafe.redeemableBeverageCount, "drink")} with credits`
            : "Drinks coming soon"}
        </p>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-t pt-4">
          <p className="text-muted-foreground">Participating Cuppa café</p>
          {/* The name is the real link, and covers the card. */}
          <span aria-hidden className="inline-flex items-center gap-1 font-medium">
            View café <ArrowRight className="size-4" />
          </span>
        </div>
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
