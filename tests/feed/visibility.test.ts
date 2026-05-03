import { describe, expect, it } from "vitest";
import { canViewReceipt, shouldCreateFeedEvent } from "@/lib/feed/visibility";

describe("canViewReceipt", () => {
  it("allows owner access to private receipts", () => {
    expect(
      canViewReceipt({ viewerId: "u1", ownerId: "u1", visibility: "private", acceptedFriendIds: [] })
    ).toBe(true);
  });

  it("blocks non-owner private receipts", () => {
    expect(
      canViewReceipt({ viewerId: "u2", ownerId: "u1", visibility: "private", acceptedFriendIds: ["u1"] })
    ).toBe(false);
  });

  it("allows accepted friends to view friends receipts", () => {
    expect(
      canViewReceipt({ viewerId: "u2", ownerId: "u1", visibility: "friends", acceptedFriendIds: ["u2"] })
    ).toBe(true);
  });

  it("allows anyone authenticated to view public receipts", () => {
    expect(
      canViewReceipt({ viewerId: "u3", ownerId: "u1", visibility: "public", acceptedFriendIds: [] })
    ).toBe(true);
  });
});

describe("shouldCreateFeedEvent", () => {
  it("never creates visible feed events for private receipts", () => {
    expect(shouldCreateFeedEvent("private", "missed")).toBe(false);
  });

  it("creates public feed events only for meaningful events", () => {
    expect(shouldCreateFeedEvent("public", "logged")).toBe(false);
    expect(shouldCreateFeedEvent("public", "streak_broken")).toBe(true);
  });

  it("allows friends feed to include logged events", () => {
    expect(shouldCreateFeedEvent("friends", "logged")).toBe(true);
  });
});
