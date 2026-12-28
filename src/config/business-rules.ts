/**
 * Rules explained to customers. The backend enforces them, and an admin can change
 * them without a deploy, but no public endpoint exposes them (docs/api-contract.md,
 * gap 9). Use these for copy only, never to decide what a customer may do.
 */
export const businessRules = {
  maxDrinksPerDay: 2,
  maxDrinksPerCafePerDay: 1,
  refundWindowDays: 7,
} as const;
