"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { AuthHeading } from "@/components/auth/auth-heading";
import { FormError } from "@/components/forms/form-error";
import { FormField } from "@/components/forms/form-field";
import { SubmitButton } from "@/components/forms/submit-button";
import { Button } from "@/components/ui/button";
import { publicApi } from "@/lib/api";
import { showFormError } from "@/lib/api/form-errors";
import { forgotPasswordSchema, type ForgotPasswordValues } from "@/schemas/auth";

export function ForgotPasswordForm() {
  const [sentTo, setSentTo] = useState<string>();
  const form = useForm<ForgotPasswordValues>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: "" },
  });
  const { errors, isSubmitting } = form.formState;

  const submit = form.handleSubmit(async ({ email }) => {
    try {
      await publicApi.request("/auth/password/forgot", { method: "POST", body: { email } });
      setSentTo(email);
    } catch (error) {
      showFormError(form, error);
    }
  });

  if (sentTo) {
    // The API answers the same for every email, so this must not say whether an account exists.
    return (
      <div role="status">
        <AuthHeading title="Check your email">
          If {sentTo} has a Cuppa account, a link to choose a new password is on its way. It works once, for 30 minutes.
        </AuthHeading>
        <Button variant="outline" onClick={() => setSentTo(undefined)}>
          Use another email or send again
        </Button>
      </div>
    );
  }

  return (
    <>
      <AuthHeading title="Forgot your password?">
        Enter your email and we&apos;ll send you a link to choose a new one.
      </AuthHeading>
      <form method="post" onSubmit={submit} noValidate className="space-y-5">
        <FormError message={errors.root?.message} />
        <FormField
          label="Email"
          type="email"
          autoComplete="email"
          error={errors.email?.message}
          {...form.register("email")}
        />
        <SubmitButton pending={isSubmitting}>Send link</SubmitButton>
      </form>
    </>
  );
}
