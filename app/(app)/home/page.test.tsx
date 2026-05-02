import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import HomePage from "./page";

describe("HomePage", () => {
  it("renders a minimal authenticated landing state", () => {
    render(<HomePage />);

    expect(screen.getByRole("heading", { name: "Your ledger is ready." })).toBeInTheDocument();
  });
});
