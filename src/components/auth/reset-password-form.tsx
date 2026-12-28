"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { AuthHeading } from "@/components/auth/auth-heading";
import { LoadingList } from "@/components/feedback/loading-list";
import { FormError } from "@/components/forms/form-error";
import { FormField } from "@/components/forms/form-field";
import { SubmitButton } from "@/components/forms/submit-button";
import { Button } from "@/components/ui/button";
import { useClearOnHide } from "@/hooks/use-clear-on-hide";
import { useLinkToken } from "@/hooks/use-link-token";
import { publicApi } from "@/lib/api";
import { isBadLinkError } from "@/lib/auth/link-errors";
import { showFormError } from "@/lib/api/form-errors";
import { session } from "@/lib/auth";
import { resetPasswordSchema, type ResetPasswordValues } from "@/schemas/auth";

export function ResetPasswordForm() {
  const token = useLinkToken();
  const [result, setResult] = useState<"done" | "bad-link">();
  const form = useForm<ResetPasswordValues>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { newPassword: "" },
  });
  const { errors, isSubmitting } = form.formState;
  useClearOnHide(form);

  const submit = form.handleSubmit(async ({ newPassword }) => {
    try {
      await publicApi.request("/auth/password/reset", { method: "POST", body: { token, newPassword } });
      // The API has just ended every session, including one in this browser.
      session.discard();
      setResult("done");
    } catch (error) {
      if (isBadLinkError(error)) setResult("bad-link");
      else showFormError(form, error);
    }
  });

  if (token === undefined) return <LoadingList rows={2} />;

  if (result === "done") {
    return (
      <div role="status">
        <AuthHeading title="Password changed">
          You&apos;ve been logged out on all your devices. Log in with your new password.
        </AuthHeading>
        <Button asChild size="lg" className="w-full">
          <Link href="/login">Log in</Link>
        </Button>
      </div>
    );
  }

  if (token === null || result === "bad-link") {
    return (
      <div role="alert">
        <AuthHeading title="This link doesn't work">
          It may have expired, been used already, or been replaced by a newer one.
        </AuthHeading>
        <Button asChild size="lg" className="w-full">
          <Link href="/forgot-password">Get a new link</Link>
        </Button>
      </div>
    );
  }

  return (
    <>
      <AuthHeading title="Choose a new password">This logs you out on all your devices.</AuthHeading>
      <form method="post" onSubmit={submit} noValidate className="space-y-5">
        <FormError message={errors.root?.message} />
        <FormField
          label="New password"
          type="password"
          autoComplete="new-password"
          hint="At least 8 characters."
          error={errors.newPassword?.message}
          {...form.register("newPassword")}
        />
        <SubmitButton pending={isSubmitting}>Save password</SubmitButton>
      </form>
    </>
  );
}
