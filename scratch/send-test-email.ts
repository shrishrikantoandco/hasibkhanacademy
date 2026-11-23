import dotenv from "dotenv";
dotenv.config();

import { sendVerificationEmail, sendWelcomeEmail } from "../src/lib/mailer";

async function main() {
  const recipient = "joychandraud@gmail.com";
  console.log(`Sending test email to ${recipient}...`);

  console.log("\n1. Sending Verification Email (with Noto Serif Bengali)...");
  const res1 = await sendVerificationEmail(
    recipient,
    "Joy Chandra",
    "test-token-" + Date.now()
  );
  console.log("Verification email result:", res1);

  console.log("\n2. Sending Course Welcome / Enrollment Email...");
  const res2 = await sendWelcomeEmail({
    to: recipient,
    name: "Joy Chandra",
    courseTitle: "JFT-Basic ও JLPT N5 পূর্ণাঙ্গ প্রস্তুতি কোর্স",
    batchName: "ব্যাচ ০৩ (শনি-সোম-বুধ রাত ৮:৩০)",
    meetLink: "https://meet.google.com/abc-defg-hij",
    tempPassword: "HKA" + Math.floor(100000 + Math.random() * 900000),
  });
  console.log("Welcome email result:", res2);

  if (res1.success && res2.success) {
    console.log("\n>>> Both test emails successfully dispatched via SMTP! <<<");
  } else {
    console.error("\n>>> Email dispatch had errors. <<<");
    process.exit(1);
  }
}

main().catch((err) => {
  console.error("Fatal:", err);
  process.exit(1);
});
