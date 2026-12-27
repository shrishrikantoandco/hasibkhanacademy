/**
 * Pure helpers for flexible mark distribution across test sections and questions.
 * All marks are rounded to 2 decimal places (matching Prisma Decimal(5, 2))
 * while preserving the exact target total wherever mathematically possible.
 */

export interface MarkDistributionSection {
  id: string;
  questionIds: string[];
}

export function roundMarks(value: number): number {
  if (!Number.isFinite(value) || value < 0) return 0;
  return Math.min(999.99, Math.round(value * 100) / 100);
}

/**
 * Splits `total` evenly across `count` items to 2 decimal places,
 * distributing any ±0.01 rounding remainder across the first items
 * so that `sum(result) === roundMarks(total)` (unless clamped by 999.99).
 */
export function splitTotalEvenly(total: number, count: number): number[] {
  if (count <= 0) return [];
  const safeTotal = Math.max(0, Number.isFinite(total) ? total : 0);
  const totalCents = Math.round(safeTotal * 100);
  const baseCents = Math.floor(totalCents / count);
  const remainder = totalCents - baseCents * count;

  return Array.from({ length: count }, (_, idx) => {
    const cents = baseCents + (idx < remainder ? 1 : 0);
    return Math.min(999.99, cents / 100);
  });
}

/**
 * Splits `targetTotal` evenly across every question in the test.
 */
export function distributeAcrossAllQuestions(
  sections: MarkDistributionSection[],
  targetTotal: number
): Record<string, number> {
  const allIds = sections.flatMap((s) => s.questionIds);
  const shares = splitTotalEvenly(targetTotal, allIds.length);
  const result: Record<string, number> = {};
  allIds.forEach((id, idx) => {
    result[id] = shares[idx] ?? 0;
  });
  return result;
}

/**
 * Splits `targetTotal` equally across non-empty sections,
 * then splits each section's share evenly across its questions.
 */
export function distributeAcrossSectionsEqually(
  sections: MarkDistributionSection[],
  targetTotal: number
): Record<string, number> {
  const nonEmpty = sections.filter((s) => s.questionIds.length > 0);
  const sectionTotals = splitTotalEvenly(targetTotal, nonEmpty.length);
  const result: Record<string, number> = {};

  nonEmpty.forEach((sec, sIdx) => {
    const secShares = splitTotalEvenly(sectionTotals[sIdx] ?? 0, sec.questionIds.length);
    sec.questionIds.forEach((qId, qIdx) => {
      result[qId] = secShares[qIdx] ?? 0;
    });
  });

  return result;
}

/**
 * Splits a custom `sectionTargetTotal` evenly across the given section's questions.
 */
export function distributeSectionTotal(
  questionIds: string[],
  sectionTargetTotal: number
): Record<string, number> {
  const shares = splitTotalEvenly(sectionTargetTotal, questionIds.length);
  const result: Record<string, number> = {};
  questionIds.forEach((id, idx) => {
    result[id] = shares[idx] ?? 0;
  });
  return result;
}
