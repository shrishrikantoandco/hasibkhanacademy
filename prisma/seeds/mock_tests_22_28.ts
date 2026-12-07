/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * Seeds JFT-Basic mock tests 22-28 from prisma/seeds/data/mock_test_<N>.json.
 *
 * Idempotent: deterministic Test/Section/Group/Question/TestQuestion IDs are
 * upserted. Stale sections are recreated; stale questions are deleted only when
 * no AttemptItem references them, so past attempts are never destroyed.
 *
 * Run: pnpm seed:mocks
 * Verify: pnpm seed:mocks -- --verify
 */
import fs from "node:fs";
import path from "node:path";
import { PrismaClient, GroupKind, QuestionType, SkillType, type Prisma } from "@prisma/client";
import {
  MANIFEST_PATH,
  PROJECT_ROOT,
  TEST_NUMBERS,
  loadEnv,
  mockDataPath,
  readJson,
} from "../../scripts/mock/source";
import type { MediaManifest, MockSectionKey, MockTest } from "../../scripts/mock/types";

const SKILL_BY_SECTION: Record<MockSectionKey, SkillType> = {
  vocabulary: SkillType.VOCABULARY,
  conversation: SkillType.CONVERSATION,
  listening: SkillType.LISTENING,
  reading: SkillType.READING,
};

function pad(value: number, length = 3): string {
  return String(value).padStart(length, "0");
}

function resolveAsset(rel: string | null, manifest: MediaManifest): string | null {
  if (!rel) return null;
  const entry = manifest.assets[rel];
  if (entry?.url) return entry.url;
  return `/${rel}`;
}

function loadManifest(): MediaManifest {
  if (!fs.existsSync(MANIFEST_PATH)) return { generatedAt: new Date(0).toISOString(), assets: {} };
  return readJson<MediaManifest>(MANIFEST_PATH);
}

/** Small worker pool: remote-DB latency dominates, so a handful of parallel upserts is much faster. */
async function runPool<T>(items: T[], worker: (item: T, index: number) => Promise<void>, concurrency = 8): Promise<void> {
  let cursor = 0;
  const size = Math.min(concurrency, items.length);
  await Promise.all(
    Array.from({ length: size }, async () => {
      while (cursor < items.length) {
        const index = cursor++;
        await worker(items[index], index);
      }
    })
  );
}

