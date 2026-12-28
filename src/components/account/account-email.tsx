"use client";

import { useSession } from "@/hooks/use-session";

export function AccountEmail() {
  const { user } = useSession();
  if (!user) return null;
  return (
    <p className="mt-2 text-muted-foreground">
      <span className="break-all">{user.email}</span>
      {", "}
      {user.emailVerifiedAt ? "confirmed" : "not confirmed yet"}
    </p>
  );
}
