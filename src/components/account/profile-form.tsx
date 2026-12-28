"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { ErrorState } from "@/components/feedback/error-state";
import { LoadingList } from "@/components/feedback/loading-list";
import { FormError } from "@/components/forms/form-error";
import { FormField } from "@/components/forms/form-field";
import { SubmitButton } from "@/components/forms/submit-button";
import { showFormError } from "@/lib/api/form-errors";
import { session } from "@/lib/auth";
import { customerApi } from "@/lib/customer-api";
import { queryKeys } from "@/lib/query/keys";
import { profileSchema, type ProfileValues } from "@/schemas/account";
import type { Account } from "@/types/api";

export function Profile() {
  const account = useQuery({
    queryKey: queryKeys.account.all,
    queryFn: ({ signal }) => customerApi.getAccount(signal),
  });
  if (account.isPending) return <LoadingList rows={2} label="Loading your details" />;
  if (account.isError) return <ErrorState error={account.error} onRetry={() => void account.refetch()} />;
  return <ProfileForm account={account.data} />;
}

const toValues = ({ profile }: Account): ProfileValues => ({
  fullName: profile?.fullName ?? "",
  displayName: profile?.displayName ?? "",
  dateOfBirth: profile?.dateOfBirth ?? "",
});

function ProfileForm({ account }: { account: Account }) {
  const queryClient = useQueryClient();
  const form = useForm<ProfileValues>({ resolver: zodResolver(profileSchema), defaultValues: toValues(account) });
  const { errors, isSubmitting } = form.formState;

  const submit = form.handleSubmit(async ({ fullName, displayName, dateOfBirth }) => {
    try {
      const updated = await customerApi.updateProfile({
        fullName,
        displayName: displayName || null,
        dateOfBirth: dateOfBirth || null,
      });
      queryClient.setQueryData(queryKeys.account.all, updated);
      form.reset(toValues(updated));
      toast.success("Saved");
      // The greeting uses the name in the session.
      session.reloadUser().catch(() => {});
    } catch (error) {
      showFormError(form, error);
    }
  });

  return (
    <form method="post" onSubmit={submit} noValidate className="space-y-5">
      <FormError message={errors.root?.message} />
      <FormField label="Full name" autoComplete="name" error={errors.fullName?.message} {...form.register("fullName")} />
      <FormField
        label="What should we call you?"
        autoComplete="nickname"
        hint="Optional. Baristas see this name when they scan your code."
        error={errors.displayName?.message}
        {...form.register("displayName")}
      />
      <FormField
        label="Date of birth"
        type="date"
        autoComplete="bday"
        hint="Optional."
        error={errors.dateOfBirth?.message}
        {...form.register("dateOfBirth")}
      />
      <SubmitButton pending={isSubmitting}>Save</SubmitButton>
    </form>
  );
}
