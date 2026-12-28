import { z } from "zod";

// These mirror the API's rules so mistakes show while typing. The API still decides.
const email = z.string().trim().min(1, "Enter your email").pipe(z.email("Enter a valid email address").max(320));

const newPassword = z
  .string()
  .min(8, "Use at least 8 characters")
  .max(128, "Use at most 128 characters")
  .refine((value) => value.trim().length > 0, "Use more than spaces");

export const loginSchema = z.object({
  email,
  // Not checked against today's rules: older passwords may not meet them.
  password: z.string().min(1, "Enter your password").max(128),
});

export const registerSchema = z.object({
  fullName: z.string().trim().min(1, "Enter your name").max(120, "Use at most 120 characters"),
  email,
  password: newPassword,
});

export const forgotPasswordSchema = z.object({ email });

export const resetPasswordSchema = z.object({ newPassword });

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "Enter your current password").max(128),
    newPassword,
  })
  .refine((value) => value.currentPassword !== value.newPassword, {
    message: "Choose a password different from your current one",
    path: ["newPassword"],
  });

export type LoginValues = z.infer<typeof loginSchema>;
export type RegisterValues = z.infer<typeof registerSchema>;
export type ForgotPasswordValues = z.infer<typeof forgotPasswordSchema>;
export type ResetPasswordValues = z.infer<typeof resetPasswordSchema>;
export type ChangePasswordValues = z.infer<typeof changePasswordSchema>;
