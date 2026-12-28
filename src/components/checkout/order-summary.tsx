import { formatPaise } from "@/lib/formatters/money";
import { plural } from "@/lib/plural";

export function OrderSummary({
  amountPaise,
  credits,
  durationDays,
}: {
  amountPaise: number;
  credits: number;
  durationDays: number;
}) {
  return (
    <dl className="divide-y border-y">
      <div className="flex justify-between py-3">
        <dt className="text-muted-foreground">Credits</dt>
        <dd className="font-semibold">{credits}</dd>
      </div>
      <div className="flex justify-between py-3">
        <dt className="text-muted-foreground">Valid for</dt>
        <dd className="font-semibold">{plural(durationDays, "day")}</dd>
      </div>
      <div className="flex items-baseline justify-between py-3">
        <dt className="text-muted-foreground">Price</dt>
        <dd className="font-heading text-2xl font-bold">{formatPaise(amountPaise)}</dd>
      </div>
    </dl>
  );
}
