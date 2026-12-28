import type { Metadata } from "next";
import { Inbox } from "@/components/notifications/inbox";

export const metadata: Metadata = { title: "Notifications" };

export default function NotificationsPage() {
  return (
    <div className="max-w-2xl">
      <h1 className="mb-8 text-3xl font-bold tracking-tight">Notifications</h1>
      <Inbox />
    </div>
  );
}