export async function seedMockTests22To28(prisma: PrismaClient, courseId?: string) {
  const manifest = loadManifest();
  const missingAssets = new Set<string>();
  let totalQuestions = 0;

  for (const n of TEST_NUMBERS) {
    const file = mockDataPath(n);
    if (!fs.existsSync(file)) {
      console.warn(`[mock ${n}] ${path.relative(PROJECT_ROOT, file)} not found - run pnpm scrape:mocks first.`);
      continue;
    }
    const data = readJson<MockTest>(file);
    console.log(`\nSeeding ${data.id} (${data.titleEn})...`);

    const testFields = {
      titleBn: data.titleBn,
      titleEn: data.titleEn,
      kind: data.kind,
      durationMin: data.durationMin,
      scaleTo: data.scaleTo,
      passScore: data.passScore,
      isFree: false,
      status: "PUBLISHED",
      ...(courseId ? { courseId } : {}),
    };
    await prisma.test.upsert({
      where: { id: data.id },
      update: testFields,
      create: { id: data.id, ...testFields },
    });

    // Recreate sections. Cascades remove the old TestQuestion links only.
    await prisma.testSection.deleteMany({ where: { testId: data.id } });

    const sectionIds = new Map<string, string>();
    await Promise.all(
      data.sections.map(async (section, i) => {
        const created = await prisma.testSection.create({
          data: {
            id: section.id,
            testId: data.id,
            title: section.title,
            order: i + 1,
            skill: SKILL_BY_SECTION[section.key],
            instructions: section.instructions,
          },
        });
        sectionIds.set(section.id, created.id);
      })
    );

    // Groups (shared listening audio / reading passages).
    const groupMedia = new Map<string, string | null>();
    await runPool(
      data.groups,
      async (group) => {
        const mediaUrl = group.kind === "AUDIO" ? resolveAsset(group.audio, manifest) : null;
        if (group.audio && !manifest.assets[group.audio]?.url) missingAssets.add(group.audio);
        groupMedia.set(group.id, mediaUrl);
        const groupFields = {
          kind: group.kind === "AUDIO" ? GroupKind.AUDIO : GroupKind.PASSAGE,
          passage: group.passage,
          mediaUrl,
          playLimit: 2,
          transcripts: group.transcripts ? JSON.stringify(group.transcripts) : null,
        };
        await prisma.questionGroup.upsert({
          where: { id: group.id },
          update: groupFields,
          create: { id: group.id, ...groupFields },
        });
      },
      6
    );

    // Questions + TestQuestion links.
    const currentQuestionIds: string[] = [];
    const questionJobs = data.sections.flatMap((section) =>
      section.questions.map((question) => ({ section, question }))
    );
    await runPool(
      questionJobs,
      async ({ section, question }) => {
        currentQuestionIds.push(question.id);
        const imageUrl = resolveAsset(question.image, manifest);
        if (question.image && !manifest.assets[question.image]?.url) missingAssets.add(question.image);
        const audioUrl = question.groupId ? groupMedia.get(question.groupId) || null : null;

        const questionFields = {
          type: QuestionType.MCQ_SINGLE,
          skill: SKILL_BY_SECTION[section.key],
          difficulty: 1,
          tags: ["jft-basic-a2", `mock-${n}`, `mock-${n}-${question.sourceId}`],
          groupId: question.groupId,
          prompt: question.prompt,
          promptBn: question.promptBn,
          imageUrl,
          audioUrl,
          content: { options: question.options } as unknown as Prisma.InputJsonValue,
          answerKey: { correctOptionId: question.correctOptionId } as Prisma.InputJsonValue,
          explanationBn: question.explanationBn,
          defaultMarks: question.marks,
          status: "PUBLISHED" as const,
        };
        await prisma.question.upsert({
          where: { id: question.id },
          update: questionFields,
          create: { id: question.id, ...questionFields },
        });

        const tqId = `tq_mock${n}_${pad(question.order)}`;
        const tqFields = {
          sectionId: sectionIds.get(section.id)!,
          questionId: question.id,
          order: question.order,
          marks: question.marks,
        };
        await prisma.testQuestion.upsert({
          where: { id: tqId },
          update: tqFields,
          create: { id: tqId, ...tqFields },
        });
      },
      8
    );

    // Remove stale questions from earlier runs (never touch ones with attempt history).
    const staleQuestions = await prisma.question.findMany({
      where: { tags: { has: `mock-${n}` }, id: { notIn: currentQuestionIds } },
      select: { id: true, _count: { select: { attemptItems: true } } },
    });
    const deletable = staleQuestions.filter((q) => q._count.attemptItems === 0).map((q) => q.id);
    if (deletable.length) {
      await prisma.question.deleteMany({ where: { id: { in: deletable } } });
      console.log(`  removed ${deletable.length} stale question(s)`);
    }
    if (staleQuestions.length > deletable.length) {
      console.warn(
        `  kept ${staleQuestions.length - deletable.length} stale question(s) referenced by attempt history`
      );
    }

    const currentGroupIds = data.groups.map((g) => g.id);
    const staleGroups = await prisma.questionGroup.findMany({
      where: {
        AND: [{ id: { startsWith: `grp_mock${n}_` } }, { id: { notIn: currentGroupIds } }],
      },
      select: { id: true, _count: { select: { questions: true } } },
    });
    const emptyGroups = staleGroups.filter((g) => g._count.questions === 0).map((g) => g.id);
    if (emptyGroups.length) {
      await prisma.questionGroup.deleteMany({ where: { id: { in: emptyGroups } } });
    }

    totalQuestions += currentQuestionIds.length;
    console.log(`  ${currentQuestionIds.length} questions, ${data.groups.length} groups, 4 sections`);
  }

  if (missingAssets.size) {
    console.warn(
      `\n[warn] ${missingAssets.size} asset(s) have no Cloudinary URL yet (run pnpm upload:mocks). Local fallback paths were used:\n  ${[
        ...missingAssets,
      ]
        .slice(0, 10)
        .join("\n  ")}`
    );
  }
  console.log(`\nSeeding complete: ${totalQuestions} questions across ${TEST_NUMBERS.length} tests.`);
}

