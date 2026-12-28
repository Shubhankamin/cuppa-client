import type { Metadata } from "next";
import { FaqList } from "@/components/marketing/faq-list";
import { Container, PageHeading } from "@/components/marketing/section";
import { faqs } from "@/config/faqs";
import { faqJsonLd, toJsonLdScript } from "@/lib/json-ld";

export const metadata: Metadata = {
  title: "Questions and answers",
  description: "How Cuppa memberships, credits, QR codes, daily limits and refunds work.",
  alternates: { canonical: "/faq" },
};

export default function FaqPage() {
  return (
    <Container className="pb-20">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: toJsonLdScript(faqJsonLd(faqs.flatMap((group) => group.items))) }}
      />
      <PageHeading title="Questions and answers" />
      <div className="max-w-3xl space-y-14">
        {faqs.map((group) => (
          <section key={group.title}>
            <h2 className="mb-4 text-2xl font-bold tracking-tight">{group.title}</h2>
            <FaqList items={group.items} />
          </section>
        ))}
      </div>
    </Container>
  );
}
