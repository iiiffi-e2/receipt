import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import Home from "./page";

describe("Home", () => {
  it("shows the approved onboarding headline and auth calls to action", () => {
    render(<Home />);

    expect(screen.getByText("Most people don't follow through. Receipt proves who does.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Start your first receipt" })).toHaveAttribute("href", "/auth");
    expect(screen.getByRole("link", { name: "I already have an account." })).toHaveAttribute("href", "/auth");
  });
});
