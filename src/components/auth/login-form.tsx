"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { FormError } from "@/components/forms/form-error";
import { FormField } from "@/components/forms/form-field";
import { SubmitButton } from "@/components/forms/submit-button";
import { useClearOnHide } from "@/hooks/use-clear-on-hide";
import { isApiError } from "@/lib/api/errors";
import { showFormError } from "@/lib/api/form-errors";
import { session } from "@/lib/auth";
import { loginSchema, type LoginValues } from "@/schemas/auth";

export function LoginForm() {
  const form = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });
  const { errors, isSubmitting } = form.formState;
  useClearOnHide(form);

  // GuestOnly moves on as soon as the session is signed in.
  const submit = form.handleSubmit(async (values) => {
    try {
      await session.login(values);
    } catch (error) {
      if (isApiError(error, "UNAUTHORIZED")) {
        form.setError("root", { message: "That email or password isn't right." });
      } else {
        showFormError(form, error);
      }
    }
  });

  return (
    <form method="post" onSubmit={submit} noValidate className="space-y-5">
      <FormError message={errors.root?.message} />
      <FormField
        label="Email"
        type="email"
        autoComplete="email"
        error={errors.email?.message}
        {...form.register("email")}
      />
      <FormField
        label="Password"
        type="password"
        autoComplete="current-password"
        error={errors.password?.message}
        {...form.register("password")}
      />
      <Link href="/forgot-password" className="inline-flex min-h-11 items-center text-sm underline underline-offset-4">
        Forgot your password?
      </Link>
      <SubmitButton pending={isSubmitting}>Log in</SubmitButton>
    </form>
  );
}
