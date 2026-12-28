import { z } from "zod";

const url = z.url().transform((value) => value.replace(/\/+$/, ""));

const schema = z.object({
  apiUrl: url,
  siteUrl: url,
});

/**
 * Public configuration. Next.js inlines NEXT_PUBLIC_* only when each variable is
 * named in full, so they cannot be read in a loop.
 */
export const env = schema.parse({
  apiUrl: process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/api/v1",
  siteUrl: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
});
