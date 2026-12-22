import nodemailer from "nodemailer";

const host = process.env.SMTP_HOST || "spark.balancedserver.com";
const port = parseInt(process.env.SMTP_PORT || "465", 10);
const user = process.env.SMTP_USER || "hka@growwithowl.com";
const pass = process.env.SMTP_PASS || "";
const from = process.env.SMTP_FROM || '"Hasib Khan Academy" <hka@growwithowl.com>';
const replyTo = "hasibkhan.jpl@gmail.com";
const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export const mailer = nodemailer.createTransport({
  host,
  port,
  secure: port === 465, // true for 465, false for 587
  auth: {
    user,
    pass,
  },
});

// Common email wrapper with Noto Serif Bengali and Plus Jakarta Sans typography
function buildEmailTemplate({
  headerTitle,
  contentHtml,
}: {
  headerTitle: string;
  contentHtml: string;
}) {
  return `<!DOCTYPE html>
<html lang="bn">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${headerTitle}</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Noto+Serif+Bengali:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@500;600;700&display=swap" rel="stylesheet">
  <style>
    @import url('https://fonts.googleapis.com/css2?family=Noto+Serif+Bengali:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@500;600;700&display=swap');
    body, p, h1, h2, h3, h4, td, div {
      font-family: 'Noto Serif Bengali', 'Kalpurush', 'SolaimanLipi', 'Nikosh', 'Vrinda', serif, system-ui;
    }
    .latin-text, .btn {
      font-family: 'Plus Jakarta Sans', 'Noto Serif Bengali', system-ui, sans-serif;
    }
  </style>
</head>
<body style="margin: 0; padding: 24px 12px; background-color: #FAF7F2; -webkit-font-smoothing: antialiased; font-family: 'Noto Serif Bengali', 'Kalpurush', 'SolaimanLipi', 'Nikosh', serif, system-ui; color: #1C1B1A; line-height: 1.75;">
  <div style="max-width: 580px; margin: 0 auto; background-color: #FFFFFF; border: 1px solid #E4DED3; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 16px rgba(0,0,0,0.04);">
    <!-- Header with Red Banner Accent -->
    <div style="background: linear-gradient(135deg, #BC002D 0%, #900022 100%); padding: 24px 28px; text-align: left;">
      <div style="display: inline-block; background: rgba(255,255,255,0.18); border-radius: 6px; padding: 4px 10px; font-size: 11px; color: #FFFFFF; font-weight: 700; letter-spacing: 0.5px; text-transform: uppercase; margin-bottom: 8px;">
        হাসিব খান একাডেমি • 日本語
      </div>
      <h1 style="margin: 0; color: #FFFFFF; font-size: 22px; font-weight: 700; font-family: 'Noto Serif Bengali', serif; line-height: 1.4;">
        ${headerTitle}
      </h1>
      <p style="margin: 4px 0 0 0; color: rgba(255,255,255,0.85); font-size: 12px; font-family: 'Plus Jakarta Sans', sans-serif;">
        Hasib Khan Academy — Japanese Language & JFT-Basic
      </p>
    </div>

    <!-- Body Content -->
    <div style="padding: 28px 24px; font-size: 15px; color: #1C1B1A; line-height: 1.75;">
      ${contentHtml}
    </div>

    <!-- Footer -->
    <div style="background-color: #FAF7F2; border-top: 1px solid #E4DED3; padding: 18px 24px; text-align: center; font-size: 12px; color: #6B665E; line-height: 1.6;">
      <p style="margin: 0 0 6px 0; font-weight: 600; color: #1C1B1A;">হাসিব খান একাডেমি (Hasib Khan Academy)</p>
      <p style="margin: 0;">জাপানি ভাষা ও JFT-Basic / JLPT N5 স্পেশালাইজড প্রস্তুতি প্ল্যাটফর্ম</p>
      <p style="margin: 8px 0 0 0; font-size: 11px; color: #8F8A80;">
        প্রয়োজনে যোগাযোগ করুন: <a href="mailto:hasibkhan.jpl@gmail.com" style="color: #BC002D; text-decoration: none;">hasibkhan.jpl@gmail.com</a> | ঢাকা, বাংলাদেশ
      </p>
    </div>
  </div>
</body>
</html>`;
}

