import { Alert, AlertDescription } from "@/components/ui/alert";

/** An error about the whole form. Announced to screen readers when it appears. */
export function FormError({ message }: { message: string | undefined }) {
  if (!message) return null;
  return (
    <Alert variant="destructive" className="border-destructive/40 px-4 py-3">
      <AlertDescription>{message}</AlertDescription>
    </Alert>
  );
}
