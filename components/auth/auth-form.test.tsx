import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AuthForm } from "./auth-form";

const mockIsSupabaseConfigured = vi.hoisted(() => vi.fn(() => true));

vi.mock("@/lib/supabase/public-env", () => ({
  isSupabaseConfigured: () => mockIsSupabaseConfigured()
}));

const push = vi.fn();
const refresh = vi.fn();
const signUp = vi.fn();
const signInWithPassword = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push, refresh })
}));

vi.mock("@/lib/supabase/browser", () => ({
  createClient: () => ({
    auth: {
      signUp,
      signInWithPassword
    }
  })
}));

describe("AuthForm", () => {
  beforeEach(() => {
    mockIsSupabaseConfigured.mockReturnValue(true);
  });

  afterEach(() => {
    vi.clearAllMocks();
    mockIsSupabaseConfigured.mockReturnValue(true);
  });

  it("creates accounts with name metadata and enters the app", async () => {
    signUp.mockResolvedValue({ error: null });
    render(<AuthForm />);

    fireEvent.change(screen.getByLabelText("Name"), { target: { value: "Ada Ledger" } });
    fireEvent.change(screen.getByLabelText("Email"), { target: { value: "ada@example.com" } });
    fireEvent.change(screen.getByLabelText("Password"), { target: { value: "correct-horse-battery" } });
    fireEvent.submit(screen.getByRole("form", { name: "Receipt authentication" }));

    await waitFor(() => {
      expect(signUp).toHaveBeenCalledWith({
        email: "ada@example.com",
        password: "correct-horse-battery",
        options: { data: { name: "Ada Ledger" } }
      });
    });
    expect(push).toHaveBeenCalledWith("/home");
    expect(refresh).toHaveBeenCalled();
  });

  it("switches to sign in and reports auth failures", async () => {
    signInWithPassword.mockResolvedValue({ error: { message: "Invalid login credentials" } });
    render(<AuthForm />);

    fireEvent.click(screen.getByRole("button", { name: "I already have an account" }));
    fireEvent.change(screen.getByLabelText("Email"), { target: { value: "ada@example.com" } });
    fireEvent.change(screen.getByLabelText("Password"), { target: { value: "wrong-password" } });
    fireEvent.submit(screen.getByRole("form", { name: "Receipt authentication" }));

    await waitFor(() => {
      expect(signInWithPassword).toHaveBeenCalledWith({
        email: "ada@example.com",
        password: "wrong-password"
      });
    });
    expect(await screen.findByText("Invalid login credentials")).toBeInTheDocument();
    expect(push).not.toHaveBeenCalled();
  });

  it("shows setup instructions when Supabase env vars are missing", () => {
    mockIsSupabaseConfigured.mockReturnValue(false);
    render(<AuthForm />);

    expect(screen.getByText(/Supabase is not configured in this environment/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Create account" })).toBeDisabled();
  });
});
