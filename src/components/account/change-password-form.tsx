"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { FormError } from "@/components/forms/form-error";
import { FormField } from "@/components/forms/form-field";
import { SubmitButton } from "@/components/forms/submit-button";
import { useClearOnHide } from "@/hooks/use-clear-on-hide";
import { isApiError } from "@/lib/api/errors";
import { showFormError } from "@/lib/api/form-errors";
import { session } from "@/lib/auth";
import { changePasswordSchema, type ChangePasswordValues } from "@/schemas/auth";

export function ChangePasswordForm() {
  const form = useForm<ChangePasswordValues>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: { currentPassword: "", newPassword: "" },
  });
  const { errors, isSubmitting } = form.formState;
  useClearOnHide(form);

  const submit = form.handleSubmit(async (values) => {
    try {
      await session.request("/auth/change-password", { method: "POST", body: values, retryUnauthorized: false });
      form.reset();
      toast.success("Password changed", { description: "Your other devices have been logged out." });
    } catch (error) {
      // The same code as an expired token, but the session is refreshed before it can expire.
      if (isApiError(error, "UNAUTHORIZED") && session.getState().status === "signed-in") {
        form.setError("currentPassword", { message: "That isn't your current password" }, { shouldFocus: true });
      } else {
        showFormError(form, error);
      }
    }
  });

  return (
    <form method="post" onSubmit={submit} noValidate className="space-y-5">
      <FormError message={errors.root?.message} />
      <FormField
        label="Current password"
        type="password"
        autoComplete="current-password"
        error={errors.currentPassword?.message}
        {...form.register("currentPassword")}
      />
      <FormField
        label="New password"
        type="password"
        autoComplete="new-password"
        hint="At least 8 characters."
        error={errors.newPassword?.message}
        {...form.register("newPassword")}
      />
      <SubmitButton pending={isSubmitting}>Change password</SubmitButton>
    </form>
  );
}
