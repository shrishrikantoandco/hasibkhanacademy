import nodemailer from "nodemailer";

const host = process.env.SMTP_HOST || "spark.balancedserver.com";
const port = parseInt(process.env.SMTP_PORT || "465", 10);
const user = process.env.SMTP_USER || "hka@growwithowl.com";
const pass = process.env.SMTP_PASS || "3TQC=HV8pjgnE3W7";
const from = process.env.SMTP_FROM || '"Hasib Khan Academy" <hka@growwithowl.com>';
const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

export const mailer = nodemailer.createTransport({
  host,
  port,
  secure: port === 465, // true for 465, false for 587
  auth: {
    user,
    pass,
  },
});

export async function sendVerificationEmail(to: string, name: string, token: string) {
  const verifyUrl = `${appUrl}/api/auth/verify-email?token=${token}`;
  
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #E4DED3; border-radius: 8px; background-color: #FAF7F2; color: #1C1B1A;">
      <h2 style="color: #BC002D; margin-top: 0;">হাসিব খান একাডেমি — ইমেইল যাচাইকরণ</h2>
      <p>প্রিয় ${name},</p>
      <p>হাসিব খান একাডেমিতে আপনাকে স্বাগতম! আপনার অ্যাকাউন্টটি যাচাই করতে নিচের বাটনে ক্লিক করুন:</p>
      <div style="text-align: center; margin: 30px 0;">
        <a href="${verifyUrl}" style="background-color: #BC002D; color: #FFFFFF; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: bold; display: inline-block;">
          ইমেইল যাচাই করুন (Verify Email)
        </a>
      </div>
      <p style="font-size: 13px; color: #6B665E;">এই লিংকটি ২৪ ঘণ্টার মধ্যে কার্যকর থাকবে। আপনি যদি এই অনুরোধ না করে থাকেন, তবে এটি উপেক্ষা করুন।</p>
      <hr style="border: none; border-top: 1px solid #E4DED3; margin: 20px 0;" />
      <p style="font-size: 12px; color: #6B665E; text-align: center;">হাসিব খান একাডেমি | Hasib Khan Academy</p>
    </div>
  `;

  try {
    const info = await mailer.sendMail({
      from,
      to,
      subject: "হাসিব খান একাডেমি — ইমেইল যাচাইকরণ",
      html,
    });
    return { success: true, messageId: info.messageId };
  } catch (err: unknown) {
    const error = err as Error;
    console.error("[Mailer Error] sendVerificationEmail:", error);
    return { success: false, error: error.message };
  }
}

export async function sendWelcomeEmail({
  to,
  name,
  courseTitle,
  batchName,
  meetLink,
  tempPassword,
}: {
  to: string;
  name: string;
  courseTitle: string;
  batchName?: string;
  meetLink?: string;
  tempPassword?: string;
}) {
  const loginUrl = `${appUrl}/login`;

  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #E4DED3; border-radius: 8px; background-color: #FAF7F2; color: #1C1B1A;">
      <h2 style="color: #BC002D; margin-top: 0;">হাসিব খান একাডেমি — ভর্তির নিশ্চয়তা</h2>
      <p>অভিনন্দন <strong>${name}</strong>!</p>
      <p>আপনার পেমেন্ট সফলভাবে যাচাই করা হয়েছে এবং আপনি <strong>${courseTitle}</strong> কোর্সে সফলভাবে ভর্তি হয়েছেন।</p>
      
      <div style="background-color: #FFFFFF; border: 1px solid #E4DED3; border-radius: 6px; padding: 16px; margin: 20px 0;">
        <h3 style="margin-top: 0; color: #BC002D; font-size: 16px;">আপনার ভর্তির বিবরণ:</h3>
        <p style="margin: 6px 0;"><strong>কোর্স:</strong> ${courseTitle}</p>
        ${batchName ? `<p style="margin: 6px 0;"><strong>ব্যাচ:</strong> ${batchName}</p>` : ""}
        ${meetLink ? `<p style="margin: 6px 0;"><strong>গুগল মিট লিংক:</strong> <a href="${meetLink}" target="_blank" style="color: #BC002D;">${meetLink}</a></p>` : ""}
        ${tempPassword ? `<p style="margin: 6px 0; color: #8C1D18;"><strong>আপনার লগইন পাসওয়ার্ড:</strong> <code>${tempPassword}</code> (লগইন করার পর পাসওয়ার্ড পরিবর্তন করুন)</p>` : ""}
      </div>

      <div style="text-align: center; margin: 30px 0;">
        <a href="${loginUrl}" style="background-color: #BC002D; color: #FFFFFF; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: bold; display: inline-block;">
          স্টুডেন্ট পোর্টালে লগইন করুন
        </a>
      </div>

      <p>পোর্টালে লগইন করে আপনি আপনার কোর্সের শিডিউল, ক্লাস ম্যাটেরিয়াল (PDF ও রেকর্ডিং) এবং এসাইন করা মক টেস্ট দেখতে পাবেন।</p>
      <hr style="border: none; border-top: 1px solid #E4DED3; margin: 20px 0;" />
      <p style="font-size: 12px; color: #6B665E; text-align: center;">হাসিব খান একাডেমি | Hasib Khan Academy</p>
    </div>
  `;

  try {
    const info = await mailer.sendMail({
      from,
      to,
      subject: `ভর্তি নিশ্চিতকরণ — ${courseTitle} | হাসিব খান একাডেমি`,
      html,
    });
    return { success: true, messageId: info.messageId };
  } catch (err: unknown) {
    const error = err as Error;
    console.error("[Mailer Error] sendWelcomeEmail:", error);
    return { success: false, error: error.message };
  }
}
