import type { FieldValues, Path, UseFormReturn } from "react-hook-form";
import { getErrorMessage, isApiError } from "./errors";

/**
 * Shows a failed submit on the form: validation errors next to their fields, and anything
 * else (or a field this form does not have) as an error about the whole form.
 */
export function showFormError<T extends FieldValues>(form: UseFormReturn<T>, error: unknown): void {
  const known = Object.entries(isApiError(error, "VALIDATION_ERROR") ? error.fieldErrors : {}).filter(
    ([field]) => field in form.getValues(),
  );
  if (known.length === 0) {
    const reference = isApiError(error) && error.isUnexpected && error.requestId;
    const message = getErrorMessage(error);
    form.setError("root", { message: reference ? `${message} Reference: ${reference}` : message });
    return;
  }
  known.forEach(([field, message], index) => {
    form.setError(field as Path<T>, { message }, { shouldFocus: index === 0 });
  });
}
