"use client";

import { QrCode } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { NotificationBell } from "@/components/notifications/notification-bell";
import { Button } from "@/components/ui/button";
import { customerNav, isActivePath } from "@/config/navigation";
import { useCanRedeem } from "@/hooks/use-memberships";
import { cn } from "@/lib/utils";
import { Wordmark } from "./wordmark";

/** The signed-in header. Its links show from tablet width up; phones use BottomNav. */
export function CustomerHeader() {
  const pathname = usePathname();
  const canRedeem = useCanRedeem();
  return (
    <header className="sticky top-0 z-40 border-b bg-background">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5 sm:px-8">
        <Wordmark href="/home" />
        <nav aria-label="Main" className="hidden md:block">
          <ul className="flex gap-6 text-sm lg:gap-8 font-medium">
            {customerNav.map((item) => {
              const active = isActivePath(pathname, item.href);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "inline-flex min-h-11 items-center decoration-caramel decoration-2 underline-offset-8 hover:underline",
                      active ? "underline" : "text-muted-foreground",
                    )}
                  >
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
        <div className="flex items-center gap-2">
          <NotificationBell />
          {canRedeem && (
            <Button asChild className="hidden md:inline-flex">
              <Link href="/redeem">
                <QrCode aria-hidden /> Redeem
              </Link>
            </Button>
          )}
        </div>
      </div>
    </header>
  );
}
