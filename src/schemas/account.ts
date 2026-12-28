import { z } from "zod";

// These mirror the API's rules so mistakes show while typing. The API still decides.
export const refundSchema = z.object({
  reason: z.string().trim().min(3, "Tell us a little more").max(500, "Use at most 500 characters"),
});

export const profileSchema = z.object({
  fullName: z.string().trim().min(1, "Enter your name").max(120, "Use at most 120 characters"),
  displayName: z.string().trim().max(60, "Use at most 60 characters"),
  dateOfBirth: z.string(),
});

/** Accepts "98765 43210" as an Indian mobile, or any number written with its country code. */
export const phoneSchema = z.object({
  phone: z
    .string()
    .transform((value) => value.replace(/[\s()-]/g, "").replace(/^0?([6-9]\d{9})$/, "+91$1"))
    .refine((value) => /^\+[1-9]\d{7,14}$/.test(value), "Enter a 10-digit mobile number, or include the country code"),
});

export const phoneCodeSchema = z.object({
  code: z.string().trim().regex(/^\d{6}$/, "Enter the 6-digit code"),
});

export type RefundValues = z.infer<typeof refundSchema>;
export type ProfileValues = z.infer<typeof profileSchema>;
export type PhoneValues = z.infer<typeof phoneSchema>;
export type PhoneCodeValues = z.infer<typeof phoneCodeSchema>;
