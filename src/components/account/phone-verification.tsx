"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { FormError } from "@/components/forms/form-error";
import { FormField } from "@/components/forms/form-field";
import { SubmitButton } from "@/components/forms/submit-button";
import { Button } from "@/components/ui/button";
import { useCountdown } from "@/hooks/use-countdown";
import { useSession } from "@/hooks/use-session";
import { getErrorMessage, isApiError } from "@/lib/api/errors";
import { showFormError } from "@/lib/api/form-errors";
import { session } from "@/lib/auth";
import { customerApi } from "@/lib/customer-api";
import { queryKeys } from "@/lib/query/keys";
import { phoneCodeSchema, type PhoneCodeValues, phoneSchema, type PhoneValues } from "@/schemas/account";

/** Seconds to wait before another code, if the API asked for a pause. */
function waitFrom(error: unknown): number | null {
  if (!isApiError(error, "TRY_AGAIN_LATER")) return null;
  return Number(error.errors[0]?.message) || 60;
}

export function PhoneVerification() {
  const { user } = useSession();
  const [editing, setEditing] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const wait = useCountdown();
  if (!user) return null;

  if (!editing) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p>{user.phone ?? "No number added"}</p>
          <p className="text-sm text-muted-foreground">
            {user.phone ? (user.phoneVerifiedAt ? "Confirmed" : "Not confirmed yet") : "Optional."}
          </p>
        </div>
        <Button variant="outline" onClick={() => setEditing(true)}>
          {user.phone ? (user.phoneVerifiedAt ? "Change number" : "Confirm number") : "Add number"}
        </Button>
      </div>
    );
  }
  const close = () => {
    setEditing(false);
    setSentTo(null);
  };
  return sentTo ? (
    <CodeForm phone={sentTo} wait={wait} onDone={close} onChangeNumber={() => setSentTo(null)} />
  ) : (
    <NumberForm initial={user.phone ?? ""} wait={wait} onSent={setSentTo} onCancel={close} />
  );
}

type Wait = ReturnType<typeof useCountdown>;

function NumberForm({
  initial,
  wait,
  onSent,
  onCancel,
}: {
  initial: string;
  wait: Wait;
  onSent: (phone: string) => void;
  onCancel: () => void;
}) {
  const form = useForm<PhoneValues>({ resolver: zodResolver(phoneSchema), defaultValues: { phone: initial } });
  const { errors, isSubmitting } = form.formState;
  const submit = form.handleSubmit(async ({ phone }) => {
    try {
      const sent = await customerApi.sendPhoneCode(phone);
      wait.start(sent.resendAfterSeconds);
      onSent(sent.phone);
    } catch (error) {
      const seconds = waitFrom(error);
      if (seconds) wait.start(seconds);
      showFormError(form, error);
    }
  });
  return (
    <form method="post" onSubmit={submit} noValidate className="space-y-4">
      <FormError message={errors.root?.message} />
      <FormField
        label="Mobile number"
        type="tel"
        autoComplete="tel"
        hint="We'll text you a code."
        error={errors.phone?.message}
        {...form.register("phone")}
      />
      <SubmitButton pending={isSubmitting} disabled={isSubmitting || wait.secondsLeft > 0}>
        {wait.secondsLeft > 0 ? `Send code in ${wait.secondsLeft}s` : "Send code"}
      </SubmitButton>
      <Button type="button" variant="ghost" className="w-full" onClick={onCancel}>
        Cancel
      </Button>
    </form>
  );
}

function CodeForm({
  phone,
  wait,
  onDone,
  onChangeNumber,
}: {
  phone: string;
  wait: Wait;
  onDone: () => void;
  onChangeNumber: () => void;
}) {
  const queryClient = useQueryClient();
  const form = useForm<PhoneCodeValues>({ resolver: zodResolver(phoneCodeSchema), defaultValues: { code: "" } });
  const { errors, isSubmitting } = form.formState;

  const submit = form.handleSubmit(async ({ code }) => {
    try {
      await customerApi.verifyPhone(code);
      void queryClient.invalidateQueries({ queryKey: queryKeys.account.all });
      await session.reloadUser().catch(() => {});
      toast.success("Number confirmed");
      onDone();
    } catch (error) {
      if (isApiError(error, "INVALID_CODE")) {
        const left = Number(error.errors[0]?.message);
        const message = left > 0 ? `That code isn't right. ${left} ${left === 1 ? "try" : "tries"} left.` : "That code isn't right.";
        form.setError("code", { message }, { shouldFocus: true });
      } else showFormError(form, error);
    }
  });

  async function resend() {
    try {
      const sent = await customerApi.sendPhoneCode(phone);
      form.reset();
      wait.start(sent.resendAfterSeconds);
      toast.success("Code sent");
    } catch (error) {
      const seconds = waitFrom(error);
      if (seconds) wait.start(seconds);
      else toast.error("We couldn't send the code", { description: getErrorMessage(error) });
    }
  }

  return (
    <form method="post" onSubmit={submit} noValidate className="space-y-4">
      <FormError message={errors.root?.message} />
      <FormField
        label="Code"
        inputMode="numeric"
        autoComplete="one-time-code"
        maxLength={6}
        hint={`Sent to ${phone}. It works for 10 minutes.`}
        error={errors.code?.message}
        {...form.register("code")}
      />
      <SubmitButton pending={isSubmitting}>Confirm number</SubmitButton>
      <div className="flex flex-wrap justify-between gap-2">
        <Button type="button" variant="ghost" disabled={wait.secondsLeft > 0} onClick={() => void resend()}>
          {wait.secondsLeft > 0 ? `Send again in ${wait.secondsLeft}s` : "Send again"}
        </Button>
        <Button type="button" variant="ghost" onClick={onChangeNumber}>
          Use another number
        </Button>
      </div>
    </form>
  );
}
