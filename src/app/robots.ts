import type { MetadataRoute } from "next";
import { env } from "@/config/env";

/** Signed-in pages also carry noindex; this saves crawlers the visit. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/home", "/membership", "/redeem", "/checkout/", "/history", "/payments", "/notifications", "/account"],
    },
    sitemap: `${env.siteUrl}/sitemap.xml`,
  };
}
