import type { Metadata } from "next";
import { ChangePasswordForm } from "@/components/account/change-password-form";
import { SignOutButton } from "@/components/auth/sign-out-button";

export const metadata: Metadata = { title: "Password and security" };

export default function SecurityPage() {
  return (
    <div className="max-w-md">
      <h1 className="mb-8 text-3xl font-bold tracking-tight">Password and security</h1>
      <section aria-labelledby="change-password">
        <h2 id="change-password" className="mb-4 text-lg font-semibold">
          Change password
        </h2>
        <ChangePasswordForm />
      </section>
      <section aria-labelledby="devices" className="mt-12 border-t pt-8">
        <h2 id="devices" className="text-lg font-semibold">
          Your devices
        </h2>
        <p className="mt-1 mb-4 text-sm text-muted-foreground">
          Lost a phone, or used a shared computer? Log out everywhere, including here. Other devices can take up to 15
          minutes.
        </p>
        <SignOutButton everywhere>Log out of all devices</SignOutButton>
      </section>
    </div>
  );
}
