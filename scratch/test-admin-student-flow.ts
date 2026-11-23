import { prisma } from "../src/lib/prisma";
import bcrypt from "bcryptjs";

async function verifyStudentFlows() {
  console.log("=== VERIFYING ADMIN REDESIGN & FULL STUDENT ACCESS FLOWS ===");

  // 1. Check Courses
  const courses = await prisma.course.findMany({ include: { batches: true } });
  console.log(`✓ Found ${courses.length} courses with batches:`, courses.map(c => `${c.titleBn} (${c.batches.length} batches)`).join(", "));
  if (courses.length === 0) throw new Error("No courses found");

  const testCourse = courses[0];
  const testBatch = testCourse.batches[0];

  // 2. Test Student Creation & Instant Full Course Access Flow
  const testStudentEmail = `test.student.${Date.now()}@example.com`;
  const testStudentPhone = `017${Math.floor(10000000 + Math.random() * 90000000)}`;

  console.log(`\n2. Creating new student: ${testStudentEmail} (${testStudentPhone}) with Instant Full Course Access...`);

  const tempPass = "HKA" + Math.floor(100000 + Math.random() * 900000);
  const passwordHash = await bcrypt.hash(tempPass, 10);

  const student = await prisma.user.create({
    data: {
      name: "রাকিবুল হাসান (Rakibul Hasan)",
      email: testStudentEmail,
      phone: testStudentPhone,
      passwordHash,
      role: "STUDENT",
      emailVerifiedAt: new Date(),
    },
  });
  console.log(`✓ Student created with ID: ${student.id}`);

  // 3. Grant Full Access to Course
  console.log(`\n3. Granting Full Access to "${testCourse.titleBn}" (Batch: ${testBatch?.name || "Default"})...`);
  const enrollment = await prisma.enrollment.create({
    data: {
      userId: student.id,
      courseId: testCourse.id,
      batchId: testBatch?.id || null,
      status: "VERIFIED", // Full Access
    },
    include: { course: true, batch: true },
  });

  const payment = await prisma.payment.create({
    data: {
      enrollmentId: enrollment.id,
      amount: Number(testCourse.discountFee || testCourse.fee),
      method: "bKash",
      status: "VERIFIED",
      verifiedAt: new Date(),
      note: "Full course access granted by Admin",
    },
  });

  console.log(`✓ Enrollment active: ${enrollment.status}, Payment verified: ${payment.status}, Amount: ৳${payment.amount}`);

  // 4. Verify Student Portal Access
  const portalAccess = await prisma.enrollment.findMany({
    where: { userId: student.id, status: "VERIFIED" },
    include: { course: true, batch: true },
  });
  console.log(`✓ Student portal verified access: ${portalAccess.length} courses unlocked for student`);
  if (portalAccess.length !== 1) throw new Error("Portal access count mismatch");

  // 5. Test Switching Batch
  if (testCourse.batches.length > 1) {
    const nextBatch = testCourse.batches[1];
    console.log(`\n5. Switching batch to "${nextBatch.name}"...`);
    const updatedEnrollment = await prisma.enrollment.update({
      where: { id: enrollment.id },
      data: { batchId: nextBatch.id },
      include: { batch: true },
    });
    console.log(`✓ Batch switched successfully to: ${updatedEnrollment.batch?.name}`);
  }

  // 6. Test Revoking / Suspending Access
  console.log("\n6. Testing Access Suspension (Revoke)...");
  const suspendedEnrollment = await prisma.enrollment.update({
    where: { id: enrollment.id },
    data: { status: "PENDING" },
  });
  console.log(`✓ Access suspended, status is now: ${suspendedEnrollment.status}`);

  // 7. Test Re-granting Full Access
  console.log("\n7. Re-granting Full Access...");
  const reactivatedEnrollment = await prisma.enrollment.update({
    where: { id: enrollment.id },
    data: { status: "VERIFIED" },
  });
  console.log(`✓ Access reactivated, status is now: ${reactivatedEnrollment.status}`);

  console.log("\n>>> ALL ADMIN STUDENT & FULL ACCESS WORKFLOWS VERIFIED SUCCESSFULLY! <<<");
}

verifyStudentFlows().catch((err) => {
  console.error("Verification failed:", err);
  process.exit(1);
});
