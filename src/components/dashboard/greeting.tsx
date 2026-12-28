"use client";

import { useSession } from "@/hooks/use-session";

export function Greeting() {
  const { user } = useSession();
  const name = user?.profile?.displayName ?? user?.profile?.fullName.split(" ")[0];
  return <h1 className="text-3xl font-bold tracking-tight">{name ? `Hello, ${name}` : "Hello"}</h1>;
}
