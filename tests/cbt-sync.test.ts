import { beforeEach, describe, expect, it, vi } from "vitest";

const { mockPrisma, mockAuthorize } = vi.hoisted(() => ({
  mockPrisma: {
    attempt: {
      findUnique: vi.fn(),
      update: vi.fn(),
    },
    attemptItem: {
      updateMany: vi.fn(),
      findMany: vi.fn(),
      update: vi.fn(),
    },
    $transaction: vi.fn(async (ops: unknown[]) => ops),
  },
  mockAuthorize: vi.fn(),
}));

vi.mock("@/lib/prisma", () => ({ prisma: mockPrisma }));
vi.mock("@/lib/cbt-auth", () => ({ authorizeAttemptAccess: mockAuthorize }));

import { POST } from "@/app/api/cbt/sync/route";

function makeRequest(body: unknown) {
  return new Request("http://localhost/api/cbt/sync", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

describe("POST /api/cbt/sync flagging", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockAuthorize.mockResolvedValue(true);
    mockPrisma.attempt.findUnique.mockResolvedValue({
      id: "att_1",
      userId: "user_1",
      status: "IN_PROGRESS",
      expiresAt: new Date(Date.now() + 60_000),
      audit: null,
    });
    mockPrisma.attempt.update.mockResolvedValue({});
    mockPrisma.attemptItem.updateMany.mockResolvedValue({ count: 1 });
  });

  it("sets flagged=true for flaggedIds and clears stale flags for other items", async () => {
    mockPrisma.attemptItem.findMany.mockResolvedValue([
      { id: "item_1", questionId: "q1", response: null, answerChanges: 0, firstAnsweredMs: null },
    ]);
    mockPrisma.attemptItem.update.mockReturnValue({ id: "item_1" });

    const res = await POST(makeRequest({ attemptId: "att_1", flaggedIds: ["q1"], timeSpentSec: 12 }));
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json.success).toBe(true);
    expect(mockPrisma.attemptItem.updateMany).toHaveBeenCalledWith({
      where: { attemptId: "att_1", flagged: true, questionId: { notIn: ["q1"] } },
      data: { flagged: false },
    });
    expect(mockPrisma.attemptItem.update).toHaveBeenCalledWith({
      where: { id: "item_1" },
      data: { flagged: true },
    });
  });

  it("clears all flags in DB when flaggedIds is empty even with no answers or itemStats", async () => {
    const res = await POST(makeRequest({ attemptId: "att_1", flaggedIds: [], answers: {}, itemStats: {}, timeSpentSec: 20 }));
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json.success).toBe(true);
    expect(mockPrisma.attemptItem.updateMany).toHaveBeenCalledWith({
      where: { attemptId: "att_1", flagged: true },
      data: { flagged: false },
    });
    expect(mockPrisma.attemptItem.findMany).not.toHaveBeenCalled();
  });

  it("accepts sync during overtime when expiresAt is in the past", async () => {
    mockPrisma.attempt.findUnique.mockResolvedValue({
      id: "att_1",
      userId: "user_1",
      status: "IN_PROGRESS",
      expiresAt: new Date(Date.now() - 10 * 60_000),
      audit: null,
    });

    const res = await POST(makeRequest({ attemptId: "att_1", timeSpentSec: 700 }));
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json.success).toBe(true);
    expect(mockPrisma.attempt.update).toHaveBeenCalledWith({
      where: { id: "att_1" },
      data: { timeSpentSec: 700 },
    });
  });
});
