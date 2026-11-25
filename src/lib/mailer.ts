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
        প্রয়োজনে যোগাযোগ করুন: <a href="mailto:hka@growwithowl.com" style="color: #BC002D; text-decoration: none;">hka@growwithowl.com</a> | ঢাকা, বাংলাদেশ
      </p>
    </div>
  </div>
</body>
</html>`;
}

export async function sendVerificationEmail(to: string, name: string, token: string) {
  const verifyUrl = `${appUrl}/api/auth/verify-email?token=${token}`;

  const contentHtml = `
    <p style="margin-top: 0; font-size: 16px;">প্রিয় <strong>${name}</strong>,</p>
    <p>হাসিব খান একাডেমিতে আপনাকে আন্তরিক স্বাগতম! আপনার অ্যাকাউন্টটি সক্রিয় ও যাচাই করতে নিচের বাটনে ক্লিক করুন:</p>

    <div style="text-align: center; margin: 32px 0;">
      <a href="${verifyUrl}" style="background-color: #BC002D; color: #FFFFFF; padding: 14px 28px; text-decoration: none; border-radius: 8px; font-weight: 700; font-size: 15px; display: inline-block; font-family: 'Noto Serif Bengali', 'Plus Jakarta Sans', sans-serif; box-shadow: 0 2px 8px rgba(188, 0, 45, 0.25);">
        ইমেইল যাচাই করুন (Verify Email)
      </a>
    </div>

    <div style="background-color: #FAF7F2; border: 1px solid #E4DED3; border-radius: 8px; padding: 12px 16px; margin: 24px 0; font-size: 13px; color: #6B665E;">
      <p style="margin: 0;">বাটন কাজ না করলে নিচের লিংকটি আপনার ব্রাউজারে কপি করে পেস্ট করুন:</p>
      <p style="margin: 6px 0 0 0; word-break: break-all;">
        <a href="${verifyUrl}" style="color: #BC002D; text-decoration: underline;">${verifyUrl}</a>
      </p>
    </div>

    <p style="font-size: 13px; color: #6B665E; margin-bottom: 0;">
      এই যাচাইকরণ লিংকটি আগামী ২৪ ঘণ্টা সক্রিয় থাকবে। আপনি যদি এই অনুরোধ না করে থাকেন, তবে নির্দ্বিধায় এই বার্তাটি উপেক্ষা করতে পারেন।
    </p>
  `;

  const html = buildEmailTemplate({
    headerTitle: "ইমেইল ঠিকানা যাচাইকরণ",
    contentHtml,
  });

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

export async function sendResetEmail(to: string, name: string, token: string) {
  const resetUrl = `${process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"}/reset-password?token=${token}`;
  const contentHtml = `
    <p style="margin-top: 0; font-size: 16px;">প্রিয় <strong>${name}</strong>,</p>
    <p>আপনার পাসওয়ার্ড রিসেট করার অনুরোধ পাওয়া গেছে। নিচের বাটনে ক্লিক করে নতুন পাসওয়ার্ড সেট করুন:</p>
    <div style="text-align: center; margin: 32px 0;">
      <a href="${resetUrl}" style="background-color: #BC002D; color: #FFFFFF; padding: 14px 28px; text-decoration: none; border-radius: 8px; font-weight: 700; font-size: 15px; display: inline-block;">পাসওয়ার্ড রিসেট করুন</a>
    </div>
    <p style="font-size: 13px; color: #6B665E;">লিংকটি ১ ঘণ্টা সক্রিয় থাকবে।</p>
  `;
  const html = buildEmailTemplate({ headerTitle: "পাসওয়ার্ড রিসেট", contentHtml });
  try {
    const info = await mailer.sendMail({ from, to, subject: "পাসওয়ার্ড রিসেট — হাসিব খান একাডেমি", html });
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

  const contentHtml = `
    <p style="margin-top: 0; font-size: 16px;">অভিনন্দন <strong>${name}</strong>!</p>
    <p>আপনার পেমেন্ট সফলভাবে যাচাই করা হয়েছে এবং আপনি <strong>${courseTitle}</strong> কোর্সে সফলভাবে এনরোল হয়েছেন।</p>
    
    <div style="background-color: #FAF7F2; border: 1px solid #E4DED3; border-left: 4px solid #BC002D; border-radius: 8px; padding: 18px; margin: 24px 0;">
      <h3 style="margin: 0 0 12px 0; color: #BC002D; font-size: 16px; font-weight: 700;">আপনার ভর্তির বিবরণ:</h3>
      <table style="width: 100%; border-collapse: collapse; font-size: 14px;">
        <tr>
          <td style="padding: 4px 0; color: #6B665E; width: 130px;">কোর্সের নাম:</td>
          <td style="padding: 4px 0; font-weight: 600; color: #1C1B1A;">${courseTitle}</td>
        </tr>
        ${batchName ? `
        <tr>
          <td style="padding: 4px 0; color: #6B665E;">ব্যাচের নাম:</td>
          <td style="padding: 4px 0; font-weight: 600; color: #1C1B1A;">${batchName}</td>
        </tr>
        ` : ""}
        ${meetLink ? `
        <tr>
          <td style="padding: 4px 0; color: #6B665E;">লাইভ ক্লাস লিংক:</td>
          <td style="padding: 4px 0;"><a href="${meetLink}" target="_blank" style="color: #BC002D; font-weight: 600; text-decoration: underline;">গুগল মিটে যোগ দিন</a></td>
        </tr>
        ` : ""}
        ${tempPassword ? `
        <tr>
          <td style="padding: 6px 0; color: #8C1D18; vertical-align: top;">লগইন পাসওয়ার্ড:</td>
          <td style="padding: 6px 0;"><code style="background: #FBE9EC; color: #8C1D18; padding: 3px 8px; border-radius: 4px; font-size: 14px; font-weight: bold;">${tempPassword}</code><br><span style="font-size: 12px; color: #6B665E;">(লগইন করার পর অবশ্যই নিজের পছন্দমতো পাসওয়ার্ড পরিবর্তন করে নেবেন)</span></td>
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

/**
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

  const contentHtml = `
    <p style="margin-top: 0; font-size: 16px;">স্বাগতম <strong>${name}</strong>!</p>
    <p>হাসিব খান একাডেমিতে আপনার অ্যাকাউন্ট সফলভাবে তৈরি হয়েছে। জাপানি ভাষা শিক্ষা ও JLPT প্রস্তুতির যাত্রায় আপনাকে স্বাগতম।</p>
    
    <div style="background-color: #FAF7F2; border: 1px solid #E4DED3; border-left: 4px solid #BC002D; border-radius: 8px; padding: 18px; margin: 24px 0;">
      <h3 style="margin: 0 0 10px 0; color: #BC002D; font-size: 16px; font-weight: 700;">আপনার শিক্ষার্থী প্রোফাইল সক্রিয়:</h3>
      <ul style="margin: 0; padding-left: 20px; font-size: 14px; color: #1C1B1A; line-height: 1.8;">
        <li>আপনার নিবন্ধিত ইমেইল: <strong>${to}</strong></li>
        <li>বিনামূল্যে ফ্রি JLPT মক টেস্ট প্র্যাকটিস করুন।</li>
        <li>কোর্সে ভর্তি হয়ে সরাসরি হাসিব খান স্যারের লাইভ ক্লাস এবং ম্যাটেরিয়ালস পান।</li>
        <li>রিয়েল-টাইম নোটিফিকেশন ও রেজাল্ট হিস্ট্রি পর্যবেক্ষণ করুন।</li>
      </ul>
    </div>

    <div style="text-align: center; margin: 32px 0;">
      <a href="${portalUrl}" style="background-color: #BC002D; color: #FFFFFF; padding: 14px 28px; text-decoration: none; border-radius: 8px; font-weight: 700; font-size: 15px; display: inline-block; font-family: 'Noto Serif Bengali', 'Plus Jakarta Sans', sans-serif; box-shadow: 0 2px 8px rgba(188, 0, 45, 0.25);">
        স্টুডেন্ট পোর্টালে যান
      </a>
    </div>

    <p style="font-size: 13px; color: #6B665E; margin-bottom: 0;">
      কোনো সহযোগিতার প্রয়োজন হলে নির্দ্বিধায় আমাদের ওয়েবসাইটের মাধ্যমে যোগাযোগ করতে পারেন।
    </p>
  `;

  const html = buildEmailTemplate({
    headerTitle: "হাসিব খান একাডেমিতে স্বাগতম",
    contentHtml,
  });

  try {
    const info = await mailer.sendMail({
      from,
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

