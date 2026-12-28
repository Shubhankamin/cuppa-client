"use client";

import { Download } from "lucide-react";
import { useSyncExternalStore } from "react";
import { Button } from "@/components/ui/button";
import { installStore, promptInstall } from "@/lib/install";

/** Offers to put Cuppa on the home screen, where the browser allows it. */
export function InstallApp() {
  const option = useSyncExternalStore(installStore.subscribe, installStore.get, () => "unavailable" as const);
  if (option === "installed" || option === "unavailable") return null;
  return (
    <section aria-labelledby="install" className="mt-8 rounded-lg border bg-card p-5">
      <h2 id="install" className="font-semibold">
        Get the app
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">
        {option === "ios"
          ? "Tap your browser's Share button, then “Add to Home Screen”."
          : "Put Cuppa on your home screen, so your code is a tap away."}
      </p>
      {option === "prompt" && (
        <Button className="mt-4" onClick={() => void promptInstall()}>
          <Download aria-hidden /> Install Cuppa
        </Button>
      )}
    </section>
  );
}
