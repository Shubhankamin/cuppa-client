import { Coffee, Home, type LucideIcon, Ticket, User } from "lucide-react";

export interface NavItem {
  href: `/${string}`;
  label: string;
}

export const publicNav: NavItem[] = [
  { href: "/cafes", label: "Cafés" },
  { href: "/plans", label: "Membership" },
  { href: "/how-it-works", label: "How it works" },
];

export const footerNav: { title: string; items: NavItem[] }[] = [
  { title: "Explore", items: publicNav },
  {
    title: "Cuppa",
    items: [
      { href: "/about", label: "About" },
      { href: "/faq", label: "FAQ" },
      { href: "/refund-policy", label: "Refund policy" },
    ],
  },
];

export const customerNav: (NavItem & { icon: LucideIcon })[] = [
  { href: "/home", label: "Home", icon: Home },
  { href: "/cafes", label: "Explore", icon: Coffee },
  { href: "/membership", label: "Membership", icon: Ticket },
  { href: "/account", label: "Account", icon: User },
];

/** True on the item's own page and the pages under it, but not on "/membership-x" for "/membership". */
export function isActivePath(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}
