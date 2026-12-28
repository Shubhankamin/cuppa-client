import { ChevronDown } from "lucide-react";
import type { Faq } from "@/config/faqs";

export function FaqList({ items }: { items: Faq[] }) {
  return (
    <div className="divide-y border-y">
      {items.map((item) => (
        <details key={item.question} className="group">
          <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 py-4 font-medium [&::-webkit-details-marker]:hidden">
            {item.question}
            <ChevronDown aria-hidden className="size-5 shrink-0 text-coffee transition-transform group-open:rotate-180" />
          </summary>
          <p className="max-w-prose pb-5 text-muted-foreground">{item.answer}</p>
        </details>
      ))}
    </div>
  );
}
