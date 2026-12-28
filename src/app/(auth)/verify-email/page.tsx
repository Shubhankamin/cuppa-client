import type { Metadata } from "next";
import { VerifyEmail } from "@/components/auth/verify-email";

// The address holds a one-time secret until the page has read it.
export const metadata: Metadata = {
  title: "Confirm your email",
  robots: { index: false },
  referrer: "no-referrer",
};

export default function VerifyEmailPage() {
  return <VerifyEmail />;
}
