"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Bell } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
import { ExpandableRow } from "@/components/expandable-row";
import { EmptyState } from "@/components/feedback/empty-state";
import { PagedList } from "@/components/paged-list";
import { Button } from "@/components/ui/button";
import type { ApiResponse } from "@/lib/api/client";
import { getErrorMessage } from "@/lib/api/errors";
import { customerApi } from "@/lib/customer-api";
import { formatDateTime } from "@/lib/formatters/date";
import { queryKeys } from "@/lib/query/keys";
import type { AppNotification, NotificationCategory } from "@/types/api";

const links: Partial<Record<NotificationCategory, { href: string; label: string }>> = {
  MEMBERSHIP: { href: "/membership", label: "See your membership" },
  PAYMENT: { href: "/payments", label: "See your payments" },
  REDEMPTION: { href: "/history", label: "See your coffees" },
  ACCOUNT: { href: "/account/security", label: "Password and security" },
};

export function Inbox() {
  const queryClient = useQueryClient();
  const [unreadOnly, setUnreadOnly] = useState(false);

  const markRead = useMutation({
    mutationFn: customerApi.markNotificationRead,
    onSuccess: (updated) => {
      // Changed in place: loading "Unread" again would take the message away while it is being read.
      queryClient.setQueriesData<ApiResponse<AppNotification[]>>(
        { queryKey: [...queryKeys.notifications.all, "list"] },
        (list) => list && { ...list, data: list.data.map((item) => (item.id === updated.id ? updated : item)) },
      );
      void queryClient.invalidateQueries({ queryKey: queryKeys.notifications.unreadCount });
    },
  });
  const markAll = useMutation({
    mutationFn: customerApi.markAllNotificationsRead,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.notifications.all }),
    onError: (error) => toast.error("We couldn't mark them as read", { description: getErrorMessage(error) }),
  });

  return (
    <>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div role="group" aria-label="Show" className="flex gap-2">
          <Button variant={unreadOnly ? "outline" : "default"} aria-pressed={!unreadOnly} onClick={() => setUnreadOnly(false)}>
            All
          </Button>
          <Button variant={unreadOnly ? "default" : "outline"} aria-pressed={unreadOnly} onClick={() => setUnreadOnly(true)}>
            Unread
          </Button>
        </div>
        <Button variant="ghost" disabled={markAll.isPending} onClick={() => markAll.mutate()}>
          Mark all as read
        </Button>
      </div>
      <PagedList<AppNotification>
        // A new list starts at its first page.
        key={String(unreadOnly)}
        label="Notifications"
        queryKey={({ page }) => queryKeys.notifications.list({ page, unread: unreadOnly })}
        load={({ page }, signal) => customerApi.listNotifications({ page, unread: unreadOnly }, signal)}
        empty={
          <EmptyState
            icon={Bell}
            title={unreadOnly ? "You're all caught up" : "Nothing here yet"}
            description={unreadOnly ? undefined : "We'll tell you about your membership, payments and coffees."}
          />
        }
      >
        {(item) => {
          const link = links[item.category];
          return (
            <ExpandableRow
              title={
                <>
                  {!item.readAt && (
                    <span className="mr-2 inline-block size-2 rounded-full bg-destructive align-middle">
                      <span className="sr-only">Unread</span>
                    </span>
                  )}
                  <span className={item.readAt ? "font-normal" : "font-semibold"}>{item.title}</span>
                </>
              }
              detail={formatDateTime(item.createdAt)}
              onOpen={() => !item.readAt && markRead.mutate(item.id)}
            >
              <p className="max-w-prose text-base">{item.body}</p>
              {link && (
                <Link href={link.href} className="mt-2 inline-flex min-h-11 items-center underline underline-offset-4">
                  {link.label}
                </Link>
              )}
            </ExpandableRow>
          );
        }}
      </PagedList>
    </>
  );
}