// ---------------------------------------------------------------------------
// Verification
// ---------------------------------------------------------------------------

async function verify(prisma: PrismaClient): Promise<boolean> {
  let allOk = true;
  for (const n of TEST_NUMBERS) {
    const data = readJson<MockTest>(mockDataPath(n));
    const expected = data.sections.reduce((acc, s) => acc + s.questions.length, 0);
    const db = await prisma.test.findUnique({
      where: { id: data.id },
      include: {
        sections: {
          include: {
            questions: { include: { question: { include: { group: true } } } },
          },
        },
      },
    });
    let ok = true;
    const fail = (msg: string) => {
      ok = false;
      allOk = false;
      console.error(`  FAIL ${data.id}: ${msg}`);
    };
    if (!db) {
      fail("test missing");
      continue;
    }
    if (db.status !== "PUBLISHED") fail(`status=${db.status}`);
    if (db.sections.length !== 4) fail(`sections=${db.sections.length} (expected 4)`);
    const tqs = db.sections.flatMap((s) => s.questions);
    if (tqs.length !== expected) fail(`questions=${tqs.length} (expected ${expected})`);
    const marks = tqs.reduce((acc, tq) => acc + Math.round(Number(tq.marks || 0) * 100), 0);
    if (marks !== 25000) fail(`marks=${marks / 100} (expected 250.00)`);
    for (const tq of tqs) {
      const q = tq.question;
      const options: any[] = Array.isArray((q.content as any)?.options) ? (q.content as any).options : [];
      const correct = (q.answerKey as any)?.correctOptionId;
      if (!options.some((o) => o.id === correct)) fail(`${q.id}: answer ${correct} not among options`);
      const audio = q.audioUrl || q.group?.mediaUrl || null;
      if (q.skill === SkillType.LISTENING && !audio) fail(`${q.id}: listening question without audio`);
      if (q.skill !== SkillType.LISTENING && audio) fail(`${q.id}: non-listening question has audio`);
      if (q.skill !== SkillType.LISTENING && q.group?.mediaUrl) fail(`${q.id}: group mediaUrl leaks audio`);
    }
    console.log(
      `${data.id}: ${ok ? "PASS" : "FAIL"} (${tqs.length}/${expected} questions, marks ${marks / 100}, sections ${db.sections.length})`
    );
  }
  return allOk;
}

// ---------------------------------------------------------------------------
// CLI
// ---------------------------------------------------------------------------

async function main() {
  loadEnv();
  const prisma = new PrismaClient();
  try {
    if (process.argv.includes("--verify")) {
      const ok = await verify(prisma);
      if (!ok) process.exitCode = 1;
      else console.log("\nAll JFT mock tests 22-28 verified.");
      return;
    }
    const course = await prisma.course.findUnique({ where: { slug: "jft-pro-mock-test" } });
    if (!course) console.warn("Course jft-pro-mock-test not found; seeding tests without a course link.");
    await seedMockTests22To28(prisma, course?.id);
    const ok = await verify(prisma);
    if (!ok) process.exitCode = 1;
  } finally {
    await prisma.$disconnect();
  }
}

if (typeof require !== "undefined" && require.main === module) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
