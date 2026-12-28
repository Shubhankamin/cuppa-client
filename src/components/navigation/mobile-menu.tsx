"use client";

import { Menu } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { publicNav, type NavItem } from "@/config/navigation";
import { useSession } from "@/hooks/use-session";

export function MobileMenu() {
  const signedIn = useSession().status === "signed-in";
  const items: NavItem[] = [
    ...publicNav,
    signedIn ? { href: "/account", label: "Account" } : { href: "/login", label: "Log in" },
  ];

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="ghost" size="icon" className="md:hidden" aria-label="Open menu">
          <Menu className="size-6" />
        </Button>
      </DialogTrigger>
      <DialogContent className="top-0 left-0 max-w-full translate-x-0 translate-y-0 rounded-none px-5 pt-3 pb-8 sm:max-w-full md:hidden">
        <DialogTitle className="flex h-11 items-center font-bold">Menu</DialogTitle>
        <DialogDescription className="sr-only">Pages on this site</DialogDescription>
        <nav aria-label="Menu">
          <ul className="divide-y border-y">
            {items.map((item) => (
              <li key={item.href}>
                <DialogClose asChild>
                  <Link href={item.href} className="flex min-h-14 items-center font-heading text-xl font-semibold">
                    {item.label}
                  </Link>
                </DialogClose>
              </li>
            ))}
          </ul>
        </nav>
      </DialogContent>
    </Dialog>
  );
}
