import { businessRules as rules } from "./business-rules";

export interface Faq {
  question: string;
  answer: string;
}

/** Answers follow cuppa-backend/docs/business-rules.md. */
export const faqs: { title: string; items: Faq[] }[] = [
  {
    title: "Membership",
    items: [
      {
        question: "What do I get with a membership?",
        answer:
          "Credits to spend on drinks at any café on Cuppa. Each drink on a café's Cuppa menu shows how many credits it costs. Your plan sets how many credits you get and how long you have to use them.",
      },
      {
        question: "When does my membership start?",
        answer:
          "As soon as your payment is confirmed. If you already have a membership, the new one waits and starts by itself when the current one ends. Only one can wait at a time.",
      },
      {
        question: "What happens to credits I don't use?",
        answer: "They expire with the membership they came with. They don't roll over, and can't be moved to another account.",
      },
    ],
  },
  {
    title: "Redeeming drinks",
    items: [
      {
        question: "How do I pay with credits?",
        answer:
          "Open Cuppa at the counter, tap Redeem and show the QR code. The barista scans it and picks your drink, and the credits are taken then. A code works once, for a short time. If it runs out, get a new one.",
      },
      {
        question: "How many drinks can I have in a day?",
        answer: `Up to ${rules.maxDrinksPerDay} a day, and ${rules.maxDrinksPerCafePerDay} a day at the same café, counting all its branches. Days run midnight to midnight, India time.`,
      },
      {
        question: "What if the barista enters the wrong drink?",
        answer:
          "Tell them there and then. The café can reverse it, and your credits come back if your membership is still active.",
      },
    ],
  },
  {
    title: "Payments and refunds",
    items: [
      {
        question: "Can I get a refund?",
        answer: `On your first membership, yes, if you ask within ${rules.refundWindowDays} days of paying. You get the full price back if you haven't used any credits, or the share for the credits you haven't used. Later memberships aren't refundable.`,
      },
      {
        question: "My payment failed. Was I charged?",
        answer:
          "A failed payment doesn't start a membership, and you can try again. If a payment is still being processed, your membership starts by itself once it's confirmed.",
      },
    ],
  },
  {
    title: "Your account",
    items: [
      {
        question: "Why do I need to confirm my email?",
        answer:
          "Membership updates and refund decisions are sent there. You can look around without confirming, but you need to do it before you buy.",
      },
    ],
  },
];
