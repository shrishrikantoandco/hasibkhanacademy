import { describe, it, expect, vi } from "vitest";

vi.mock("@/lib/auth", () => ({
  auth: vi.fn(async () => null),
}));

import {
  CBT_GUEST_COOKIE,
  sanitizeSnapshotOptions,
  signGuestAttemptId,
  verifyGuestAttemptCookie,
} from "@/lib/cbt-auth";
import { verifyFirebaseIdToken } from "@/lib/firebase-token";

describe("CBT guest cookie signing & verification", () => {
  it("accepts a valid signed guest attempt cookie", () => {
    const attemptId = "attempt_12345";
    const signed = signGuestAttemptId(attemptId);
    const req = new Request("https://example.com/api/cbt/sync", {
      headers: {
        cookie: `${CBT_GUEST_COOKIE}=${encodeURIComponent(signed)}`,
      },
    });
    expect(verifyGuestAttemptCookie(req, attemptId)).toBe(true);
  });

  it("rejects mismatched attemptId or tampered signature", () => {
    const signed = signGuestAttemptId("attempt_12345");
    const req = new Request("https://example.com/api/cbt/sync", {
      headers: {
        cookie: `${CBT_GUEST_COOKIE}=${encodeURIComponent(signed)}`,
      },
    });
    expect(verifyGuestAttemptCookie(req, "attempt_other")).toBe(false);

    const tamperedReq = new Request("https://example.com/api/cbt/sync", {
      headers: {
        cookie: `${CBT_GUEST_COOKIE}=attempt_12345.deadbeef`,
      },
    });
    expect(verifyGuestAttemptCookie(tamperedReq, "attempt_12345")).toBe(false);
  });
});

describe("sanitizeSnapshotOptions", () => {
  it("strips isCorrect from option objects", () => {
    const input = [
      { id: "A", text: "One", isCorrect: true },
      { id: "B", text: "Two", isCorrect: false },
    ];
    const sanitized = sanitizeSnapshotOptions(input) as Array<Record<string, unknown>>;
    expect(sanitized).toEqual([
      { id: "A", text: "One" },
      { id: "B", text: "Two" },
    ]);
  });
});

describe("verifyFirebaseIdToken", () => {
  it("rejects empty or malformed tokens", async () => {
    expect(await verifyFirebaseIdToken("")).toBeNull();
    expect(await verifyFirebaseIdToken("not-a-jwt")).toBeNull();
    expect(await verifyFirebaseIdToken("a.b.c")).toBeNull();
  });
});
