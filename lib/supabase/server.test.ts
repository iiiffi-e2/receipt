import { describe, expect, it, vi } from "vitest";

const { cookieStore, createServerClient } = vi.hoisted(() => ({
  cookieStore: {
    getAll: vi.fn(() => [{ name: "sb-session", value: "token" }]),
    set: vi.fn()
  },
  createServerClient: vi.fn((_url: string, _key: string, options: ServerClientOptions) => options)
}));

type CookieToSet = {
  name: string;
  value: string;
  options?: Record<string, unknown>;
};

type ServerClientOptions = {
  cookies: {
    getAll(): unknown[];
    setAll(cookiesToSet: CookieToSet[]): void;
  };
};

vi.mock("@supabase/ssr", () => ({
  createServerClient
}));

vi.mock("next/headers", () => ({
  cookies: vi.fn(async () => cookieStore)
}));

describe("createClient", () => {
  it("preserves cookie reads", async () => {
    const { createClient } = await import("./server");
    const clientOptions = (await createClient()) as unknown as ServerClientOptions;

    expect(clientOptions.cookies.getAll()).toEqual([{ name: "sb-session", value: "token" }]);
    expect(cookieStore.getAll).toHaveBeenCalled();
  });

  it("ignores cookie write failures in Server Component contexts", async () => {
    cookieStore.set.mockImplementation(() => {
      throw new Error("Cookies can only be modified in a Server Action or Route Handler.");
    });

    const { createClient } = await import("./server");
    const clientOptions = (await createClient()) as unknown as ServerClientOptions;

    expect(() => {
      clientOptions.cookies.setAll([{ name: "sb-session", value: "token", options: { path: "/" } }]);
    }).not.toThrow();
  });
});
