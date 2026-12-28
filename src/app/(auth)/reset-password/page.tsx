import type { Metadata } from "next";
import { ResetPasswordForm } from "@/components/auth/reset-password-form";

// The address holds a one-time secret until the page has read it.
export const metadata: Metadata = {
  title: "Choose a new password",
  robots: { index: false },
  referrer: "no-referrer",
};

export default function ResetPasswordPage() {
  return <ResetPasswordForm />;
}
