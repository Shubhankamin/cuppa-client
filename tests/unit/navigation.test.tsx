import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { BottomNav } from "@/components/navigation/bottom-nav";
import { isActivePath } from "@/config/navigation";

let pathname = "/home";
vi.mock("next/navigation", () => ({ usePathname: () => pathname }));

beforeEach(() => {
  pathname = "/home";
});

describe("BottomNav", () => {
  it("has the four tabs, and no redeem action by default", () => {
    render(<BottomNav />);
    expect(screen.getAllByRole("link").map((link) => link.textContent)).toEqual([
      "Home",
      "Explore",
      "Membership",
      "Account",
    ]);
  });

  it("puts Redeem in the middle when the customer can redeem", () => {
    render(<BottomNav canRedeem />);
    const links = screen.getAllByRole("link");
    expect(links[2]).toHaveTextContent("Redeem");
    expect(links[2]).toHaveAttribute("href", "/redeem");
  });

  it("marks the current section, including pages under it", () => {
    pathname = "/membership/123/refund";
    render(<BottomNav />);
    expect(screen.getByRole("link", { current: "page" })).toHaveTextContent("Membership");
  });
});

it("isActivePath does not match a longer sibling", () => {
  expect(isActivePath("/membership-plans", "/membership")).toBe(false);
});
