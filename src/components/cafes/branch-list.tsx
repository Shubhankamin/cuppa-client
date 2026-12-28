import { MapPin, Phone } from "lucide-react";
import { directionsUrl, summariseHours } from "@/lib/cafes";
import type { Branch } from "@/types/api";

export function BranchList({ cafeName, branches }: { cafeName: string; branches: Branch[] }) {
  return (
    <ul className="divide-y border-y">
      {branches.map((branch) => {
        const hours = summariseHours(branch.operatingHours);
        return (
          <li key={branch.id} className="py-6">
            <h3 className="font-semibold">{branch.name}</h3>
            {branch.status === "TEMPORARILY_CLOSED" && (
              <p className="mt-1 text-sm font-medium text-destructive">Temporarily closed</p>
            )}
            <address className="mt-2 text-sm text-muted-foreground not-italic">
              {[branch.addressLine1, branch.addressLine2, branch.locality].filter(Boolean).join(", ")}
              <br />
              {branch.city} {branch.postalCode}
            </address>
            {hours.length > 0 && (
              <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
                {hours.map((row) => (
                  <div key={row.days} className="contents">
                    <dt className="text-muted-foreground">{row.days}</dt>
                    <dd>{row.hours}</dd>
                  </div>
                ))}
              </dl>
            )}
            <div className="mt-2 flex flex-wrap gap-x-6 text-sm font-medium">
              <a
                href={directionsUrl(cafeName, branch)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-11 items-center gap-1.5 underline underline-offset-4"
              >
                <MapPin aria-hidden className="size-4" /> Directions
                <span className="sr-only">to {branch.name}, opens in a new tab</span>
              </a>
              {branch.phone && (
                <a
                  href={`tel:${branch.phone}`}
                  className="inline-flex min-h-11 items-center gap-1.5 underline underline-offset-4"
                >
                  <Phone aria-hidden className="size-4" /> {branch.phone}
                </a>
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
