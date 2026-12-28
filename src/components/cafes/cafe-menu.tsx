import { Badge } from "@/components/ui/badge";
import { formatPaise } from "@/lib/formatters/money";
import { plural } from "@/lib/plural";
import type { MenuItem } from "@/types/api";

/** The drinks this café accepts credits for, grouped as the API orders them. */
export function CafeMenu({ menu }: { menu: MenuItem[] }) {
  const categories = [...new Map(menu.map((item) => [item.category.slug, item.category])).values()];
  return (
    <div className="space-y-10">
      {categories.map((category) => (
        <section key={category.slug} aria-labelledby={`menu-${category.slug}`}>
          <h3 id={`menu-${category.slug}`} className="text-lg font-semibold">
            {category.name}
          </h3>
          <ul className="mt-2 divide-y border-y">
            {menu
              .filter((item) => item.category.slug === category.slug)
              .map((item) => (
                <li key={item.id} className="flex items-start justify-between gap-4 py-4">
                  <div>
                    <p className="font-medium">{item.name}</p>
                    {item.description && <p className="mt-0.5 text-sm text-muted-foreground">{item.description}</p>}
                    <p className="mt-1 text-sm text-muted-foreground">Menu price {formatPaise(item.pricePaise)}</p>
                  </div>
                  {item.creditCost !== null && (
                    <Badge variant="secondary" className="h-7 px-3 text-sm">
                      {plural(item.creditCost, "credit")}
                    </Badge>
                  )}
                </li>
              ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
