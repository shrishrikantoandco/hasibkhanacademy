import { prisma } from "@/lib/prisma";
import { evaluateCbtAttempt } from "@/lib/cbt-evaluator";

type SubmitArgs = { attemptId: string; answers?: Record<string, string>; flaggedIds?: string[]; timeSpentSec?: number; audit?: any; itemStats?: Record<string, { timeSpentMs?: number; firstAnsweredMs?: number; answerChanges?: number }>; force?: boolean };

function snapshotCorrectOption(snapshot: any, fallback?: string | null) {
  const opts = Array.isArray(snapshot?.options) ? snapshot.options : Array.isArray(snapshot?.options?.options) ? snapshot.options.options : [];
  const marked = opts.find((o: any) => o?.isCorrect || o?.correct);
  return marked?.id || fallback || null;
}


type ReviewOption = { id: string; text: string; romaji: string | null; bn: string | null; imageUrl: string | null };
type ReviewInfo = {
  options: ReviewOption[];
  correct: string | null;
  explanationBn: string | null;
  transcriptJp: string | null;
  transcriptBn: string | null;
  prompt: string | null;
  promptBn: string | null;
  passage: string | null;
  imageUrl: string | null;
  audioUrl: string | null;
};

export function parseTranscript(raw?: string | null): { jp: string | null; bn: string | null } {
  if (!raw) return { jp: null, bn: null };
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      const line = (l: any, k: string) => (l?.[k] ? (l.sp ? `${l.sp}: ` : "") + l[k] : "");
      const jp = parsed.map((l) => line(l, "jp")).filter(Boolean).join("<br/>");
      const bn = parsed.map((l) => line(l, "bn")).filter(Boolean).join("<br/>");
      return { jp: jp || null, bn: bn || null };
    }
  } catch {}
  return { jp: raw, bn: null };
}

// Loads Bengali meanings, romaji, explanations and transcripts for the post-test review only.
async function loadReviewInfo(questionIds: string[]): Promise<Map<string, ReviewInfo>> {
  const out = new Map<string, ReviewInfo>();
  if (!questionIds.length) return out;
  const qs = await prisma.question.findMany({
    where: { id: { in: questionIds } },
    select: {
      id: true,
      content: true,
      answerKey: true,
      explanationBn: true,
      prompt: true,
      promptBn: true,
      imageUrl: true,
      audioUrl: true,
      group: { select: { passage: true, mediaUrl: true, transcripts: true } },
    },
  });
  for (const q of qs) {
    const opts: any[] = Array.isArray((q.content as any)?.options) ? (q.content as any).options : [];
    const tr = parseTranscript(q.group?.transcripts);
    out.set(q.id, {
      options: opts.map((o) => ({ id: o.id, text: o.text, romaji: o.romaji || null, bn: o.bn || null, imageUrl: o.imageUrl || null })),
      correct: (q.answerKey as any)?.correctOptionId || opts.find((o) => o?.isCorrect)?.id || null,
      explanationBn: q.explanationBn || null,
      transcriptJp: tr.jp,
      transcriptBn: tr.bn,
      prompt: q.prompt || null,
      promptBn: q.promptBn || null,
      passage: q.group?.passage || null,
      imageUrl: q.imageUrl || null,
      audioUrl: q.audioUrl || q.group?.mediaUrl || null,
    });
  }
  return out;
}

