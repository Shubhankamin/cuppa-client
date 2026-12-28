"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { FormError } from "@/components/forms/form-error";
import { FormField } from "@/components/forms/form-field";
import { SubmitButton } from "@/components/forms/submit-button";
import { useClearOnHide } from "@/hooks/use-clear-on-hide";
import { isApiError } from "@/lib/api/errors";
import { showFormError } from "@/lib/api/form-errors";
import { session } from "@/lib/auth";
import { registerSchema, type RegisterValues } from "@/schemas/auth";

export function RegisterForm() {
  const form = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: { fullName: "", email: "", password: "" },
  });
  const { errors, isSubmitting } = form.formState;
  useClearOnHide(form);

  const submit = form.handleSubmit(async (values) => {
    try {
      await session.register(values);
    } catch (error) {
      if (isApiError(error, "CONFLICT")) {
        // The API's message also mentions a phone number, which this form does not ask for.
        form.setError(
          "email",
          { message: "An account with this email already exists. Log in instead." },
          { shouldFocus: true },
        );
      } else {
        showFormError(form, error);
      }
    }
  });

  return (
    <form method="post" onSubmit={submit} noValidate className="space-y-5">
      <FormError message={errors.root?.message} />
      <FormField
        label="Full name"
        autoComplete="name"
        error={errors.fullName?.message}
        {...form.register("fullName")}
      />
      <FormField
        label="Email"
        type="email"
        autoComplete="email"
        hint="We'll send a link to confirm it."
        error={errors.email?.message}
        {...form.register("email")}
      />
      <FormField
        label="Password"
        type="password"
        autoComplete="new-password"
        hint="At least 8 characters."
        error={errors.password?.message}
        {...form.register("password")}
      />
      <SubmitButton pending={isSubmitting}>Create account</SubmitButton>
    </form>
  );
}
