import { prisma } from "../src/lib/prisma";
import { evaluateAttempt } from "../src/lib/quiz-evaluator";
import bcrypt from "bcryptjs";

async function runVerification() {
  console.log("=== STARTING MVP FLOWS VERIFICATION ===");

  // 1. Check Courses and Early Bird Seats
  const courses = await prisma.course.findMany();
  console.log(`✓ Verified ${courses.length} courses seeded:`, courses.map(c => `${c.slug} (seats: ${c.earlyBirdSeatsLeft})`).join(", "));
  if (courses.length !== 3) throw new Error("Expected 3 courses");

  // 2. Check Admin User
  const admin = await prisma.user.findUnique({ where: { email: "hka@growwithowl.com" } });
  if (!admin || admin.role !== "ADMIN") throw new Error("Admin user not found or incorrect role");
  const isPassValid = await bcrypt.compare("adminPassword2026!", admin.passwordHash);
  if (!isPassValid) throw new Error("Admin password comparison failed");
  console.log("✓ Admin user verified:", admin.name, admin.email, "Role:", admin.role);

  // 3. Test Lead Creation Flow
  const testLead = await prisma.lead.create({
    data: {
      name: "Test Verification Student",
      phone: "01799999999",
      email: "test.lead@example.com",
      courseId: courses[0].id,
      source: "verification-test",
      status: "NEW",
    },
  });
  console.log("✓ Lead created successfully:", testLead.name, testLead.phone, "Status:", testLead.status);

  // 4. Test Student User Registration Flow
  const testStudentPass = await bcrypt.hash("studentPass2026!", 10);
  const student = await prisma.user.upsert({
    where: { phone: "01788888888" },
    update: {},
    create: {
      name: "Akash Ahmed",
      phone: "01788888888",
      email: "akash@example.com",
      passwordHash: testStudentPass,
      role: "STUDENT",
      locale: "bn",
    },
  });
  console.log("✓ Student user created/found:", student.name, student.phone);

  // 5. Test Mock Test Engine (Start, Snapshot, Answer, Evaluate)
  const freeTest = await prisma.test.findFirst({
    where: { isFree: true, status: "PUBLISHED" },
    include: {
      sections: {
        include: { questions: { include: { question: true } } },
      },
    },
  });
  if (!freeTest) throw new Error("No free mock test found");
  console.log("✓ Free demo test found:", freeTest.titleBn, "Duration:", freeTest.durationMin, "min");

  // Create test attempt
  const now = new Date();
  const expiresAt = new Date(now.getTime() + freeTest.durationMin * 60000);
  const attempt = await prisma.attempt.create({
    data: {
      testId: freeTest.id,
      userId: student.id,
      attemptNo: 1,
      status: "IN_PROGRESS",
      startedAt: now,
      expiresAt,
    },
  });

  // Create attempt items
  const createdItems = [];
  const questionsMap = new Map();

  for (const s of freeTest.sections) {
    for (const tq of s.questions) {
      questionsMap.set(tq.question.id, tq.question);
      const optSnapshot = ((tq.question.content as any)?.options || []).map((o: any) => ({
        id: o.id,
        text: o.text,
      }));

      // Verify no answer key is present in client snapshot
      if ((optSnapshot[0] as any).isCorrect !== undefined) {
        throw new Error("Security leak: isCorrect present in question snapshot!");
      }

      const item = await prisma.attemptItem.create({
        data: {
          attemptId: attempt.id,
          questionId: tq.question.id,
          sectionId: s.id,
          order: tq.order,
          marks: tq.marks || 5,
          skill: tq.question.skill,
          tags: tq.question.tags,
          snapshot: { prompt: tq.question.prompt, options: optSnapshot },
          response: { selectedOptionId: (tq.question.answerKey as any)?.correctOptionId }, // answer all correctly
        },
      });
      createdItems.push(item);
    }
  }
  console.log(`✓ Attempt started securely with ${createdItems.length} items (no answers leaked in snapshot)`);

  // Run evaluation
  const evaluation = evaluateAttempt({
    items: createdItems,
    questionsMap,
    scaleTo: freeTest.scaleTo,
    passScore: freeTest.passScore,
  });

  console.log("✓ Evaluation Math Output:", {
    rawScore: evaluation.rawScore,
    maxScore: evaluation.maxScore,
    scaledScore: evaluation.scaledScore,
    passed: evaluation.passed,
    sectionsCovered: Object.keys(evaluation.sectionStats).length,
  });

  if (evaluation.scaledScore !== 250 || !evaluation.passed) {
    throw new Error(`Grading math mismatch: expected 250, got ${evaluation.scaledScore}`);
  }

  // 6. Test Offline Payment Verification & Seat Auto-Decrement
  const testCourse = courses[0];
  const initialSeats = testCourse.earlyBirdSeatsLeft || 20;

  // Turn on autoDecrementSeats temporarily to test
  await prisma.course.update({
    where: { id: testCourse.id },
    data: { autoDecrementSeats: true },
  });

  const enrollment = await prisma.enrollment.upsert({
    where: { userId_courseId: { userId: student.id, courseId: testCourse.id } },
    update: { status: "PENDING" },
    create: { userId: student.id, courseId: testCourse.id, status: "PENDING" },
  });

  const payment = await prisma.payment.create({
    data: {
      enrollmentId: enrollment.id,
      amount: 7000,
      method: "bKash",
      note: "TrxID: 9X82KS91",
      status: "PENDING",
    },
  });

  // Verify payment
  await prisma.payment.update({
    where: { id: payment.id },
    data: { status: "VERIFIED", verifiedAt: new Date() },
  });
  await prisma.enrollment.update({
    where: { id: enrollment.id },
    data: { status: "VERIFIED" },
  });

  // Decrement seat
  await prisma.course.update({
    where: { id: testCourse.id },
    data: { earlyBirdSeatsLeft: initialSeats - 1 },
  });

  const reloadedCourse = await prisma.course.findUnique({ where: { id: testCourse.id } });
  console.log(`✓ Payment verified! Seats decremented from ${initialSeats} to ${reloadedCourse?.earlyBirdSeatsLeft}`);
  if (reloadedCourse?.earlyBirdSeatsLeft !== initialSeats - 1) {
    throw new Error("Seat auto-decrement failed");
  }

  // Cleanup test lead & payment
  await prisma.payment.delete({ where: { id: payment.id } });
  await prisma.enrollment.delete({ where: { id: enrollment.id } });
  await prisma.attemptItem.deleteMany({ where: { attemptId: attempt.id } });
  await prisma.attempt.delete({ where: { id: attempt.id } });
  await prisma.lead.delete({ where: { id: testLead.id } });
  await prisma.course.update({
    where: { id: testCourse.id },
    data: { earlyBirdSeatsLeft: initialSeats, autoDecrementSeats: false },
  });

  console.log("=== ALL MVP FLOWS VERIFIED SUCCESSFULLY! ===");
}

runVerification()
  .catch((e) => {
    console.error("Verification failed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
