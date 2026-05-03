import { beforeEach, describe, expect, it, vi } from "vitest";
import type { ActionResult } from "@/lib/actions/receipt-actions";

vi.mock("next/cache", () => ({
  revalidatePath: vi.fn(),
  revalidateTag: vi.fn()
}));

const mockGetUser = vi.fn();
const mockFrom = vi.fn();

vi.mock("@/lib/supabase/server", () => ({
  createClient: vi.fn(async () => ({
    auth: {
      getUser: mockGetUser
    },
    from: mockFrom,
    storage: {
      from: () => ({
        upload: vi.fn(async () => ({ error: null })),
        createSignedUrl: vi.fn(async () => ({ data: { signedUrl: "https://example.com/p.jpg" } }))
      })
    }
  }))
}));

vi.mock("@/lib/ai/proof-review", () => ({
  reviewProofImage: vi.fn(async () => null)
}));

describe("receipt server actions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGetUser.mockResolvedValue({ data: { user: { id: "11111111-1111-1111-1111-111111111111" } } });
  });

  describe("createReceiptAction", () => {
    it("rejects invalid form data before touching the database", async () => {
      const { createReceiptAction } = await import("@/lib/actions/receipt-actions");
      const fd = new FormData();
      fd.set("title", "x");
      fd.set("category", "health");
      fd.set("frequencyType", "daily");
      fd.set("frequencyTarget", "1");
      fd.set("visibility", "private");

      const result: ActionResult = await createReceiptAction(fd);

      expect(result.ok).toBe(false);
      if (!result.ok) expect(result.error).toMatch(/invalid/i);
      expect(mockFrom).not.toHaveBeenCalled();
    });

    it("requires a signed-in user", async () => {
      mockGetUser.mockResolvedValueOnce({ data: { user: null } });
      const { createReceiptAction } = await import("@/lib/actions/receipt-actions");
      const fd = new FormData();
      fd.set("title", "Morning run");
      fd.set("category", "health");
      fd.set("frequencyType", "daily");
      fd.set("frequencyTarget", "1");
      fd.set("visibility", "private");

      const result = await createReceiptAction(fd);

      expect(result.ok).toBe(false);
      if (!result.ok) expect(result.error).toMatch(/signed in/i);
    });

    it("blocks a fourth active receipt", async () => {
      mockFrom.mockImplementation((table: string) => {
        if (table !== "receipts") return {};
        return {
          select: () => ({
            eq: () => ({
              eq: () => Promise.resolve({ count: 3, error: null })
            })
          })
        };
      });

      const { createReceiptAction } = await import("@/lib/actions/receipt-actions");
      const fd = new FormData();
      fd.set("title", "Morning run");
      fd.set("category", "health");
      fd.set("frequencyType", "daily");
      fd.set("frequencyTarget", "1");
      fd.set("visibility", "private");

      const result = await createReceiptAction(fd);

      expect(result.ok).toBe(false);
      if (!result.ok) expect(result.error).toMatch(/3 active/i);
    });

    it("inserts a receipt and optional feed row when under the cap", async () => {
      const insertFeed = vi.fn(async () => ({ error: null }));
      mockFrom.mockImplementation((table: string) => {
        if (table === "receipts") {
          return {
            select: () => ({
              eq: () => ({
                eq: () => Promise.resolve({ count: 0, error: null })
              })
            }),
            insert: () => ({
              select: () => ({
                single: () =>
                  Promise.resolve({
                    data: {
                      id: "22222222-2222-2222-2222-222222222222",
                      title: "MORNING RUN",
                      category: "health",
                      visibility: "private" as const,
                      user_id: "11111111-1111-1111-1111-111111111111"
                    },
                    error: null
                  })
              })
            })
          };
        }
        if (table === "feed_events") {
          return { insert: insertFeed };
        }
        return {};
      });

      const { createReceiptAction } = await import("@/lib/actions/receipt-actions");
      const fd = new FormData();
      fd.set("title", "Morning run");
      fd.set("category", "health");
      fd.set("frequencyType", "daily");
      fd.set("frequencyTarget", "1");
      fd.set("visibility", "private");

      const result = await createReceiptAction(fd);

      expect(result.ok).toBe(true);
      expect(insertFeed).not.toHaveBeenCalled();
    });

    it("writes a friends feed event when visibility is not private", async () => {
      const insertFeed = vi.fn(async () => ({ error: null }));
      mockFrom.mockImplementation((table: string) => {
        if (table === "receipts") {
          return {
            select: () => ({
              eq: () => ({
                eq: () => Promise.resolve({ count: 0, error: null })
              })
            }),
            insert: () => ({
              select: () => ({
                single: () =>
                  Promise.resolve({
                    data: {
                      id: "22222222-2222-2222-2222-222222222222",
                      title: "MORNING RUN",
                      category: "health",
                      visibility: "friends" as const,
                      user_id: "11111111-1111-1111-1111-111111111111"
                    },
                    error: null
                  })
              })
            })
          };
        }
        if (table === "feed_events") {
          return { insert: insertFeed };
        }
        return {};
      });

      const { createReceiptAction } = await import("@/lib/actions/receipt-actions");
      const fd = new FormData();
      fd.set("title", "Morning run");
      fd.set("category", "health");
      fd.set("frequencyType", "daily");
      fd.set("frequencyTarget", "1");
      fd.set("visibility", "friends");

      const result = await createReceiptAction(fd);

      expect(result.ok).toBe(true);
      expect(insertFeed).toHaveBeenCalledTimes(1);
    });
  });
});
