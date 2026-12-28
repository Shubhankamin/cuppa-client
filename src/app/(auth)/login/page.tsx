import type { Metadata } from "next";
import { AuthHeading } from "@/components/auth/auth-heading";
import { AuthLink } from "@/components/auth/auth-link";
import { GuestOnly } from "@/components/auth/guest-only";
import { LoginForm } from "@/components/auth/login-form";

export const metadata: Metadata = { title: "Log in", description: "Log in to your Cuppa membership." };

export default function LoginPage() {
  return (
    <GuestOnly>
      <AuthHeading title="Welcome back">
        New to Cuppa? <AuthLink href="/register">Create an account</AuthLink>
      </AuthHeading>
      <LoginForm />
    </GuestOnly>
  );
}
