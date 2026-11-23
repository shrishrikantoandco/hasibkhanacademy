import { PrismaClient, Role, QuestionType, SkillType, GroupKind, MaterialType } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding database...");

  // 1. Create Admin User
  const adminPasswordHash = await bcrypt.hash("adminPassword2026!", 10);
  const admin = await prisma.user.upsert({
    where: { email: "hka@growwithowl.com" },
    update: {},
    create: {
      name: "Hasib Khan Sensei",
      email: "hka@growwithowl.com",
      phone: "01764874338",
      passwordHash: adminPasswordHash,
      role: Role.ADMIN,
      locale: "bn",
      emailVerifiedAt: new Date(),
    },
  });
  console.log("Created admin user:", admin.email);

  // 2. Create the Three MVP Courses
  const coursesData = [
    {
      slug: "n5-jft",
      titleBn: "🇯🇵 N5 + JFT Online Course",
      titleEn: "🇯🇵 N5 + JFT Online Course",
      descriptionBn: "জাপানি ভাষা শুরু থেকে শিখতে N5 + JFT Online course এ ভর্তি চলছে! জাপানি ভাষা শিখে জাপান যেতে চাইলে এই কোর্সটি আপনার জন্য। বইসহ যাবতীয় সকল শিক্ষা উপকরণ পিডিএফ আকারে পাবেন এবং প্রাথমিক পড়ার জন্য রেকর্ডেড ক্লাস পাবেন।",
      descriptionEn: "Complete Japanese language program from scratch (N5 level) up to JFT-Basic. Master vocabulary, grammar, and exam strategies with live classes and materials.",
      durationMonths: 5,
      fee: 8000,
      discountFee: 7000,
      earlyBirdSeatsLeft: 20,
      autoDecrementSeats: false,
      scheduleTextBn: "শনি, সোম, বুধবার | রাত ১০:০০ - ১১:০০ টা",
      scheduleTextEn: "Sat, Mon, Wed | 10:00 - 11:00 PM",
      startInfoBn: "১০ ডিসেম্বর, ২০২৬",
      startInfoEn: "10 December 2026",
      demoVideoUrl: "https://youtu.be/aQlJqvl9GZ4",
      whatsappGroupUrl: "https://chat.whatsapp.com/KAtBLI3b1OaLvnxDC1AYRk?mode=gi_t",
      isPublished: true,
      order: 1,
    },
    {
      slug: "jft-full",
      titleBn: "🇯🇵 JFT Full Course",
      titleEn: "🇯🇵 JFT Full Course",
      descriptionBn: "JFT-Basic পরীক্ষার পূর্ণাঙ্গ প্রস্তুতির জন্য ৩ মাসের বিশেষ কোর্স। লাইভ ক্লাসের মাধ্যমে প্রতিটি টপিক ধরে ধরে প্র্যাকটিস এবং ডেমো ক্লাসের সুবিধা।",
      descriptionEn: "Comprehensive 3-month preparation course for the JFT-Basic exam. Focused syllabus with real exam questions and speaking/listening practice.",
      durationMonths: 3,
      fee: 6000,
      discountFee: 5000,
      earlyBirdSeatsLeft: 20,
      autoDecrementSeats: false,
      scheduleTextBn: "রবি, মঙ্গল, বৃহস্পতিবার | রাত ১০:০০ - ১১:০০ টা",
      scheduleTextEn: "Sun, Tue, Thu | 10:00 - 11:00 PM",
      startInfoBn: "১২ নভেম্বর, ২০২৬ (চলমান বা নতুন ব্যাচ)",
      startInfoEn: "12 November 2026 (Ongoing or New Batch)",
      demoVideoUrl: "https://youtu.be/pmRVq-ec6Q8?si=EjZChwfQV1vxUIqP",
      whatsappGroupUrl: "https://chat.whatsapp.com/BUGkyDI8foOBbZiAQyGPrB",
      isPublished: true,
      order: 2,
    },
    {
      slug: "jft-pro-mock-test",
      titleBn: "🇯🇵 JFT Pro Mock Test Course",
      titleEn: "🇯🇵 JFT Pro Mock Test Course",
      descriptionBn: "N5 বা N4 শেষ করা শিক্ষার্থীদের জন্য JFT মক টেস্ট স্পেশাল কোর্স। সপ্তাহে ৩ দিন ক্লাস এবং ৩ দিন মক পরীক্ষা। কম্পিউটার বেসড পরীক্ষার আদলে প্রস্তুতি।",
      descriptionEn: "Intensive 2-month mock test course for students who finished N5/N4. Includes regular simulated computer-based tests and feedback sessions.",
      durationMonths: 2,
      fee: 3000,
      discountFee: 2000,
      earlyBirdSeatsLeft: 30,
      autoDecrementSeats: false,
      scheduleTextBn: "ক্লাস: রবি, মঙ্গল, বৃহস্পতিবার (সকাল ১০-১১ টা) | পরীক্ষা: শনি, সোম, বুধবার",
      scheduleTextEn: "Class: Sun, Tue, Thu (10:00-11:00 AM) | Exams: Sat, Mon, Wed",
      startInfoBn: "চলমান ক্লাস (যেকোনো সময় যুক্ত হওয়া যাবে)",
      startInfoEn: "Ongoing (Join anytime)",
      demoVideoUrl: "https://youtu.be/T2j0vvPNnA4",
      whatsappGroupUrl: "https://chat.whatsapp.com/LpTjYM7HIap66dBjtNxngM",
      isPublished: true,
      order: 3,
    },
  ];

  for (const c of coursesData) {
    const course = await prisma.course.upsert({
      where: { slug: c.slug },
      update: c,
      create: c,
    });
    console.log("Upserted course:", course.slug);

    // Add sample batch
    const batch = await prisma.batch.findFirst({
      where: { courseId: course.id },
    });
    if (!batch) {
      await prisma.batch.create({
        data: {
          courseId: course.id,
          name: "Batch 01 (Regular)",
          startDate: new Date("2026-12-10T16:00:00Z"),
          meetLink: "https://meet.google.com/abc-defg-hij",
          seatLimit: 30,
          isActive: true,
        },
      });
    }

    // Add sample material
    const mat = await prisma.material.findFirst({
      where: { courseId: course.id },
    });
    if (!mat) {
      await prisma.material.create({
        data: {
          courseId: course.id,
          title: "Course Overview & Japanese Alphabet Guide (PDF)",
          url: "https://drive.google.com/file/d/sample-japanese-guide/view",
          type: MaterialType.PDF,
          order: 1,
        },
      });
    }
  }

  // 3. SiteContent (Bilingual CMS items)
  await prisma.siteContent.upsert({
    where: { key: "hero" },
    update: {},
    create: {
      key: "hero",
      valueBn: {
        headline: "জাপানি ভাষা শিখুন ও JFT-Basic পরীক্ষায় সেরা প্রস্তুতি নিন",
        subline: "হাসিব খান সেন্সেই-এর তত্ত্বাবধানে N5 থেকে JFT-Basic পর্যন্ত সহজ ও ফলপ্রসূ অনলাইন ক্লাস। আসল পরীক্ষার আদলে তৈরি ডায়নামিক মক টেস্টের সাথে নিজের দক্ষতা যাচাই করুন।",
        whatsappPhone: "01764874338",
      },
      valueEn: {
        headline: "Master Japanese & Prepare for Your JFT-Basic Exam",
        subline: "Personalized online classes from N5 to JFT-Basic mentored by Hasib Khan Sensei. Realistic dynamic mock tests to assess and advance your skills.",
        whatsappPhone: "01764874338",
      },
    },
  });

  await prisma.siteContent.upsert({
    where: { key: "teacher" },
    update: {},
    create: {
      key: "teacher",
      valueBn: {
        name: "হাসিব খান সেন্সেই (Hasib Khan Sensei)",
        title: "প্রতিষ্ঠাতা ও প্রধান জাপানি ভাষা প্রশিক্ষক",
        bio: "বিগত ৫ বছর ধরে জাপানি ভাষা শিক্ষা ও ক্যারিয়ার মেন্টরিং-এ সক্রিয়। শত শত বাংলাদেশি শিক্ষার্থীকে N5 এবং JFT-Basic পরীক্ষায় ভালো স্কোর নিয়ে জাপানে যাওয়ার স্বপ্ন পূরণে সরাসরি নির্দেশনা দিয়ে আসছেন।",
        highlights: [
          "১০০% জাপানিজ এক্সাম প্যাটার্ন ভিত্তিক ক্লাস",
          "পরীক্ষার জন্য স্পেশাল অডিও লিসেনিং ও কাঞ্জি প্র্যাকটিস",
          "ভর্তির পর সার্বক্ষণিক স্টুডেন্ট সাপোর্ট ও গাইডেন্স"
        ],
      },
      valueEn: {
        name: "Hasib Khan Sensei",
        title: "Founder & Lead Japanese Language Instructor",
        bio: "With over 5 years of experience in Japanese pedagogy and Japan career mentoring, Sensei Hasib Khan has guided hundreds of students to achieve high scores in JLPT N5 and JFT-Basic tests.",
        highlights: [
          "100% exam-oriented syllabus and exercises",
          "Specialized listening audio and kanji drills",
          "Continuous mentorship and study support"
        ],
      },
    },
  });

  await prisma.siteContent.upsert({
    where: { key: "faq" },
    update: {},
    create: {
      key: "faq",
      valueBn: [
        {
          q: "অনলাইন ক্লাসগুলো কীভাবে নেওয়া হয়?",
          a: "সকল ক্লাস Google Meet-এর মাধ্যমে লাইভ নেওয়া হয়। প্রতিটি ক্লাসের পর রেকর্ডকৃত ভিডিও এবং প্রয়োজনীয় পড়ার শিট বা PDF সরবরাহ করা হয়।",
        },
        {
          q: "ভর্তি হওয়ার পর ফি কীভাবে পরিশোধ করব?",
          a: "ভর্তি ফর্ম পূরণের পর আমাদের অফিসিয়াল WhatsApp নম্বরে (01764874338) মেসেজ পাঠিয়ে bKash বা Nagad-এ সহজে ফি পরিশোধ করতে পারবেন।",
        },
        {
          q: "ফ্রি মক টেস্ট দেওয়ার নিয়ম কী?",
          a: "ওয়েবসাইটের 'ফ্রি মক টেস্ট' সেকশনে গিয়ে আপনার নাম, ফোন/ইমেইল এবং পাসওয়ার্ড দিয়ে ১ মিনিটে রেজিস্ট্রেশন করে সাথে সাথে টেস্ট শুরু করতে পারবেন।",
        },
      ],
      valueEn: [
        {
          q: "How are classes conducted?",
          a: "All live classes take place via Google Meet. Class recordings and supplementary PDFs are made available immediately after each session.",
        },
        {
          q: "How do I make payments?",
          a: "After submitting your enrollment request, connect with us on WhatsApp (01764874338) to complete your payment via bKash or Nagad.",
        },
        {
          q: "How does the Free Mock Test work?",
          a: "Simply visit the Free Mock Test section, sign up with your name, phone or email, and take the timed test immediately.",
        },
      ],
    },
  });

  // 4. Sample Free Demo Test
  let demoTest = await prisma.test.findFirst({
    where: { isFree: true },
  });

  if (!demoTest) {
    demoTest = await prisma.test.create({
      data: {
        titleBn: "JFT-Basic অফিসিয়াল স্টাইল ডেমো মক টেস্ট (বিনামূল্যে)",
        titleEn: "JFT-Basic Official Style Demo Mock Test (Free)",
        kind: "FREE_DEMO",
        durationMin: 45,
        scaleTo: 250,
        passScore: 200,
        shuffleOptions: false,
        isFree: true,
        status: "PUBLISHED",
      },
    });

    // Section 1: Script & Vocabulary
    const s1 = await prisma.testSection.create({
      data: {
        testId: demoTest.id,
        title: "文字と語彙 (Script & Vocabulary)",
        order: 1,
        skill: SkillType.VOCABULARY,
        instructions: "次の文の（ ）に入れるのに最もよいものを、1・2・3・4から一つえらびなさい。",
      },
    });

    const q1 = await prisma.question.create({
      data: {
        type: QuestionType.MCQ_SINGLE,
        skill: SkillType.VOCABULARY,
        prompt: "毎朝、７時に（ ）ます。",
        promptBn: "প্রতিদিন সকালে ৭টায় ( )।",
        content: {
          options: [
            { id: "1", text: "おき" },
            { id: "2", text: "ね" },
            { id: "3", text: "たべ" },
            { id: "4", text: "のみ" },
          ],
        },
        answerKey: { correctOptionId: "1" },
        explanationBn: "おきます (Okimasu) অর্থ ঘুম থেকে ওঠা। তাই প্রতিদিন সকালে ৭টায় ঘুম থেকে উঠি।",
        explanationEn: "Okimasu means to wake up. 'Every morning, I wake up at 7:00.'",
        tags: ["verbs", "daily-routine", "n5"],
        defaultMarks: 5,
      },
    });

    await prisma.testQuestion.create({
      data: {
        sectionId: s1.id,
        questionId: q1.id,
        order: 1,
        marks: 5,
      },
    });

    const q2 = await prisma.question.create({
      data: {
        type: QuestionType.MCQ_SINGLE,
        skill: SkillType.KANJI,
        prompt: "これはわたしの<ruby>傘<rt>かさ</rt></ruby>です。（傘）はどう読みますか。",
        promptBn: "এটি আমার ছাতা। (傘) এর সঠিক উচ্চারণ কোনটি?",
        content: {
          options: [
            { id: "1", text: "かばん" },
            { id: "2", text: "かさ" },
            { id: "3", text: "くつ" },
            { id: "4", text: "ぼうし" },
          ],
        },
        answerKey: { correctOptionId: "2" },
        explanationBn: "傘 (Kasa) অর্থ ছাতা।",
        explanationEn: "傘 is read as 'kasa' (umbrella).",
        tags: ["kanji", "n5"],
        defaultMarks: 5,
      },
    });

    await prisma.testQuestion.create({
      data: {
        sectionId: s1.id,
        questionId: q2.id,
        order: 2,
        marks: 5,
      },
    });

    // Section 2: Conversation & Expression
    const s2 = await prisma.testSection.create({
      data: {
        testId: demoTest.id,
        title: "会話と表現 (Conversation & Expression)",
        order: 2,
        skill: SkillType.CONVERSATION,
        instructions: "会話を読んで、（ ）に入る最もよい言葉をえらびなさい。",
      },
    });

    const q3 = await prisma.question.create({
      data: {
        type: QuestionType.MCQ_SINGLE,
        skill: SkillType.CONVERSATION,
        prompt: "田中：はじめまして、田中です。よろしくお願いします。\nアリ：（ ）。",
        promptBn: "তানাকা: প্রথম দেখা, আমি তানাকা। আপনার সাথে পরিচিত হয়ে ভালো লাগলো।\nআলী: ( )।",
        content: {
          options: [
            { id: "1", text: "こちらこそ、よろしくお願いします" },
            { id: "2", text: "いいえ、どういたしまして" },
            { id: "3", text: "ごめんなさい" },
            { id: "4", text: "さようなら" },
          ],
        },
        answerKey: { correctOptionId: "1" },
        explanationBn: "কেউ よろしくお願いします বললে প্রত্যুত্তরে こちらこそ、よろしくお願いします বলতে হয়।",
        explanationEn: "In response to yoroshiku onegaishimasu, say 'Kochira koso, yoroshiku onegaishimasu'.",
        tags: ["greetings", "conversation"],
        defaultMarks: 5,
      },
    });

    await prisma.testQuestion.create({
      data: {
        sectionId: s2.id,
        questionId: q3.id,
        order: 1,
        marks: 5,
      },
    });

    // Section 3: Listening (with sample audio link)
    const s3 = await prisma.testSection.create({
      data: {
        testId: demoTest.id,
        title: "聴解 (Listening Comprehension)",
        order: 3,
        skill: SkillType.LISTENING,
        instructions: "音声を２回まで聞いて、質問に答えなさい。",
      },
    });

    const q4 = await prisma.question.create({
      data: {
        type: QuestionType.MCQ_SINGLE,
        skill: SkillType.LISTENING,
        prompt: "女性は明日何時に駅で会いますか。（音声を聞いて答えてください）",
        promptBn: "মহিলাটি আগামীকাল কয়টায় স্টেশনে দেখা করবেন? (অডিও শুনে উত্তর দিন)",
        audioUrl: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3",
        content: {
          options: [
            { id: "1", text: "午前９時" },
            { id: "2", text: "午前１０時" },
            { id: "3", text: "午後２時" },
            { id: "4", text: "午後５時" },
          ],
        },
        answerKey: { correctOptionId: "2" },
        explanationBn: "কথোপকথনে সকাল ১০টায় স্টেশনে দেখা করার কথা বলা হয়েছে।",
        explanationEn: "The audio specifies meeting at the station at 10:00 AM.",
        tags: ["listening", "time"],
        defaultMarks: 5,
      },
    });

    await prisma.testQuestion.create({
      data: {
        sectionId: s3.id,
        questionId: q4.id,
        order: 1,
        marks: 5,
      },
    });

    // Section 4: Reading Comprehension
    const s4 = await prisma.testSection.create({
      data: {
        testId: demoTest.id,
        title: "読解 (Reading Comprehension)",
        order: 4,
        skill: SkillType.READING,
        instructions: "次の文章を読んで、質問に答えなさい。",
      },
    });

    const groupReading = await prisma.questionGroup.create({
      data: {
        kind: GroupKind.PASSAGE,
        passage: "【図書館の利用案内】\n図書館は月曜日から金曜日まで、午前９時から午後８時まで開いています。土曜日と日曜日は午後５時に閉まります。休館日は毎月第３月曜日です。",
      },
    });

    const q5 = await prisma.question.create({
      data: {
        type: QuestionType.MCQ_SINGLE,
        skill: SkillType.READING,
        groupId: groupReading.id,
        prompt: "土曜日の図書館は何時に閉まりますか。",
        promptBn: "শনিবার লাইব্রেরি কখন বন্ধ হয়?",
        content: {
          options: [
            { id: "1", text: "午前９時" },
            { id: "2", text: "午後５時" },
            { id: "3", text: "午後８時" },
            { id: "4", text: "閉まりません" },
          ],
        },
        answerKey: { correctOptionId: "2" },
        explanationBn: "প্যাসেজে উল্লেখ আছে: '土曜日と日曜日は午後５時に閉まります' (শনি ও রবিবার বিকেল ৫টায় বন্ধ হয়)।",
        explanationEn: "The text states that on Saturday and Sunday it closes at 5:00 PM.",
        tags: ["reading", "passage"],
        defaultMarks: 5,
      },
    });

    await prisma.testQuestion.create({
      data: {
        sectionId: s4.id,
        questionId: q5.id,
        order: 1,
        marks: 5,
      },
    });

    console.log("Created demo mock test with 4 sections and 5 sample questions!");
  }

  // 5. Create sample notice
  const existingNotice = await prisma.notice.findFirst();
  if (!existingNotice) {
    await prisma.notice.create({
      data: {
        titleBn: "N5 + JFT নতুন ব্যাচে ভর্তি চলছে — আর্লি বার্ড ছাড়!",
        titleEn: "Enrollment Open for N5 + JFT New Batch — Early Bird Discount!",
        bodyBn: "আমাদের পরবর্তী N5 + JFT ব্যাচ আগামী ১০ ডিসেম্বর থেকে শুরু হতে যাচ্ছে। প্রথম ২০ জন শিক্ষার্থীর জন্য ১,০০০ টাকা বিশেষ ছাড় রয়েছে। দ্রুত আপনার আসন নিশ্চিত করতে যোগাযোগ করুন।",
        bodyEn: "Our next N5 + JFT batch starts on December 10. Special ৳1,000 early-bird discount for the first 20 students. Contact us now to reserve your seat.",
        isPinned: true,
      },
    });
  }

  console.log("Seeding finished successfully!");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
