"use client";

import { useSession } from "@/hooks/use-session";

export function AccountSummary() {
  const { user } = useSession();
  if (!user) return null;
  return (
    <dl className="divide-y border-y text-sm">
      <Row label="Name">{user.profile?.fullName ?? "Not set"}</Row>
      <Row label="Email">
        <span className="break-all">{user.email}</span>
        <span className={user.emailVerifiedAt ? "text-success" : "text-muted-foreground"}>
          {user.emailVerifiedAt ? "Confirmed" : "Not confirmed yet"}
        </span>
      </Row>
    </dl>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1 py-4 sm:flex-row sm:gap-8">
      <dt className="w-24 shrink-0 text-muted-foreground">{label}</dt>
      <dd className="flex flex-col gap-1">{children}</dd>
    </div>
  );
}
