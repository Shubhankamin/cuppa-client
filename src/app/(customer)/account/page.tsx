import { ChevronRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { AccountEmail } from "@/components/account/account-email";
import { PhoneVerification } from "@/components/account/phone-verification";
import { Profile } from "@/components/account/profile-form";
import { InstallApp } from "@/components/install/install-app";
import { SignOutButton } from "@/components/auth/sign-out-button";

export const metadata: Metadata = { title: "Account" };

const links = [
  ["/history", "Your coffees"],
  ["/payments", "Payments and refunds"],
  ["/notifications", "Notifications"],
  ["/account/notifications", "Notification settings"],
  ["/account/security", "Password and security"],
  ["/faq", "Questions and answers"],
] as const;

export default function AccountPage() {
  return (
    <>
      <h1 className="text-3xl font-bold tracking-tight">Account</h1>
      <AccountEmail />
      <div className="mt-8 grid gap-12 md:grid-cols-2 md:gap-16">
        <div className="space-y-10">
          <section aria-labelledby="profile">
            <h2 id="profile" className="mb-4 text-lg font-semibold">
              Your details
            </h2>
            <Profile />
          </section>
          <section aria-labelledby="phone">
            <h2 id="phone" className="mb-4 text-lg font-semibold">
              Mobile number
            </h2>
            <PhoneVerification />
          </section>
        </div>
        <nav aria-label="Account" className="max-md:order-first">
          <ul className="divide-y border-y">
            {links.map(([href, label]) => (
              <li key={href}>
                <Link href={href} className="flex min-h-14 items-center justify-between gap-4 hover:underline">
                  {label}
                  <ChevronRight aria-hidden className="size-5 text-coffee" />
                </Link>
              </li>
            ))}
          </ul>
          <InstallApp />
          <div className="mt-6">
            <SignOutButton />
          </div>
        </nav>
      </div>
    </>
  );
}
