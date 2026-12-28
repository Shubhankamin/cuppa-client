import type { Metadata } from "next";
import { Preferences } from "@/components/notifications/preferences";

export const metadata: Metadata = { title: "Notification settings" };

export default function NotificationSettingsPage() {
  return (
    <div className="max-w-2xl">
      <h1 className="mb-8 text-3xl font-bold tracking-tight">Notification settings</h1>
      <Preferences />
    </div>
  );
}
