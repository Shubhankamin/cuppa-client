import type { MetadataRoute } from "next";
import { env } from "@/config/env";
import { loadCafes } from "@/lib/catalogue";

const pages = ["", "/cafes", "/plans", "/how-it-works", "/about", "/faq", "/refund-policy"];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const slugs: string[] = [];
  let totalPages = 1;
  for (let page = 1; page <= totalPages; page++) {
    const cafes = await loadCafes({ page, limit: 100 });
    // Better a sitemap without some cafés than none.
    if (!cafes.ok) break;
    slugs.push(...cafes.data.map((cafe) => cafe.slug));
    totalPages = cafes.meta?.totalPages ?? 1;
  }
  return [...pages, ...slugs.map((slug) => `/cafes/${slug}`)].map((path) => ({ url: `${env.siteUrl}${path}` }));
}