export async function submitAttempt(args: SubmitArgs) {
  const attempt = await prisma.attempt.findUnique({
    where: { id: args.attemptId },
    include: {
      test: { select: { id: true, titleBn: true, titleEn: true, durationMin: true, scaleTo: true, passScore: true, courseId: true, course: { select: { slug: true, titleBn: true } } } },
      items: { orderBy: { order: "asc" } },
    },
  });
  if (!attempt) return { ok: false as const, status: 404, error: "Attempt not found" };

  if (attempt.status === "SUBMITTED") {
    const review = await loadReviewInfo(attempt.items.map((i) => i.questionId));
    const durationMin = attempt.test.durationMin || 60;
    const timeSpentSec = attempt.timeSpentSec || 0;
    const overtimeSec = Math.max(0, timeSpentSec - durationMin * 60);
    return {
      ok: true as const,
      alreadySubmitted: true,
      result: {
        attemptId: attempt.id,
        testTitleBn: attempt.test.titleBn,
        testTitleEn: attempt.test.titleEn,
        courseSlug: attempt.test.course?.slug || null,
        courseTitle: attempt.test.course?.titleBn || null,
        candidateName: attempt.candidateName || "Candidate",
        candidatePhone: attempt.candidatePhone || null,
        candidateEmail: attempt.candidateEmail || null,
        submittedAt: (attempt.submittedAt || attempt.updatedAt).toISOString(),
        timeSpentSec,
        durationMin,
        overtimeSec,
        evaluation: {
          rawScore: Number(attempt.rawScore || 0),
          maxScore: Number(attempt.maxScore || 0),
          scaledScore: Number(attempt.scaledScore || 0),
          percentage: Number(attempt.maxScore || 0) > 0 ? Math.round((Number(attempt.rawScore || 0) / Number(attempt.maxScore || 1)) * 100) : 0,
          passed: Boolean(attempt.passed),
          cefrBand: attempt.cefrBand || "Fail",
          sectionScores: (attempt.sectionStats as any) || {},
          itemResults: attempt.items.map((it) => {
            const info = review.get(it.questionId);
            const snap: any = it.snapshot || {};
            return {
              questionId: it.questionId,
              sectionId: it.sectionId,
              order: it.order,
              marks: Number(it.marks || 0),
              awarded: Number(it.awarded || 0),
              isCorrect: Boolean(it.isCorrect),
              chosenOptionId: (it.response as any)?.selectedOptionId || null,
              correctOptionId: snapshotCorrectOption(it.snapshot) || info?.correct || "",
              explanationBn: info?.explanationBn || snap.explanationBn || null,
              transcriptJp: info?.transcriptJp || snap.transcriptJp || null,
              transcriptBn: info?.transcriptBn || snap.transcriptBn || null,
              prompt: info?.prompt || snap.prompt || null,
              promptBn: info?.promptBn ?? snap.promptBn ?? null,
              passage: info?.passage || snap.group?.passage || null,
              imageUrl: info?.imageUrl || snap.imageUrl || null,
              audioUrl: info?.audioUrl || snap.audioUrl || snap.group?.mediaUrl || null,
              options: info?.options || [],
            };
          }),
        },
      },
    };
  }

  const now = new Date();
  const expired = now > attempt.expiresAt;
  const answers = args.answers || {};
  const flagged = new Set(args.flaggedIds || []);

  const review = await loadReviewInfo(attempt.items.map((it) => it.questionId));

  const questions = attempt.items.map((it) => {
    const snap: any = it.snapshot || {};
    const info = review.get(it.questionId);
    const transcripts = snap.transcriptJp || snap.transcriptBn ? { jp: snap.transcriptJp, bn: snap.transcriptBn } : null;
    return {
      id: it.questionId,
      sectionId: it.sectionId,
      sectionTitle: snap.sectionTitle || it.sectionId,
      order: it.order,
      marks: Number(it.marks || 1),
      correctOptionId: snapshotCorrectOption(it.snapshot, info?.correct) || "",
      explanationBn: info?.explanationBn || snap.explanationBn || null,
      transcriptJp: info?.transcriptJp || transcripts?.jp || null,
      transcriptBn: info?.transcriptBn || transcripts?.bn || null,
      prompt: info?.prompt || snap.prompt || null,
      promptBn: info?.promptBn ?? snap.promptBn ?? null,
      passage: info?.passage || snap.group?.passage || null,
      imageUrl: info?.imageUrl || snap.imageUrl || null,
      audioUrl: info?.audioUrl || snap.audioUrl || snap.group?.mediaUrl || null,
    };
  });

  const evaluation = evaluateCbtAttempt({ submittedAnswers: answers, questions, scaleTo: attempt.test.scaleTo || 250, passScore: attempt.test.passScore || 200 });
  const durationMin = attempt.test.durationMin || 60;
  const rawTimeSpentSec = Number(args.timeSpentSec || 0) || Math.round((now.getTime() - attempt.startedAt.getTime()) / 1000);
  const timeSpentSec = Math.max(1, Math.min(rawTimeSpentSec, 24 * 3600));
  const overtimeSec = Math.max(0, timeSpentSec - durationMin * 60);

  const itemByQuestionId = new Map(attempt.items.map((i) => [i.questionId, i]));
  const itemRows = evaluation.itemResults
    .map((r) => {
      const item = itemByQuestionId.get(r.questionId);
      if (!item) return null;
      const stats = args.itemStats?.[r.questionId] || {};
      return {
        id: item.id,
        response: r.chosenOptionId ? { selectedOptionId: r.chosenOptionId } : null,
        isCorrect: r.isCorrect,
        awarded: r.awarded,
        flagged: flagged.has(r.questionId),
        timeSpentMs: Number.isFinite(stats.timeSpentMs) ? Math.max(0, Math.round(Number(stats.timeSpentMs))) : null,
        firstAnsweredMs: Number.isFinite(stats.firstAnsweredMs) ? Math.max(0, Math.round(Number(stats.firstAnsweredMs))) : null,
        answerChanges: Number.isFinite(stats.answerChanges) ? Math.max(0, Math.round(Number(stats.answerChanges))) : null,
      };
    })
    .filter((row): row is NonNullable<typeof row> => row !== null);

  const mergedAudit = args.audit && typeof args.audit === "object" ? { ...((attempt.audit as any) || {}), ...args.audit, submittedExpired: expired, overtimeSec } : { ...((attempt.audit as any) || {}), submittedExpired: expired, overtimeSec };

  const progressOps: any[] = [];
  if (attempt.userId && attempt.test.courseId) {
    progressOps.push(prisma.courseProgress.upsert({
      where: { userId_courseId: { userId: attempt.userId, courseId: attempt.test.courseId } },
      create: { userId: attempt.userId, courseId: attempt.test.courseId, progressPct: 0, completedTests: 1, lastActivityAt: now },
      update: { completedTests: { increment: 1 }, lastActivityAt: now },
    }));
  }

  const batchItemUpdate = itemRows.length
    ? [
        prisma.$executeRaw`
          UPDATE "AttemptItem" AS ai
          SET
            "response" = COALESCE(v.response, ai."response"),
            "isCorrect" = v."isCorrect",
            "awarded" = v."awarded",
            "flagged" = v."flagged",
            "timeSpentMs" = COALESCE(v."timeSpentMs", ai."timeSpentMs"),
            "firstAnsweredMs" = COALESCE(v."firstAnsweredMs", ai."firstAnsweredMs"),
            "answerChanges" = COALESCE(v."answerChanges", ai."answerChanges")
          FROM jsonb_to_recordset(${JSON.stringify(itemRows)}::jsonb) AS v(
            "id" text,
            "response" jsonb,
            "isCorrect" boolean,
            "awarded" numeric(5, 2),
            "flagged" boolean,
            "timeSpentMs" integer,
            "firstAnsweredMs" integer,
            "answerChanges" integer
          )
          WHERE ai."id" = v."id"
        `,
      ]
    : [];

  await prisma.$transaction([
    prisma.attempt.update({
      where: { id: attempt.id },
      data: {
        status: "SUBMITTED",
        submittedAt: now,
        rawScore: evaluation.rawScore,
        maxScore: evaluation.maxScore,
        scaledScore: evaluation.scaledScore,
        cefrBand: evaluation.cefrBand,
        passed: evaluation.passed,
        timeSpentSec,
        sectionStats: evaluation.sectionScores,
        audit: mergedAudit,
      },
    }),
    ...batchItemUpdate,
    ...progressOps,
  ]);

  return {
    ok: true as const,
    expired,
    result: {
      attemptId: attempt.id,
      testTitleBn: attempt.test.titleBn,
      testTitleEn: attempt.test.titleEn,
      courseSlug: attempt.test.course?.slug || null,
      courseTitle: attempt.test.course?.titleBn || null,
      candidateName: attempt.candidateName || "Candidate",
      candidatePhone: attempt.candidatePhone || null,
      candidateEmail: attempt.candidateEmail || null,
      submittedAt: now.toISOString(),
      timeSpentSec,
      durationMin,
      overtimeSec,
      evaluation: {
        ...evaluation,
        itemResults: evaluation.itemResults.map((r) => ({ ...r, options: review.get(r.questionId)?.options || [] })),
      },
    },
  };
}
