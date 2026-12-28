"use client";

import { QrCode } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { customerNav, isActivePath } from "@/config/navigation";
import { cn } from "@/lib/utils";

/**
 * Phone navigation for signed-in customers. `canRedeem` adds the centre action; pass
 * it from the API's active membership and credits, never from a local calculation.
 */
export function BottomNav({ canRedeem = false }: { canRedeem?: boolean }) {
  const pathname = usePathname();
  const middle = customerNav.length / 2;

  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-40 border-t bg-card pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      <ul className="mx-auto flex h-16 max-w-md items-stretch">
        {customerNav.slice(0, middle).map((item) => (
          <NavTab key={item.href} item={item} active={isActivePath(pathname, item.href)} />
        ))}
        {canRedeem && (
          <li className="flex flex-1 items-center justify-center">
            <Link
              href="/redeem"
              aria-current={isActivePath(pathname, "/redeem") ? "page" : undefined}
              className="flex h-13 min-w-16 flex-col items-center justify-center rounded-xl bg-primary px-2 text-xs font-semibold text-primary-foreground"
            >
              <QrCode aria-hidden className="size-6" />
              Redeem
            </Link>
          </li>
        )}
        {customerNav.slice(middle).map((item) => (
          <NavTab key={item.href} item={item} active={isActivePath(pathname, item.href)} />
        ))}
      </ul>
    </nav>
  );
}

function NavTab({ item, active }: { item: (typeof customerNav)[number]; active: boolean }) {
  const Icon = item.icon;
  return (
    <li className="flex-1">
      <Link
        href={item.href}
        aria-current={active ? "page" : undefined}
        className={cn(
          "flex h-full flex-col items-center justify-center gap-1 text-xs",
          active ? "font-semibold" : "text-muted-foreground",
        )}
      >
        <Icon aria-hidden className="size-5" strokeWidth={active ? 2.5 : 1.75} />
        {item.label}
      </Link>
    </li>
  );
}
