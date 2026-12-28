import { expect, it } from "vitest";
import { phoneSchema, refundSchema } from "@/schemas/account";

it("turns the ways people write a mobile number into the API's format", () => {
  for (const phone of ["9876543210", "98765 43210", "09876543210", "+91 98765-43210"]) {
    expect(phoneSchema.parse({ phone }).phone).toBe("+919876543210");
  }
  expect(phoneSchema.parse({ phone: "+44 20 7946 0958" }).phone).toBe("+442079460958");
  for (const phone of ["", "12345", "1234567890", "+0123456789"]) {
    expect(phoneSchema.safeParse({ phone }).success).toBe(false);
  }
});

it("needs a real reason for a refund", () => {
  expect(refundSchema.safeParse({ reason: "  a " }).success).toBe(false);
  expect(refundSchema.safeParse({ reason: "x".repeat(501) }).success).toBe(false);
  expect(refundSchema.parse({ reason: "  Moving  " }).reason).toBe("Moving");
});
