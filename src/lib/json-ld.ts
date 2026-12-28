import type { Faq } from "@/config/faqs";
import type { Branch, CafeDetail } from "@/types/api";

/** Structured data for search engines, only from facts the API gives. */
export function cafeJsonLd(cafe: CafeDetail) {
  return {
    "@context": "https://schema.org",
    "@graph": cafe.branches.map((branch) => branchJsonLd(cafe, branch)),
  };
}

function branchJsonLd(cafe: CafeDetail, branch: Branch) {
  return {
    "@type": "CafeOrCoffeeShop",
    name: cafe.branches.length > 1 ? `${cafe.name}, ${branch.name}` : cafe.name,
    description: cafe.description ?? undefined,
    logo: cafe.logoUrl ?? undefined,
    telephone: branch.phone ?? undefined,
    address: {
      "@type": "PostalAddress",
      streetAddress: [branch.addressLine1, branch.addressLine2, branch.locality].filter(Boolean).join(", "),
      addressLocality: branch.city,
      addressRegion: branch.state,
      postalCode: branch.postalCode,
      addressCountry: "IN",
    },
    geo:
      branch.latitude === null || branch.longitude === null
        ? undefined
        : { "@type": "GeoCoordinates", latitude: branch.latitude, longitude: branch.longitude },
    openingHoursSpecification: branch.operatingHours.map((window) => ({
      "@type": "OpeningHoursSpecification",
      dayOfWeek: `https://schema.org/${window.dayOfWeek.charAt(0)}${window.dayOfWeek.slice(1).toLowerCase()}`,
      opens: window.opensAt,
      closes: window.closesAt,
    })),
  };
}

export function faqJsonLd(items: Faq[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: { "@type": "Answer", text: item.answer },
    })),
  };
}

/** Escapes "<" so text from a café cannot close the script tag and inject markup. */
export function toJsonLdScript(value: unknown): string {
  return JSON.stringify(value).replaceAll("<", "\\u003c");
}
