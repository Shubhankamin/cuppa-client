import { Skeleton } from "@/components/ui/skeleton";

export function CafeGridSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div role="status" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      <span className="sr-only">Loading cafés</span>
      {Array.from({ length: count }, (_, index) => (
        <Skeleton key={index} className="h-56" />
      ))}
    </div>
  );
}
