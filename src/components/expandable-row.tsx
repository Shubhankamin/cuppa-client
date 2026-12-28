import { ChevronDown } from "lucide-react";
import type { ReactNode } from "react";

/** A list row that opens to show its details. */
export function ExpandableRow({
  title,
  detail,
  aside,
  children,
  onOpen,
}: {
  title: ReactNode;
  detail: ReactNode;
  aside?: ReactNode;
  children: ReactNode;
  onOpen?: () => void;
}) {
  return (
    <details className="group" onToggle={(event) => event.currentTarget.open && onOpen?.()}>
      <summary className="flex min-h-11 cursor-pointer list-none items-start gap-4 py-4 [&::-webkit-details-marker]:hidden">
        <span className="min-w-0 flex-1">
          <span className="block font-medium">{title}</span>
          <span className="mt-0.5 block text-sm text-muted-foreground">{detail}</span>
        </span>
        {aside && <span className="shrink-0 text-sm">{aside}</span>}
        <ChevronDown aria-hidden className="mt-0.5 size-5 shrink-0 text-coffee transition-transform group-open:rotate-180" />
      </summary>
      <div className="pb-5 text-sm">{children}</div>
    </details>
  );
}

export function Details({ rows }: { rows: [label: string, value: ReactNode][] }) {
  return (
    <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2">
      {rows.map(([label, value]) => (
        <div key={label} className="contents">
          <dt className="text-muted-foreground">{label}</dt>
          <dd className="min-w-0 break-words">{value}</dd>
        </div>
      ))}
    </dl>
  );
}
