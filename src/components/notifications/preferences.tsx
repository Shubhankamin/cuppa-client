"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { ErrorState } from "@/components/feedback/error-state";
import { LoadingList } from "@/components/feedback/loading-list";
import { getErrorMessage } from "@/lib/api/errors";
import { customerApi } from "@/lib/customer-api";
import { queryKeys } from "@/lib/query/keys";
import type { NotificationCategory, NotificationPreference } from "@/types/api";

/** SETTLEMENT is left out: it is for café owners. */
const categories: { category: NotificationCategory; title: string; body: string }[] = [
  { category: "MEMBERSHIP", title: "Membership", body: "When a membership starts, is about to end or has ended." },
  { category: "REDEMPTION", title: "Coffees", body: "When a drink is redeemed or returned." },
  { category: "MARKETING", title: "News and offers", body: "Occasional news from Cuppa." },
  { category: "PAYMENT", title: "Payments", body: "Payments and refunds. Always on." },
  { category: "ACCOUNT", title: "Account", body: "Security, such as a changed password. Always on." },
];
const channels = [
  ["IN_APP", "In the app"],
  ["EMAIL", "Email"],
] as const;

export function Preferences() {
  const queryClient = useQueryClient();
  /** What the customer just chose, shown at once and dropped if saving fails. */
  const [chosen, setChosen] = useState<Record<string, boolean>>({});
  const preferences = useQuery({
    queryKey: queryKeys.notifications.preferences,
    queryFn: ({ signal }) => customerApi.getNotificationPreferences(signal),
  });
  const save = useMutation({
    mutationFn: (change: NotificationPreference) =>
      customerApi.updateNotificationPreferences([
        { category: change.category, channel: change.channel, enabled: change.enabled },
      ]),
    // One after another, so an earlier answer cannot undo a later change.
    scope: { id: "notification-preferences" },
    onSuccess: (all) => queryClient.setQueryData(queryKeys.notifications.preferences, all),
    onError: (error) => {
      setChosen({});
      toast.error("We couldn't save that", { description: getErrorMessage(error) });
    },
  });

  if (preferences.isPending) return <LoadingList label="Loading settings" />;
  if (preferences.isError) return <ErrorState error={preferences.error} onRetry={() => void preferences.refetch()} />;

  return (
    <div className="divide-y border-y">
      {categories.map(({ category, title, body }) => (
        <fieldset key={category} className="py-5">
          <legend className="float-left w-full font-semibold">{title}</legend>
          <p className="clear-both pt-1 text-sm text-muted-foreground">{body}</p>
          <div className="mt-2 flex gap-8">
            {channels.map(([channel, label]) => {
              const saved = preferences.data.find((item) => item.category === category && item.channel === channel);
              if (!saved) return null;
              const key = `${category}.${channel}`;
              return (
                <label key={channel} className="flex min-h-11 cursor-pointer items-center gap-2 text-sm has-disabled:cursor-default">
                  <input
                    type="checkbox"
                    className="size-5 accent-espresso"
                    checked={chosen[key] ?? saved.enabled}
                    disabled={saved.locked}
                    onChange={(event) => {
                      const enabled = event.target.checked;
                      setChosen((all) => ({ ...all, [key]: enabled }));
                      save.mutate({ ...saved, enabled });
                    }}
                  />
                  {label}
                </label>
              );
            })}
          </div>
        </fieldset>
      ))}
    </div>
  );
}