export async function sendVerificationEmail(to: string, name: string, token: string) {
  const verifyUrl = `${appUrl}/api/auth/verify-email?token=${encodeURIComponent(token)}`;
  const safeName = escapeHtml(name);
  const safeVerifyUrl = escapeHtml(verifyUrl);

  const contentHtml = `
    <p style="margin-top: 0; font-size: 16px;">হ্যালো <strong>${safeName}</strong>,</p>
    <p>হাসিব খান একাডেমিতে স্বাগতম! আপনার অ্যাকাউন্টটি চালু ও ইমেইল ভেরিফাই করতে নিচের বাটনে ক্লিক করুন:</p>

    <div style="text-align: center; margin: 32px 0;">
      <a href="${safeVerifyUrl}" style="background-color: #BC002D; color: #FFFFFF; padding: 14px 28px; text-decoration: none; border-radius: 8px; font-weight: 700; font-size: 15px; display: inline-block; font-family: 'Noto Serif Bengali', 'Plus Jakarta Sans', sans-serif; box-shadow: 0 2px 8px rgba(188, 0, 45, 0.25);">
        ইমেইল ভেরিফাই করুন
      </a>
    </div>

    <div style="background-color: #FAF7F2; border: 1px solid #E4DED3; border-radius: 8px; padding: 12px 16px; margin: 24px 0; font-size: 13px; color: #6B665E;">
      <p style="margin: 0;">বাটন কাজ না করলে নিচের লিংকটি কপি করে ব্রাউজারে ওপেন করুন:</p>
      <p style="margin: 6px 0 0 0; word-break: break-all;">
        <a href="${safeVerifyUrl}" style="color: #BC002D; text-decoration: underline;">${safeVerifyUrl}</a>
      </p>
    </div>

    <p style="font-size: 13px; color: #6B665E; margin-bottom: 0;">
      এই লিংকটি ২৪ ঘণ্টা কাজ করবে। আপনি এই অনুরোধ না করে থাকলে মেইলটি ইগনোর করতে পারেন।
    </p>
  `;

  const html = buildEmailTemplate({
    headerTitle: "ইমেইল ভেরিফিকেশন",
    contentHtml,
  });

  try {
    const info = await mailer.sendMail({
      from,
      replyTo,
      to,
      subject: "হাসিব খান একাডেমি — ইমেইল ভেরিফাই করুন",
      html,
    });
    return { success: true, messageId: info.messageId };
  } catch (err: unknown) {
    const error = err as Error;
    console.error("[Mailer Error] sendVerificationEmail:", error);
    return { success: false, error: error.message };
  }
}

