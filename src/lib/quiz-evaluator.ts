import { AttemptItem, Question, SkillType } from "@prisma/client";

export interface EvaluationResult {
  rawScore: number;
  maxScore: number;
  scaledScore: number;
  passed: boolean;
  sectionStats: Record<string, { total: number; correct: number; awarded: number; max: number }>;
  skillStats: Record<string, { total: number; correct: number; awarded: number; max: number }>;
  tagStats: Record<string, { total: number; correct: number }>;
  itemUpdates: Array<{
    id: string;
    isCorrect: boolean;
    awarded: number;
  }>;
}

export function evaluateAttempt({
  items,
  questionsMap,
  scaleTo = 250,
  passScore = 200,
}: {
  items: AttemptItem[];
  questionsMap: Map<string, Question>;
  scaleTo?: number;
  passScore?: number;
}): EvaluationResult {
  let rawScore = 0;
  let maxScore = 0;

  const sectionStats: Record<string, { total: number; correct: number; awarded: number; max: number }> = {};
  const skillStats: Record<string, { total: number; correct: number; awarded: number; max: number }> = {};
  const tagStats: Record<string, { total: number; correct: number }> = {};
  const itemUpdates: Array<{ id: string; isCorrect: boolean; awarded: number }> = [];

  for (const item of items) {
    const question = questionsMap.get(item.questionId);
    const marks = Number(item.marks || 1);
    maxScore += marks;

    // Initialize stats buckets
    if (!sectionStats[item.sectionId]) {
      sectionStats[item.sectionId] = { total: 0, correct: 0, awarded: 0, max: 0 };
    }
    sectionStats[item.sectionId].total += 1;
    sectionStats[item.sectionId].max += marks;

    const skillKey = item.skill as string;
    if (!skillStats[skillKey]) {
      skillStats[skillKey] = { total: 0, correct: 0, awarded: 0, max: 0 };
    }
    skillStats[skillKey].total += 1;
    skillStats[skillKey].max += marks;

    for (const tag of item.tags) {
      if (!tagStats[tag]) {
        tagStats[tag] = { total: 0, correct: 0 };
      }
      tagStats[tag].total += 1;
    }

    let isCorrect = false;
    let awarded = 0;

    if (question && question.answerKey) {
      const answerKey = question.answerKey as { correctOptionId?: string; correctOptionIds?: string[] };
      const response = item.response as { selectedOptionId?: string; selectedOptionIds?: string[] } | null;

      if (response && answerKey) {
        if (answerKey.correctOptionId && response.selectedOptionId) {
          isCorrect = answerKey.correctOptionId.trim() === response.selectedOptionId.trim();
        } else if (Array.isArray(answerKey.correctOptionIds) && Array.isArray(response.selectedOptionIds)) {
          const sortedKey = [...answerKey.correctOptionIds].sort().join(",");
          const sortedResp = [...response.selectedOptionIds].sort().join(",");
          isCorrect = sortedKey === sortedResp;
        }
      }
    }

    if (isCorrect) {
      awarded = marks;
      rawScore += marks;
      sectionStats[item.sectionId].correct += 1;
      skillStats[skillKey].correct += 1;
      for (const tag of item.tags) {
        tagStats[tag].correct += 1;
      }
    }

    sectionStats[item.sectionId].awarded += awarded;
    skillStats[skillKey].awarded += awarded;

    itemUpdates.push({
      id: item.id,
      isCorrect,
      awarded,
    });
  }

  const scaledScore = maxScore > 0 ? Math.round((rawScore / maxScore) * scaleTo) : 0;
  const passed = scaledScore >= passScore;

  return {
    rawScore,
    maxScore,
    scaledScore,
    passed,
    sectionStats,
    skillStats,
    tagStats,
    itemUpdates,
  };
}
