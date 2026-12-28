"use client";

import { useLayoutEffect } from "react";
import type { FieldValues, UseFormReturn } from "react-hook-form";

/**
 * Empties a form when its page is hidden. Next.js keeps recent pages alive after navigation,
 * so without this a typed password would stay in the page after signing in.
 */
export function useClearOnHide<T extends FieldValues>({ reset }: UseFormReturn<T>): void {
  useLayoutEffect(() => () => reset(), [reset]);
}
