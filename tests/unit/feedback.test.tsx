import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { ErrorState } from "@/components/feedback/error-state";
import { Pagination } from "@/components/pagination";
import { ApiError } from "@/lib/api/errors";

describe("ErrorState", () => {
  it("shows the request id for an unexpected error and retries", async () => {
    const onRetry = vi.fn();
    const error = new ApiError({ code: "INTERNAL_ERROR", message: "x", status: 500, requestId: "req-9" });
    render(<ErrorState error={error} onRetry={onRetry} />);
    expect(screen.getByText("req-9")).toBeVisible();
    await userEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(onRetry).toHaveBeenCalledOnce();
  });

  it("leaves the request id out of an ordinary refusal", () => {
    const error = new ApiError({ code: "NOT_FOUND", message: "Café not found", status: 404, requestId: "req-9" });
    render(<ErrorState error={error} />);
    expect(screen.getByText("Café not found")).toBeVisible();
    expect(screen.queryByText("req-9")).toBeNull();
  });
});

describe("Pagination", () => {
  const meta = { page: 1, limit: 20, total: 50, totalPages: 3 };

  it("moves forward and stops at the ends", async () => {
    const onPageChange = vi.fn();
    render(<Pagination meta={meta} onPageChange={onPageChange} />);
    expect(screen.getByRole("button", { name: "Previous" })).toBeDisabled();
    await userEvent.click(screen.getByRole("button", { name: "Next" }));
    expect(onPageChange).toHaveBeenCalledWith(2);
  });

  it("is hidden when there is one page", () => {
    const { container } = render(<Pagination meta={{ ...meta, totalPages: 1 }} onPageChange={() => {}} />);
    expect(container).toBeEmptyDOMElement();
  });
});
