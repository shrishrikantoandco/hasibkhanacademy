import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("@/lib/auth", () => ({
  auth: vi.fn(async () => null),
}));

const mockPrisma = vi.hoisted(() => ({
  attempt: {
    findUnique: vi.fn(),
    update: vi.fn(),
  },
  question: {
    findMany: vi.fn(),
  },
  courseProgress: {
    upsert: vi.fn(),
  },
  $executeRaw: vi.fn(),
  $transaction: vi.fn(async () => []),
}));

vi.mock("@/lib/prisma", () => ({
  prisma: mockPrisma,
}));

import { sanitizeSnapshotOptions } from "@/lib/cbt-auth";
import { evaluateCbtAttempt } from "@/lib/cbt-evaluator";
import { parseTranscript, submitAttempt } from "@/lib/cbt-attempt";

describe("CBT question & option structure", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("sanitizeSnapshotOptions strips isCorrect, correct, and bn for both array and { options } shapes", () => {
    const wrapped = {
      options: [
        { id: "A", text: "くつ", romaji: "kutsu", bn: "জুতো", imageUrl: "/img/shoe.png", isCorrect: true },
        { id: "B", text: "みず", romaji: "mizu", bn: "পানি", correct: false },
      ],
    };
    expect(sanitizeSnapshotOptions(wrapped)).toEqual({
      options: [
        { id: "A", text: "くつ", romaji: "kutsu", imageUrl: "/img/shoe.png" },
        { id: "B", text: "みず", romaji: "mizu" },
      ],
    });
  });

  it("parseTranscript parses structured JSON speaker lines and falls back to plain text", () => {
    const json = JSON.stringify([
      { sp: "A", jp: "おはようございます", rm: "Ohayou gozaimasu", bn: "সুপ্রভাত" },
      { sp: "B", jp: "こんにちは", rm: "Konnichiwa", bn: "হ্যালো" },
    ]);
    expect(parseTranscript(json)).toEqual({
      jp: "A: おはようございます<br/>B: こんにちは",
      bn: "A: সুপ্রভাত<br/>B: হ্যালো",
    });
    expect(parseTranscript("Plain Japanese script")).toEqual({
      jp: "Plain Japanese script",
      bn: null,
    });
  });

  it("evaluateCbtAttempt does not award points when correctOptionId is empty", () => {
    const res = evaluateCbtAttempt({
      submittedAnswers: { q1: "A" },
      questions: [
        { id: "q1", sectionId: "s1", sectionTitle: "Vocab", order: 1, marks: 5, correctOptionId: "" },
      ],
    });
    expect(res.rawScore).toBe(0);
    expect(res.itemResults[0].isCorrect).toBe(false);
    expect(res.itemResults[0].correctOptionId).toBe("");
  });

  it("submitAttempt returns question metadata, durationMin and overtimeSec after submitting in overtime", async () => {
    const now = new Date();
    mockPrisma.attempt.findUnique.mockResolvedValue({
      id: "att_1",
      status: "IN_PROGRESS",
      userId: null,
      candidateName: "Test User",
      candidatePhone: null,
      candidateEmail: "test@example.com",
      startedAt: new Date(now.getTime() - 10 * 60_000),
      expiresAt: new Date(now.getTime() - 5 * 60_000),
      audit: {},
      test: {
        id: "test_1",
        titleBn: "মক টেস্ট",
        titleEn: "Mock Test",
        durationMin: 1,
        scaleTo: 250,
        passScore: 200,
        courseId: null,
        course: null,
      },
      items: [
        {
          id: "item_1",
          questionId: "q1",
          sectionId: "sec_1",
          order: 1,
          marks: 5,
          snapshot: { sectionTitle: "Vocab", prompt: "くつ", group: { passage: "スナップショット" } },
          response: null,
        },
      ],
    });
    mockPrisma.question.findMany.mockResolvedValue([
      {
        id: "q1",
        prompt: "くつの意味は？",
        promptBn: "জুতোর অর্থ কী?",
        imageUrl: "/question.png",
        audioUrl: null,
        content: {
          options: [
            { id: "A", text: "くつ", romaji: "kutsu", bn: "জুতো", imageUrl: "/shoe.png" },
            { id: "B", text: "みず", romaji: "mizu", bn: "পানি" },
          ],
        },
        answerKey: { correctOptionId: "A" },
        explanationBn: "くつ অর্থ জুতো।",
        group: {
          passage: "これはパッセージです。",
          mediaUrl: "/audio.mp3",
          transcripts: JSON.stringify([{ sp: "A", jp: "くつです", bn: "এটি জুতো" }]),
        },
      },
    ]);

    const out = await submitAttempt({ attemptId: "att_1", answers: { q1: "A" }, timeSpentSec: 420 });
    expect(out.ok).toBe(true);
    if (out.ok) {
      expect(out.result.durationMin).toBe(1);
      expect(out.result.overtimeSec).toBe(360);
      expect(out.result.timeSpentSec).toBe(420);
      const item = out.result.evaluation.itemResults[0];
      expect(item.isCorrect).toBe(true);
      expect(item.prompt).toBe("くつの意味は？");
      expect(item.promptBn).toBe("জুতোর অর্থ কী?");
      expect(item.passage).toBe("これはパッセージです。");
      expect(item.imageUrl).toBe("/question.png");
      expect(item.audioUrl).toBe("/audio.mp3");
      expect(item.explanationBn).toBe("くつ অর্থ জুতো।");
      expect(item.transcriptJp).toBe("A: くつです");
      expect(item.transcriptBn).toBe("A: এটি জুতো");
      expect(item.options).toEqual([
        { id: "A", text: "くつ", romaji: "kutsu", bn: "জুতো", imageUrl: "/shoe.png" },
        { id: "B", text: "みず", romaji: "mizu", bn: "পানি", imageUrl: null },
      ]);
    }
  });
});
