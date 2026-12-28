"use client";

import { useQuery } from "@tanstack/react-query";
import { Bell } from "lucide-react";
import Link from "next/link";
import { useSession } from "@/hooks/use-session";
import { customerApi } from "@/lib/customer-api";
import { queryKeys } from "@/lib/query/keys";

export function NotificationBell() {
  const signedIn = useSession().status === "signed-in";
  const { data: unread = 0 } = useQuery({
    queryKey: queryKeys.notifications.unreadCount,
    queryFn: ({ signal }) => customerApi.getUnreadCount(signal),
    enabled: signedIn,
    refetchInterval: 60_000,
  });
  if (!signedIn) return null;
  return (
    <Link
      href="/notifications"
      aria-label={unread > 0 ? `Notifications, ${unread} unread` : "Notifications"}
      className="relative inline-flex size-11 items-center justify-center rounded-lg hover:bg-muted"
    >
      <Bell aria-hidden className="size-5" />
      {unread > 0 && (
        <span
          aria-hidden
          className="absolute top-1 right-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-destructive px-1 text-xs font-semibold text-milk"
        >
          {unread > 99 ? "99+" : unread}
        </span>
      )}
    </Link>
  );
}
