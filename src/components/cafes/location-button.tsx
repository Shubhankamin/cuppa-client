import { LocateFixed, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { LocationProblem } from "@/hooks/use-current-location";

/** The browser asks for permission only after this is pressed. */
export function LocationButton({
  isNear,
  isLocating,
  onLocate,
}: {
  isNear: boolean;
  isLocating: boolean;
  onLocate: () => void;
}) {
  const Icon = isNear ? RefreshCw : LocateFixed;
  return (
    <Button
      type="button"
      variant="outline"
      className="h-11"
      // Not `disabled`, which would drop keyboard focus.
      aria-disabled={isLocating}
      onClick={() => !isLocating && onLocate()}
    >
      <Icon aria-hidden />
      <span aria-live="polite">
        {isLocating ? "Finding you…" : isNear ? "Refresh my location" : "Use my location"}
      </span>
    </Button>
  );
}

const PROBLEMS: Record<LocationProblem, string> = {
  denied: "Your browser is blocking your location. You can allow it in the browser's settings for this site.",
  unavailable: "We couldn't find your location.",
  timeout: "Finding your location took too long.",
  unsupported: "This browser can't share your location.",
};

export function LocationProblemNote({ problem, isNear }: { problem: LocationProblem; isNear: boolean }) {
  return (
    <p role="alert" className="mt-4 rounded-lg border bg-card px-4 py-3 text-sm">
      {PROBLEMS[problem]}{" "}
      {isNear ? "Distances are from where you were before." : "You can still search, or choose an area."}
    </p>
  );
}
