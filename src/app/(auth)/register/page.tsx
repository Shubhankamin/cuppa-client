import type { Metadata } from "next";
import { AuthHeading } from "@/components/auth/auth-heading";
import { AuthLink } from "@/components/auth/auth-link";
import { GuestOnly } from "@/components/auth/guest-only";
import { RegisterForm } from "@/components/auth/register-form";

export const metadata: Metadata = {
  title: "Create your account",
  description: "Join Cuppa: one coffee membership for independent cafés.",
};

export default function RegisterPage() {
  return (
    <GuestOnly>
      <AuthHeading title="Create your account">
        Already a member? <AuthLink href="/login">Log in</AuthLink>
      </AuthHeading>
      <RegisterForm />
    </GuestOnly>
  );
}
