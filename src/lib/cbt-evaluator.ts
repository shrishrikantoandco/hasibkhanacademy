export interface CbtEvaluationResult {
  rawScore: number;
  maxScore: number;
  scaledScore: number;
  percentage: number;
  passed: boolean;
  cefrBand: "Pass — A2.2" | "Pass — A2.1" | "Pass — A1" | "Fail";
  sectionScores: Record<
    string,
    {
      title: string;
      earned: number;
      total: number;
      percentage: number;
      correctCount: number;
      questionCount: number;
    }
  >;
  itemResults: Array<{
    questionId: string;
    sectionId: string;
    order: number;
    marks: number;
    awarded: number;
    isCorrect: boolean;
    chosenOptionId: string | null;
    correctOptionId: string;
    explanationBn?: string | null;
    transcriptJp?: string | null;
    transcriptBn?: string | null;
    prompt?: string | null;
    promptBn?: string | null;
    passage?: string | null;
    imageUrl?: string | null;
    audioUrl?: string | null;
    options?: Array<{ id: string; text: string; romaji?: string | null; bn?: string | null; imageUrl?: string | null }>;
  }>;
}

export function evaluateCbtAttempt({
  submittedAnswers,
  questions,
  scaleTo = 250,
  passScore = 200,
}: {
  submittedAnswers: Record<string, string>; // { [questionId]: chosenOptionId }
  questions: Array<{
    id: string;
    sectionId: string;
    sectionTitle: string;
    order: number;
    marks: number;
    correctOptionId: string;
    explanationBn?: string | null;
    transcriptJp?: string | null;
    transcriptBn?: string | null;
    prompt?: string | null;
    promptBn?: string | null;
    passage?: string | null;
    imageUrl?: string | null;
    audioUrl?: string | null;
  }>;
  scaleTo?: number;
  passScore?: number;
}): CbtEvaluationResult {
  let rawScore = 0;
  let maxScore = 0;

  const sectionScores: CbtEvaluationResult["sectionScores"] = {};
  const itemResults: CbtEvaluationResult["itemResults"] = [];

  for (const q of questions) {
    const qMarks = Number(q.marks || 1);
    maxScore += qMarks;

    if (!sectionScores[q.sectionId]) {
      sectionScores[q.sectionId] = {
        title: q.sectionTitle,
        earned: 0,
        total: 0,
        percentage: 0,
        correctCount: 0,
        questionCount: 0,
      };
    }
    sectionScores[q.sectionId].total += qMarks;
    sectionScores[q.sectionId].questionCount += 1;

    const chosenOptionId = submittedAnswers[q.id] || null;
    const isCorrect = Boolean(
      chosenOptionId &&
        q.correctOptionId &&
        chosenOptionId.trim().toUpperCase() === q.correctOptionId.trim().toUpperCase()
    );

    const awarded = isCorrect ? qMarks : 0;
    if (isCorrect) {
      rawScore += qMarks;
      sectionScores[q.sectionId].earned += qMarks;
      sectionScores[q.sectionId].correctCount += 1;
    }

    itemResults.push({
      questionId: q.id,
      sectionId: q.sectionId,
      order: q.order,
      marks: qMarks,
      awarded,
      isCorrect,
      chosenOptionId,
      correctOptionId: q.correctOptionId,
      explanationBn: q.explanationBn,
      transcriptJp: q.transcriptJp,
      transcriptBn: q.transcriptBn,
      prompt: q.prompt,
      promptBn: q.promptBn,
      passage: q.passage,
      imageUrl: q.imageUrl,
      audioUrl: q.audioUrl,
    });
  }

  // Calculate percentages per section
  for (const secId in sectionScores) {
    const s = sectionScores[secId];
    s.percentage = s.total > 0 ? Math.round((s.earned / s.total) * 100) : 0;
  }

  const scaledScore = Math.round(rawScore);
  const percentage = maxScore > 0 ? Math.round((rawScore / maxScore) * 100) : 0;

  // Japan Foundation CEFR Scale Benchmark (250 scale)
  let cefrBand: CbtEvaluationResult["cefrBand"] = "Fail";
  if (scaledScore >= 200) {
    cefrBand = "Pass — A2.2"; // Eligible for Tokutei Ginou SSW Visa
  } else if (scaledScore >= 175) {
    cefrBand = "Pass — A2.1";
  } else if (scaledScore >= 145) {
    cefrBand = "Pass — A1";
  }

  return {
    rawScore,
    maxScore,
    scaledScore,
    percentage,
    passed: scaledScore >= passScore,
    cefrBand,
    sectionScores,
    itemResults,
  };
}