export async function sendResetEmail(to: string, name: string, token: string) {
  const resetUrl = `${appUrl}/reset-password?token=${encodeURIComponent(token)}`;
  const safeName = escapeHtml(name);
  const safeResetUrl = escapeHtml(resetUrl);
  const contentHtml = `
    <p style="margin-top: 0; font-size: 16px;">হ্যালো <strong>${safeName}</strong>,</p>
    <p>আপনার পাসওয়ার্ড রিসেট করার জন্য নিচের বাটনে ক্লিক করে নতুন পাসওয়ার্ড সেট করুন:</p>
    <div style="text-align: center; margin: 32px 0;">
      <a href="${safeResetUrl}" style="background-color: #BC002D; color: #FFFFFF; padding: 14px 28px; text-decoration: none; border-radius: 8px; font-weight: 700; font-size: 15px; display: inline-block;">পাসওয়ার্ড রিসেট করুন</a>
    </div>
    <p style="font-size: 13px; color: #6B665E;">এই লিংকটি ১ ঘণ্টা কাজ করবে।</p>
  `;
  const html = buildEmailTemplate({ headerTitle: "পাসওয়ার্ড রিসেট", contentHtml });
  try {
    const info = await mailer.sendMail({ from, replyTo, to, subject: "পাসওয়ার্ড রিসেট — হাসিব খান একাডেমি", html });
    return { success: true, messageId: info.messageId };
  } catch (err) {
    const error = err as Error;
    console.error("[Mailer Error] sendResetEmail:", error);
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
  const safeName = escapeHtml(name);
  const safeCourseTitle = escapeHtml(courseTitle);
  const safeBatchName = batchName ? escapeHtml(batchName) : "";
  const safeMeetLink = meetLink ? escapeHtml(meetLink) : "";
  const safeTempPassword = tempPassword ? escapeHtml(tempPassword) : "";

  const contentHtml = `
    <p style="margin-top: 0; font-size: 16px;">অভিনন্দন <strong>${safeName}</strong>!</p>
    <p>আপনার পেমেন্ট ভেরিফাই হয়েছে এবং <strong>${safeCourseTitle}</strong> কোর্সে আপনার ভর্তি কনফার্ম হয়েছে।</p>
    
    <div style="background-color: #FAF7F2; border: 1px solid #E4DED3; border-left: 4px solid #BC002D; border-radius: 8px; padding: 18px; margin: 24px 0;">
      <h3 style="margin: 0 0 12px 0; color: #BC002D; font-size: 16px; font-weight: 700;">আপনার ভর্তির বিবরণ:</h3>
      <table style="width: 100%; border-collapse: collapse; font-size: 14px;">
        <tr>
          <td style="padding: 4px 0; color: #6B665E; width: 130px;">কোর্সের নাম:</td>
          <td style="padding: 4px 0; font-weight: 600; color: #1C1B1A;">${safeCourseTitle}</td>
        </tr>
        ${safeBatchName ? `
        <tr>
          <td style="padding: 4px 0; color: #6B665E;">ব্যাচের নাম:</td>
          <td style="padding: 4px 0; font-weight: 600; color: #1C1B1A;">${safeBatchName}</td>
        </tr>
        ` : ""}
        ${safeMeetLink ? `
        <tr>
          <td style="padding: 4px 0; color: #6B665E;">লাইভ ক্লাস লিংক:</td>
          <td style="padding: 4px 0;"><a href="${safeMeetLink}" target="_blank" style="color: #BC002D; font-weight: 600; text-decoration: underline;">গুগল মিটে যোগ দিন</a></td>
        </tr>
        ` : ""}
        ${safeTempPassword ? `
        <tr>
          <td style="padding: 6px 0; color: #8C1D18; vertical-align: top;">লগইন পাসওয়ার্ড:</td>
          <td style="padding: 6px 0;"><code style="background: #FBE9EC; color: #8C1D18; padding: 3px 8px; border-radius: 4px; font-size: 14px; font-weight: bold;">${safeTempPassword}</code><br><span style="font-size: 12px; color: #6B665E;">(লগইন করার পর অবশ্যই নিজের পছন্দমতো পাসওয়ার্ড পরিবর্তন করে নেবেন)</span></td>
        </tr>
        ` : ""}
      </table>
    </div>

    <div style="text-align: center; margin: 32px 0;">
      <a href="${loginUrl}" style="background-color: #BC002D; color: #FFFFFF; padding: 14px 28px; text-decoration: none; border-radius: 8px; font-weight: 700; font-size: 15px; display: inline-block; font-family: 'Noto Serif Bengali', 'Plus Jakarta Sans', sans-serif; box-shadow: 0 2px 8px rgba(188, 0, 45, 0.25);">
        স্টুডেন্ট পোর্টালে লগইন করুন
      </a>
    </div>

    <p style="font-size: 14px; color: #1C1B1A; margin-bottom: 0;">
      পোর্টালে লগইন করে আপনি আপনার ক্লাসের শিডিউল, Google Meet লিংক, লেকচার শিট (PDF), ক্লাস রেকর্ডিং এবং প্র্যাকটিস মক টেস্ট সরাসরি অ্যাক্সেস করতে পারবেন।
    </p>
  `;

  const html = buildEmailTemplate({
    headerTitle: "ভর্তি নিশ্চিতকরণ ও স্বাগতম",
    contentHtml,
  });

  try {
    const info = await mailer.sendMail({
      from,
      replyTo,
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
}/**
 * Send account onboarding email to Google or newly created student accounts
 */
export async function sendStudentOnboardingEmail({
  to,
  name,
}: {
  to: string;
  name: string;
}) {
  const portalUrl = `${appUrl}/portal`;
  const safeName = escapeHtml(name);
  const safeTo = escapeHtml(to);

  const contentHtml = `
    <p style="margin-top: 0; font-size: 16px;">স্বাগতম <strong>${safeName}</strong>!</p>
    <p>হাসিব খান একাডেমিতে আপনার অ্যাকাউন্ট তৈরি হয়েছে। জাপানি ভাষা শেখার যাত্রায় আপনাকে স্বাগতম!</p>
    
    <div style="background-color: #FAF7F2; border: 1px solid #E4DED3; border-left: 4px solid #BC002D; border-radius: 8px; padding: 18px; margin: 24px 0;">
      <h3 style="margin: 0 0 10px 0; color: #BC002D; font-size: 16px; font-weight: 700;">আপনার অ্যাকাউন্ট এখন চালু:</h3>
      <ul style="margin: 0; padding-left: 20px; font-size: 14px; color: #1C1B1A; line-height: 1.8;">
        <li>আপনার ইমেইল: <strong>${safeTo}</strong></li>
        <li>ফ্রি JLPT ও JFT মক টেস্ট প্র্যাকটিস করুন।</li>
        <li>কোর্সে ভর্তি হয়ে হাসিব খান স্যারের লাইভ ক্লাস আর সব নোটস পান।</li>
        <li>যেকোনো আপডেট ও আগের টেস্টের রেজাল্ট এক জায়গায় দেখুন।</li>
      </ul>
    </div>

    <div style="text-align: center; margin: 32px 0;">
      <a href="${portalUrl}" style="background-color: #BC002D; color: #FFFFFF; padding: 14px 28px; text-decoration: none; border-radius: 8px; font-weight: 700; font-size: 15px; display: inline-block; font-family: 'Noto Serif Bengali', 'Plus Jakarta Sans', sans-serif; box-shadow: 0 2px 8px rgba(188, 0, 45, 0.25);">
        স্টুডেন্ট পোর্টালে যান
      </a>
    </div>

    <p style="font-size: 13px; color: #6B665E; margin-bottom: 0;">
      যেকোনো সাহায্যের জন্য আমাদের ওয়েবসাইট বা WhatsApp-এ যোগাযোগ করতে পারেন।
    </p>
  `;

  const html = buildEmailTemplate({
    headerTitle: "হাসিব খান একাডেমিতে স্বাগতম",
    contentHtml,
  });

  try {
    const info = await mailer.sendMail({
      from,
      replyTo,
      to,
      subject: "হাসিব খান একাডেমিতে স্বাগতম! 🇯🇵",
      html,
    });
    return { success: true, messageId: info.messageId };
  } catch (err: unknown) {
    const error = err as Error;
    console.error("[Mailer Error] sendStudentOnboardingEmail:", error);
    return { success: false, error: error.message };
  }
}

/**
 * Send mock-test access invite email.
 * - If tempPassword is provided (newly auto-created account), shows credentials
 *   and instructs the student to set their own password on first login.
 * - If tempPassword is omitted (existing account), sends a direct test access link
 *   without mentioning or changing their password.
 */
export async function sendTestAccessInviteEmail({
  to,
  name,
  testTitle,
  testId,
  tempPassword,
}: {
  to: string;
  name: string;
  testTitle: string;
  testId: string;
  tempPassword?: string;
}) {
  const testPath = `/test?id=${encodeURIComponent(testId)}`;
  const targetUrl = tempPassword
    ? `${appUrl}/login?callbackUrl=${encodeURIComponent("/portal/profile")}`
    : `${appUrl}/login?callbackUrl=${encodeURIComponent(testPath)}`;

  const safeName = escapeHtml(name);
  const safeTo = escapeHtml(to);
  const safeTestTitle = escapeHtml(testTitle);
  const safeTempPassword = tempPassword ? escapeHtml(tempPassword) : "";
  const safeTargetUrl = escapeHtml(targetUrl);

  const contentHtml = `
    <p style="margin-top: 0; font-size: 16px;">হ্যালো <strong>${safeName}</strong>,</p>
    <p>আপনাকে <strong>${safeTestTitle}</strong> মক টেস্টে অংশ নেওয়ার অ্যাক্সেস দেওয়া হয়েছে।</p>

    ${
      safeTempPassword
        ? `
    <div style="background-color: #FAF7F2; border: 1px solid #E4DED3; border-left: 4px solid #BC002D; border-radius: 8px; padding: 18px; margin: 22px 0;">
      <h3 style="margin: 0 0 10px 0; color: #BC002D; font-size: 15px; font-weight: 700;">আপনার নতুন লগইন তথ্য:</h3>
      <table style="width: 100%; border-collapse: collapse; font-size: 14px;">
        <tr>
          <td style="padding: 4px 0; color: #6B665E; width: 130px;">ইমেইল:</td>
          <td style="padding: 4px 0; font-weight: 600; color: #1C1B1A;">${safeTo}</td>
        </tr>
        <tr>
          <td style="padding: 6px 0; color: #8C1D18; vertical-align: top;">অস্থায়ী পাসওয়ার্ড:</td>
          <td style="padding: 6px 0;">
            <code style="background: #FBE9EC; color: #8C1D18; padding: 4px 10px; border-radius: 6px; font-size: 15px; font-weight: bold; letter-spacing: 0.5px;">${safeTempPassword}</code>
          </td>
        </tr>
      </table>
      <p style="margin: 12px 0 0 0; font-size: 12px; color: #6B665E;">
        প্রথমবার লগইন করার পর নিরাপত্তার জন্য প্রোফাইল পেজে নিজের পছন্দমতো নতুন পাসওয়ার্ড সেট করে নিন।
      </p>
    </div>
    `
        : `
    <div style="background-color: #FAF7F2; border: 1px solid #E4DED3; border-left: 4px solid #BC002D; border-radius: 8px; padding: 16px; margin: 22px 0; font-size: 14px; color: #1C1B1A;">
      আপনার বিদ্যমান অ্যাকাউন্ট (<strong>${safeTo}</strong>)-এ এই টেস্টটি চালু করা হয়েছে। আগের পাসওয়ার্ড দিয়েই লগইন করে পরীক্ষা দিতে পারবেন।
    </div>
    `
    }

    <div style="text-align: center; margin: 28px 0;">
      <a href="${safeTargetUrl}" style="background-color: #BC002D; color: #FFFFFF; padding: 14px 28px; text-decoration: none; border-radius: 8px; font-weight: 700; font-size: 15px; display: inline-block; font-family: 'Noto Serif Bengali', 'Plus Jakarta Sans', sans-serif; box-shadow: 0 2px 8px rgba(188, 0, 45, 0.25);">
        ${safeTempPassword ? "লগইন করে পাসওয়ার্ড সেট করুন" : "লগইন করে টেস্ট শুরু করুন"}
      </a>
    </div>

    <p style="font-size: 13px; color: #6B665E; margin-bottom: 0;">
      কোনো সমস্যা হলে হাসিব খান একাডেমির WhatsApp-এ যোগাযোগ করুন। শুভকামনা!
    </p>
  `;

  const html = buildEmailTemplate({
    headerTitle: "মক টেস্ট অ্যাক্সেস দেওয়া হয়েছে",
    contentHtml,
  });

  try {
    const info = await mailer.sendMail({
      from,
      replyTo,
      to,
      subject: `মক টেস্ট অ্যাক্সেস — ${testTitle} | হাসিব খান একাডেমি`,
      html,
    });
    return { success: true, messageId: info.messageId };
  } catch (err: unknown) {
    const error = err as Error;
    console.error("[Mailer Error] sendTestAccessInviteEmail:", error);
    return { success: false, error: error.message };
  }
}

