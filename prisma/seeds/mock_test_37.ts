import { PrismaClient, SkillType, QuestionType, GroupKind } from "@prisma/client";

export async function seedMockTest37(prisma: PrismaClient, courseId?: string) {
  console.log("Seeding JFT-Basic A2 Full Mock Test 37...");

  // 1. Create or update Test
  const test = await prisma.test.upsert({
    where: { id: "JFT_MOCK_37" },
    update: {
      courseId: courseId || null,
      titleBn: "JFT-Basic A2 পূর্ণাঙ্গ প্র্যাকটিস মক টেস্ট ৩৭",
      titleEn: "JFT-Basic A2 Full Mock Test 37",
      kind: "FULL_MOCK",
      durationMin: 60,
      scaleTo: 250,
      passScore: 200,
      isFree: false,
      status: "PUBLISHED",
    },
    create: {
      id: "JFT_MOCK_37",
      courseId: courseId || null,
      titleBn: "JFT-Basic A2 পূর্ণাঙ্গ প্র্যাকটিস মক টেস্ট ৩৭",
      titleEn: "JFT-Basic A2 Full Mock Test 37",
      kind: "FULL_MOCK",
      durationMin: 60,
      scaleTo: 250,
      passScore: 200,
      isFree: false,
      status: "PUBLISHED",
    },
  });

  // Also create a sample Free Demo test for instant guest access
  const freeDemoTest = await prisma.test.upsert({
    where: { id: "FREE_DEMO_TEST" },
    update: {
      courseId: courseId || null,
      titleBn: "JFT-Basic অফিসিয়াল স্টাইল ডেমো মক টেস্ট (বিনামূল্যে)",
      titleEn: "JFT-Basic Official Style Demo Mock Test (Free)",
      kind: "FREE_DEMO",
      durationMin: 30,
      scaleTo: 250,
      passScore: 200,
      isFree: true,
      status: "PUBLISHED",
    },
    create: {
      id: "FREE_DEMO_TEST",
      courseId: courseId || null,
      titleBn: "JFT-Basic অফিসিয়াল স্টাইল ডেমো মক টেস্ট (বিনামূল্যে)",
      titleEn: "JFT-Basic Official Style Demo Mock Test (Free)",
      kind: "FREE_DEMO",
      durationMin: 30,
      scaleTo: 250,
      passScore: 200,
      isFree: true,
      status: "PUBLISHED",
    },
  });

  // Clean old sections and test questions for JFT_MOCK_37 to ensure idempotency
  await prisma.testSection.deleteMany({
    where: { testId: test.id },
  });

  // 2. Define the 4 Sections
  const sec1 = await prisma.testSection.create({
    data: {
      id: "sec_vocab_37",
      testId: test.id,
      title: "文字と語彙 (Script & Vocabulary)",
      order: 1,
      skill: SkillType.VOCABULARY,
      instructions: "イラストや文章を見て、最も適当なものを1・2・3・4から一つ選んでください。(ছবি ও বাক্য দেখে সবচেয়ে সঠিক উত্তরটি নির্বাচন করুন।)",
    },
  });

  const sec2 = await prisma.testSection.create({
    data: {
      id: "sec_conv_37",
      testId: test.id,
      title: "会話と表現 (Conversation & Expression)",
      order: 2,
      skill: SkillType.CONVERSATION,
      instructions: "会話の（　）に入れるのに最もよいものを1・2・3・4から一つ選んでください。(কথোপকথনের শূন্যস্থানে সবচেয়ে উপযুক্ত বাক্যটি বেছে নিন।)",
    },
  });

  const sec3 = await prisma.testSection.create({
    data: {
      id: "sec_listen_37",
      testId: test.id,
      title: "聴解 (Listening Comprehension)",
      order: 3,
      skill: SkillType.LISTENING,
      instructions: "音声を聞いて、質問に答えてください。音声は2回聞くことができます。(অডিও শুনে প্রশ্নের উত্তর দিন। অডিওটি সর্বোচ্চ ২ বার শুনতে পারবেন।)",
    },
  });

  const sec4 = await prisma.testSection.create({
    data: {
      id: "sec_read_37",
      testId: test.id,
      title: "読解 (Reading Comprehension)",
      order: 4,
      skill: SkillType.READING,
      instructions: "文章や案内を読んで、質問に答えてください。(নোটিশ বা লেখাটি পড়ে সঠিক উত্তরটি বেছে নিন।)",
    },
  });

  // 3. Question Bank for Mock Test 37 (46 standardized questions)
  // Section 1: Questions 1 - 14 (Vocab, 4 marks each = 56 marks)
  const vocabQuestions = [
    {
      num: 1,
      prompt: "イラストを<ruby>見<rt>み</rt></ruby>て、ただしいものをひとつ<ruby>選<rt>えら</rt></ruby>んでください。",
      promptBn: "ছবিটি দেখে সঠিক বাক্যটি নির্বাচন করুন।",
      imageUrl: "/images/test37/q1_kanji.webp",
      options: [
        { id: "A", text: "誕生日を祝います", romaji: "tanjoubi o iwaimasu", bn: "জন্মদিন উদযাপন করছি" },
        { id: "B", text: "生け花をしています", romaji: "ikebana o shiteimasu", bn: "ইকেবana (ফুল সাজানোর শিল্প) করছি" },
        { id: "C", text: "飾りつけをしています", romaji: "kazaritsuke o shiteimasu", bn: "ঘর সাজাচ্ছি / ডেকোরেশন করছি" },
        { id: "D", text: "料理を作っています", romaji: "ryouri o tsukutteimasu", bn: "রান্না করছি" },
      ],
      correctId: "B",
      marks: 4,
      explanationBn: "ছবিতে ফুল সাজানোর ঐতিহ্যবাহী জাপানি শিল্প (ইকেবানা) দেখানো হয়েছে। তাই সঠিক উত্তর হলো 生け花をしています।",
    },
    {
      num: 2,
      prompt: "この<ruby>漢字<rt>かんじ</rt></ruby>の<ruby>読<rt>よ</rt></ruby>み<ruby>方<rt>かた</rt></ruby>として、ただしいものはどれですか：<ruby>毎朝<rt>まいあさ</rt></ruby>、７<ruby>時<rt>じ</rt></ruby>に【<ruby>起<rt>お</rt></ruby>きます】。",
      promptBn: "প্রতিদিন সকাল ৭টায় (ঘুম থেকে উঠি)।",
      options: [
        { id: "A", text: "おきます", romaji: "okimasu", bn: "ঘুম থেকে ওঠা" },
        { id: "B", text: "いきます", romaji: "ikimasu", bn: "যাওয়া" },
        { id: "C", text: "きます", romaji: "kimasu", bn: "আসা" },
        { id: "D", text: "のみます", romaji: "nomimasu", bn: "পান করা" },
      ],
      correctId: "A",
      marks: 4,
      explanationBn: "起きます (Okimasu) এর সঠিক উচ্চারণ হলো 'おきます', যার অর্থ ঘুম থেকে ওঠা।",
    },
    {
      num: 3,
      prompt: "わたしの<ruby>趣味<rt>しゅみ</rt></ruby>は<ruby>写真<rt>しゃしん</rt></ruby>を（　）ことです。",
      promptBn: "আমার শখ হলো ছবি (তোলা)।",
      options: [
        { id: "A", text: "みる", romaji: "miru", bn: "দেখা" },
        { id: "B", text: "とる", romaji: "toru", bn: "তোলা" },
        { id: "C", text: "かく", romaji: "kaku", bn: "লেখা/আঁকা" },
        { id: "D", text: "かう", romaji: "kau", bn: "কেনা" },
      ],
      correctId: "B",
      marks: 4,
      explanationBn: "写真を撮る (shashin o toru) অর্থ ছবি তোলা। তাই শূন্যস্থানে とる বসবে।",
    },
    {
      num: 4,
      prompt: "（　）が<ruby>痛<rt>いた</rt></ruby>いので、<ruby>歯医者<rt>はいしゃ</rt></ruby>に<ruby>行<rt>い</rt></ruby>きます。",
      promptBn: "( ) ব্যথা করছে, তাই ডেন্টিস্টের কাছে যাব।",
      options: [
        { id: "A", text: "あたま", romaji: "atama", bn: "মাথা" },
        { id: "B", text: "おなか", romaji: "onaka", bn: "পেট" },
        { id: "C", text: "は", romaji: "ha", bn: "দাঁত" },
        { id: "D", text: "め", romaji: "me", bn: "চোখ" },
      ],
      correctId: "C",
      marks: 4,
      explanationBn: "দাঁতের ডাক্তার (歯医者 - haisha) এর কাছে যাওয়ার কারণ হলো দাঁত (歯 - ha) ব্যথা।",
    },
    {
      num: 5,
      prompt: "スーパーで<ruby>新鮮<rt>しんせん</rt></ruby>な（　）を<ruby>買<rt>か</rt></ruby>いました。",
      promptBn: "সুপারমার্কেট থেকে তাজা ( ) কিনেছি।",
      options: [
        { id: "A", text: "やさい", romaji: "yasai", bn: "শাকসবজি" },
        { id: "B", text: "くるま", romaji: "kuruma", bn: "গাড়ি" },
        { id: "C", text: "ほん", romaji: "hon", bn: "বই" },
        { id: "D", text: "くつ", romaji: "kutsu", bn: "জুতো" },
      ],
      correctId: "A",
      marks: 4,
      explanationBn: "新鮮 (shinsen) অর্থ তাজা, যা শাকসবজি (やさい - yasai) এর ক্ষেত্রে প্রযোজ্য।",
    },
    {
      num: 6,
      prompt: "【<ruby>空港<rt>くうこう</rt></ruby>】の<ruby>意味<rt>いみ</rt></ruby>としてただしいものはどれですか。",
      promptBn: "空港 (Kuukou) শব্দের সঠিক অর্থ কোনটি?",
      options: [
        { id: "A", text: "Station (রেল স্টেশন)", romaji: "eki", bn: "রেল স্টেশন" },
        { id: "B", text: "Airport (বিমানবন্দর)", romaji: "kuukou", bn: "বিমানবন্দর" },
        { id: "C", text: "Harbor (বন্দর)", romaji: "minato", bn: "সমুদ্র বন্দর" },
        { id: "D", text: "Hospital (হাসপাতাল)", romaji: "byouin", bn: "হাসপাতাল" },
      ],
      correctId: "B",
      marks: 4,
      explanationBn: "空港 (Kuukou) অর্থ বিমানবন্দর (Airport)।",
    },
    {
      num: 7,
      prompt: "あしたの<ruby>天気<rt>てんき</rt></ruby>は（　）でしょう。<ruby>傘<rt>かさ</rt></ruby>を<ruby>持<rt>も</rt></ruby>っていきましょう。",
      promptBn: "আগামীকালের আবহাওয়া ( ) হতে পারে। ছাতা নিয়ে বের হন।",
      options: [
        { id: "A", text: "はれ", romaji: "hare", bn: "রোদেলা" },
        { id: "B", text: "あめ", romaji: "ame", bn: "বৃষ্টি" },
        { id: "C", text: "くもり", romaji: "kumori", bn: "মেঘলা" },
        { id: "D", text: "かぜ", romaji: "kaze", bn: "বাতাস" },
      ],
      correctId: "B",
      marks: 4,
      explanationBn: "যেহেতু ছাতা (傘 - kasa) নিয়ে যাওয়ার কথা বলা হয়েছে, তাই বৃষ্টি (あめ - ame) হবে।",
    },
    {
      num: 8,
      prompt: "この<ruby>部屋<rt>へや</rt></ruby>はとても（　）ですね。<ruby>窓<rt>まど</rt></ruby>を<ruby>開<rt>あ</rt></ruby>けましょう。",
      promptBn: "এই রুমটা বেশ ( )। জানালাটা খুলি।",
      options: [
        { id: "A", text: "すずしい", romaji: "suzushii", bn: "শীতল" },
        { id: "B", text: "あつい", romaji: "atsui", bn: "গরম" },
        { id: "C", text: "さむい", romaji: "samui", bn: "ঠান্ডা" },
        { id: "D", text: "ひろい", romaji: "hiroi", bn: "প্রশস্ত" },
      ],
      correctId: "B",
      marks: 4,
      explanationBn: "জানালা খোলার কারণ হলো রুমটি গরম (暑い - atsui)।",
    },
    {
      num: 9,
      prompt: "にもつが<ruby>重<rt>おも</rt></ruby>いので、（　）を<ruby>呼<rt>よ</rt></ruby>びました。",
      promptBn: "মালামাল ভারী হওয়ায় ( ) ডেকেছি।",
      options: [
        { id: "A", text: "タクシー", romaji: "takushii", bn: "ট্যাক্সি" },
        { id: "B", text: "じてんしゃ", romaji: "jitensha", bn: "সাইকেল" },
        { id: "C", text: "ちかてつ", romaji: "chikatetsu", bn: "মেট্রোরেল" },
        { id: "D", text: "あるき", romaji: "aruki", bn: "হাঁটা" },
      ],
      correctId: "A",
      marks: 4,
      explanationBn: "ভারী লাগেজ বহনের জন্য ট্যাক্সি (タクシー) ডাকার কথা বলা হয়েছে।",
    },
    {
      num: 10,
      prompt: "<ruby>銀行<rt>ぎんこう</rt></ruby>で お<ruby>金<rt>かね</rt></ruby>を（　）。",
      promptBn: "ব্যাংক থেকে টাকা (তুলেছি)।",
      options: [
        { id: "A", text: "おろしました", romaji: "oroshimashita", bn: "তুলেছি / উত্তোলন করেছি" },
        { id: "B", text: "たべました", romaji: "tabemashita", bn: "খেয়েছি" },
        { id: "C", text: "のみました", romaji: "nomimashita", bn: "পান করেছি" },
        { id: "D", text: "うたいました", romaji: "utaimashita", bn: "গান গেয়েছি" },
      ],
      correctId: "A",
      marks: 4,
      explanationBn: "টাকা তোলার জাপানি ক্রিয়াপদ হলো お金を下ろす (okane o orosu)।",
    },
    {
      num: 11,
      prompt: "この<ruby>仕事<rt>しごと</rt></ruby>は とても（　）ですが、やりがいがあります。",
      promptBn: "এই কাজটি বেশ ( ), তবে অর্থবহ।",
      options: [
        { id: "A", text: "たいへん", romaji: "taihen", bn: "কঠিন / পরিশ্রমসাধ্য" },
        { id: "B", text: "きれい", romaji: "kirei", bn: "সুন্দর" },
        { id: "C", text: "しずか", romaji: "shizuka", bn: "শান্ত" },
        { id: "D", text: "ひま", romaji: "hima", bn: "অবসর" },
      ],
      correctId: "A",
      marks: 4,
      explanationBn: "পরিশ্রমসাধ্য কাজের জন্য 大変 (たいへん - taihen) ব্যবহৃত হয়।",
    },
    {
      num: 12,
      prompt: "<ruby>食事<rt>しょくじ</rt></ruby>の<ruby>前<rt>まえ</rt></ruby>に、<ruby>手<rt>て</rt></ruby>を（　）。",
      promptBn: "খাওয়ার আগে হাত (ধুই)।",
      options: [
        { id: "A", text: "あらいます", romaji: "araimasu", bn: "ধোয়া / পরিষ্কার করা" },
        { id: "B", text: "みがきます", romaji: "migakimasu", bn: "ব্রাশ করা" },
        { id: "C", text: "あけます", romaji: "akemasu", bn: "খোলা" },
        { id: "D", text: "しめます", romaji: "shimemasu", bn: "বন্ধ করা" },
      ],
      correctId: "A",
      marks: 4,
      explanationBn: "হাত ধোয়ার ক্রিয়াপদ হলো 手を洗う (te o arau -> araimasu)।",
    },
    {
      num: 13,
      prompt: "「<ruby>来週<rt>らいしゅう</rt></ruby>の<ruby>月曜日<rt>げつようび</rt></ruby>」は、いつのことですか。",
      promptBn: "「来週の月曜日」বলতে কবে বোঝায়?",
      options: [
        { id: "A", text: "আগামী সপ্তাহের সোমবার", romaji: "Next week Monday", bn: "আগামী সপ্তাহের সোমবার" },
        { id: "B", text: "গত সপ্তাহের রবিবার", romaji: "Last week Sunday", bn: "গত সপ্তাহের রবিবার" },
        { id: "C", text: "আজকের দিন", romaji: "Today", bn: "আজকের দিন" },
        { id: "D", text: "আগামী মাসের প্রথম দিন", romaji: "Next month 1st", bn: "আগামী মাসের প্রথম দিন" },
      ],
      correctId: "A",
      marks: 4,
      explanationBn: "来週 (আগামী সপ্তাহ) + 月曜日 (সোমবার) = আগামী সপ্তাহের সোমবার।",
    },
    {
      num: 14,
      prompt: "のどが（　）ので、お<ruby>水<rt>みず</rt></ruby>をください。",
      promptBn: "গলা (শুকিয়ে গেছে), তাই পানি দিন।",
      options: [
        { id: "A", text: "かわいた", romaji: "kawaita", bn: "শুকিয়ে গেছে / তৃষ্ণা পেয়েছে" },
        { id: "B", text: "すいた", romaji: "suita", bn: "খালি হয়েছে (পেট)" },
        { id: "C", text: "いたくなった", romaji: "itakunatta", bn: "ব্যথা করছে" },
        { id: "D", text: "つかれた", romaji: "tsukareta", bn: "ক্লান্ত হয়েছে" },
      ],
      correctId: "A",
      marks: 4,
      explanationBn: "তৃষ্ণা পাওয়ার জাপানি এক্সপ্রেশন: のどがかわく (nodo ga kawaku)।",
    },
  ];

  // Section 2: Questions 15 - 26 (Conversation, 5 marks each = 60 marks)
  const convQuestions = [
    {
      num: 15,
      prompt: "A：トイレはどこですか。<br>B：げんかんの＿＿＿＿。",
      promptBn: "A: টয়লেট কোথায়?<br>B: প্রবেশপথের (গেনকানের) ＿＿＿＿।",
      options: [
        { id: "A", text: "よこです", romaji: "yoko desu", bn: "পাশে" },
        { id: "B", text: "ほしいです", romaji: "hoshii desu", bn: "চাই" },
        { id: "C", text: "たかいです", romaji: "takai desu", bn: "উঁচু / দামি" },
        { id: "D", text: "すきです", romaji: "suki desu", bn: "পছন্দ" },
      ],
      correctId: "A",
      marks: 5,
      explanationBn: "কোথায় জানতে চাইলে অবস্থানের শব্দ 'よこ' (পাশে) সঠিক। げんかんのよこです (প্রবেশপথের পাশে)।",
    },
    {
      num: 16,
      prompt: "A：いっしょに<ruby>昼<rt>ひる</rt></ruby>ごはんを<ruby>食<rt>た</rt></ruby>べませんか。<br>B：ええ、＿＿＿＿。",
      promptBn: "A: একসাথে দুপুরের খাবার খাবেন?<br>B: হ্যাঁ, ＿＿＿＿।",
      options: [
        { id: "A", text: "たべましょう", romaji: "tabemashou", bn: "চলুন খাই" },
        { id: "B", text: "たべません", romaji: "tabemasen", bn: "খাব না" },
        { id: "C", text: "たべたいでした", romaji: "tabetai deshita", bn: "খেতে চেয়েছিলাম" },
        { id: "D", text: "たべてください", romaji: "tabete kudasai", bn: "দয়া করে খান" },
      ],
      correctId: "A",
      marks: 5,
      explanationBn: "আমন্ত্রণে ইতিবাচক সম্মতি জানাতে 〜ましょう (চলুন করি) ব্যবহৃত হয়।",
    },
    {
      num: 17,
      prompt: "A：すみません、このペンを<ruby>使<rt>つか</rt></ruby>ってもいいですか。<br>B：はい、＿＿＿＿。",
      promptBn: "A: মাফ করবেন, এই কলমটি কি ব্যবহার করতে পারি?<br>B: হ্যাঁ, ＿＿＿＿।",
      options: [
        { id: "A", text: "どうぞ", romaji: "douzo", bn: "অবশ্যই / নিন" },
        { id: "B", text: "どうも", romaji: "doumo", bn: "ধন্যবাদ" },
        { id: "C", text: "ごめんなさい", romaji: "gomennasai", bn: "দুঃখিত" },
        { id: "D", text: "さようなら", romaji: "sayounara", bn: "বিদায়" },
      ],
      correctId: "A",
      marks: 5,
      explanationBn: "অনুমতি দেওয়ার পর ভদ্রভাবে 'どうぞ' (দয়া করে নিন) বলা হয়।",
    },
    {
      num: 18,
      prompt: "A：お<ruby>国<rt>くに</rt></ruby>はどちらですか。<br>B：＿＿＿＿。",
      promptBn: "A: আপনার দেশ কোথায়?<br>B: ＿＿＿＿।",
      options: [
        { id: "A", text: "バングラデシュです", romaji: "Banguradeshu desu", bn: "বাংলাদেশ" },
        { id: "B", text: "かいしゃいんです", romaji: "kaishain desu", bn: "কোম্পানি কর্মচারী" },
        { id: "C", text: "にじゅうごさいです", romaji: "nijuugosai desu", bn: "২৫ বছর বয়স" },
        { id: "D", text: "がくせいです", romaji: "gakusei desu", bn: "ছাত্র" },
      ],
      correctId: "A",
      marks: 5,
      explanationBn: "দেশ জানতে চাইলে দেশের নাম (バングラデシュです) উত্তর হবে।",
    },
    {
      num: 19,
      prompt: "A：きのうのテストは どうでしたか。<br>B：＿＿＿＿。",
      promptBn: "A: গতকালের পরীক্ষাটি কেমন ছিল?<br>B: ＿＿＿＿।",
      options: [
        { id: "A", text: "すこし むずかしかったです", romaji: "sukoshi muzukashikatta desu", bn: "কিছুটা কঠিন ছিল" },
        { id: "B", text: "あした あります", romaji: "ashita arimasu", bn: "কালকে আছে" },
        { id: "C", text: "がっこうで うけました", romaji: "gakkou de ukemashita", bn: "স্কুলে দিয়েছি" },
        { id: "D", text: "いいえ、ちがいます", romaji: "iie, chigaimasu", bn: "না, ভুল" },
      ],
      correctId: "A",
      marks: 5,
      explanationBn: "অতীতের অভিজ্ঞতা ও অনুভূতি জানতে চেয়েছে (どうでしたか)। তাই অতীত বিশেষণ 'むずかしかったです' সঠিক।",
    },
    {
      num: 20,
      prompt: "A：お<ruby>疲<rt>つか</rt></ruby>れ<ruby>様<rt>さま</rt></ruby>でした。<br>B：＿＿＿＿。",
      promptBn: "A: কাজের জন্য ধন্যবাদ / পরিশ্রম হয়েছে।<br>B: ＿＿＿＿।",
      options: [
        { id: "A", text: "おつかれさまでした", romaji: "otsukaresama deshita", bn: "আপনাকেও ধন্যবাদ (কাজের সমাপ্তি সম্ভাষণ)" },
        { id: "B", text: "いただきます", romaji: "itadakimasu", bn: "খাওয়া শুরু করার সম্ভাষণ" },
        { id: "C", text: "いってきます", romaji: "ittekimasu", bn: "যাচ্ছি এবং আসব" },
        { id: "D", text: "おかえりなさい", romaji: "okaerinasai", bn: "স্বাগতম (ফিরে আসায়)" },
      ],
      correctId: "A",
      marks: 5,
      explanationBn: "কর্মক্ষেত্রে কাজের শেষে একে অপরকে 'お疲れ様でした' বলা হয়।",
    },
    {
      num: 21,
      prompt: "A：このにもつを<ruby>運<rt>はこ</rt></ruby>びましょうか。<br>B：あ、ありがとうございます。＿＿＿＿。",
      promptBn: "A: এই মালপত্র কি বয়ে নিয়ে যেতে সাহায্য করব?<br>B: ওহ, ধন্যবাদ। ＿＿＿＿।",
      options: [
        { id: "A", text: "おねがいします", romaji: "onegaishimasu", bn: "দয়া করে সাহায্য করুন" },
        { id: "B", text: "けっこうです", romaji: "kekkou desu", bn: "লাগবে না" },
        { id: "C", text: "ごちそうさまでした", romaji: "gochisousama deshita", bn: "খাবারের পর ধন্যবাদ" },
        { id: "D", text: "はじめまして", romaji: "hajimemashite", bn: "প্রথম পরিচয়ের সম্ভাষণ" },
      ],
      correctId: "A",
      marks: 5,
      explanationBn: "সাহায্যের অফার গ্রহণ করতে 'お願いします' (Onegaishimasu) বলা হয়।",
    },
    {
      num: 22,
      prompt: "A：<ruby>日本語<rt>にほんご</rt></ruby>が とても<ruby>上手<rt>じょうず</rt></ruby>ですね。<br>B：いいえ、＿＿＿＿。",
      promptBn: "A: আপনার জাপানি ভাষা তো খুব চমৎকার!<br>B: না, ＿＿＿＿।",
      options: [
        { id: "A", text: "まだまだです", romaji: "madamada desu", bn: "এখনো তেমন কিছু না / শিখছি মাত্র" },
        { id: "B", text: "じょうずです", romaji: "jouzu desu", bn: "হ্যাঁ ভালো" },
        { id: "C", text: "そうです", romaji: "sou desu", bn: "তাই" },
        { id: "D", text: "すごいですね", romaji: "sugoi desu ne", bn: "দারুণ তাই না" },
      ],
      correctId: "A",
      marks: 5,
      explanationBn: "জাপানি সংস্কৃতিতে প্রশংসার বিনয়ী উত্তর হলো 'いいえ、まだまだです' (তেমন কিছু না)।",
    },
    {
      num: 23,
      prompt: "A：レポートは もう<ruby>出<rt>だ</rt></ruby>しましたか。<br>B：いいえ、＿＿＿＿。",
      promptBn: "A: রিপোর্ট কি ইতোমধ্যে জমা দিয়ে দিয়েছেন?<br>B: না, ＿＿＿＿।",
      options: [
        { id: "A", text: "まだです", romaji: "mada desu", bn: "এখনো দিইনি" },
        { id: "B", text: "だしました", romaji: "dashimashita", bn: "দিয়েছি" },
        { id: "C", text: "きのうでした", romaji: "kinou deshita", bn: "গতকাল ছিল" },
        { id: "D", text: "わかりません", romaji: "wakarimasen", bn: "জানি না" },
      ],
      correctId: "A",
      marks: 5,
      explanationBn: "もう〜ましたか (ইতোমধ্যে করেছেন কি?) এর নেতিবাচক উত্তর 'いいえ、まだです' (না, এখনো না)।",
    },
    {
      num: 24,
      prompt: "A：コーヒーと お<ruby>茶<rt>ちゃ</rt></ruby>、どちらがいいですか。<br>B：コーヒーを＿＿＿＿。",
      promptBn: "A: কফি আর চা, কোনটি নেবেন?<br>B: কফি ＿＿＿＿।",
      options: [
        { id: "A", text: "おねがいします", romaji: "onegaishimasu", bn: "দিন / অনুরোধ করছি" },
        { id: "B", text: "すきでした", romaji: "suki deshita", bn: "পছন্দ ছিল" },
        { id: "C", text: "ありません", romaji: "arimasen", bn: "নেই" },
        { id: "D", text: "くださいません", romaji: "kudasaimasen", bn: "দেবেন না" },
      ],
      correctId: "A",
      marks: 5,
      explanationBn: "পছন্দ জানাতে '〜をお願いします' (〜 o onegaishimasu) বলা হয়।",
    },
    {
      num: 25,
      prompt: "A：<ruby>道<rt>みち</rt></ruby>に<ruby>迷<rt>まよ</rt></ruby>ってしまいました。<br>B：＿＿＿＿。",
      promptBn: "A: রাস্তা হারিয়ে ফেলেছি।<br>B: ＿＿＿＿।",
      options: [
        { id: "A", text: "ちずを みましょうか", romaji: "chizu o mimashou ka", bn: "ম্যাপ দেখব কি?" },
        { id: "B", text: "おめでとうございます", romaji: "omedetou gozaimasu", bn: "অভিনন্দন" },
        { id: "C", text: "ごちそうさまです", romaji: "gochisousama desu", bn: "ধন্যবাদ (খাবারের)" },
        { id: "D", text: "はじめまして", romaji: "hajimemashite", bn: "প্রথম দেখা" },
      ],
      correctId: "A",
      marks: 5,
      explanationBn: "রাস্তা হারানোর পর সহায়তামূলক সমাধান হলো ম্যাপ দেখা (地図を見ましょうか)।",
    },
    {
      num: 26,
      prompt: "A：では、また<ruby>明日<rt>あした</rt></ruby>。<br>B：はい、＿＿＿＿。",
      promptBn: "A: তাহলে কালকে আবার দেখা হবে।<br>B: হ্যাঁ, ＿＿＿＿।",
      options: [
        { id: "A", text: "また あした", romaji: "mata ashita", bn: "আবার কাল দেখা হবে" },
        { id: "B", text: "おはようございます", romaji: "ohayou gozaimasu", bn: "শুভ সকাল" },
        { id: "C", text: "おやすみなさい", romaji: "oyasuminasai", bn: "শুভ রাত্রি" },
        { id: "D", text: "おひさしぶりです", romaji: "ohisashiburi desu", bn: "অনেক দিন পর দেখা" },
      ],
      correctId: "A",
      marks: 5,
      explanationBn: "বিদায়ের সময় 'また明日' এর প্রত্যুত্তরে 'はい、また明日' বলা হয়।",
    },
  ];

  // Section 3: Questions 27 - 36 (Listening, 6 marks each = 64 marks total)
  const listenQuestions = [
    {
      num: 27,
      prompt: "<ruby>仕事<rt>しごと</rt></ruby>のことは、だれに<ruby>聞<rt>き</rt></ruby>けばいいですか？",
      promptBn: "কাজের ব্যাপারে কার কাছে জিজ্ঞাসা করতে হবে?",
      audioUrl: "/audio/test37/q27.mp3",
      transcriptJp: "男：すみません、仕事の手順がわからないんですが...<br>女：あ、それなら川崎さんに聞いてみてください。",
      transcriptBn: "পুরুষ: মাফ করবেন, কাজের নিয়মটা বুঝতে পারছি না...<br>মহিলা: ওহ, তাহলে কাওয়াসাকি সানকে জিজ্ঞাসা করে দেখুন।",
      options: [
        { id: "A", text: "渡辺さん (Watanabe-san)", romaji: "Watanabe-san", bn: "ওয়াতানাবে সান" },
        { id: "B", text: "川崎さん (Kawasaki-san)", romaji: "Kawasaki-san", bn: "কাওয়াসাকি সান" },
        { id: "C", text: "林さん (Hayashi-san)", romaji: "Hayashi-san", bn: "হায়াশি সান" },
        { id: "D", text: "田中さん (Tanaka-san)", romaji: "Tanaka-san", bn: "তানাকা সান" },
      ],
      correctId: "B",
      marks: 6,
      explanationBn: "মহিলাটি সংলাপে স্পষ্ট পরামর্শ দিয়েছেন: '川崎さんに聞いてみてください' (কাওয়াসাকি সানকে জিজ্ঞাসা করুন)।",
    },
    {
      num: 28,
      prompt: "<ruby>男<rt>おとこ</rt></ruby>の<ruby>人<rt>ひと</rt></ruby>は、<ruby>何時<rt>なんじ</rt></ruby>に<ruby>来<rt>き</rt></ruby>ますか？",
      promptBn: "লোকটি কয়টার সময় আসবে?",
      audioUrl: "/audio/test37/q28.mp3",
      transcriptJp: "女：明日の会議、2時からですが来られますか？<br>男：2時はちょっと無理なので、30分遅れて行きます。",
      transcriptBn: "মহিলা: আগামীকালের মিটিং ২টা থেকে, আপনি কি আসতে পারবেন?<br>পুরুষ: ২টায় একটু সমস্যা, আমি ৩০ মিনিট দেরিতে যাব।",
      options: [
        { id: "A", text: "2:00 (にじ)", romaji: "ni-ji", bn: "২:০০ টা" },
        { id: "B", text: "2:30 (にじはん)", romaji: "ni-ji han", bn: "২:৩০ টা" },
        { id: "C", text: "3:00 (さんじ)", romaji: "san-ji", bn: "৩:০০ টা" },
        { id: "D", text: "1:30 (いちじはん)", romaji: "ichi-ji han", bn: "১:৩০ টা" },
      ],
      correctId: "B",
      marks: 6,
      explanationBn: "২টার চেয়ে ৩০ মিনিট দেরি (30分遅れて) অর্থাৎ ২:৩০ মিনিটে আসবে।",
    },
    {
      num: 29,
      prompt: "<ruby>女<rt>おんな</rt></ruby>の<ruby>人<rt>ひと</rt></ruby>は、<ruby>何<rt>なに</rt></ruby>を<ruby>買<rt>か</rt></ruby>いますか？",
      promptBn: "মহিলাটি কী কিনবেন?",
      audioUrl: "/audio/test37/q29.mp3",
      transcriptJp: "男：何か飲み物買ってくるよ。お茶でいい？<br>女：ううん、ジュースをお願い。",
      transcriptBn: "পুরুষ: কিছু পানীয় কিনে আনছি। চা হলে চলবে?<br>মহিলা: না, একটা জুস এনে দিও।",
      options: [
        { id: "A", text: "お茶 (চা)", romaji: "ocha", bn: "চা" },
        { id: "B", text: "ジュース (জুস)", romaji: "juusu", bn: "জুস" },
        { id: "C", text: "コーヒー (কফি)", romaji: "koohii", bn: "কফি" },
        { id: "D", text: "水 (পানি)", romaji: "mizu", bn: "পানি" },
      ],
      correctId: "B",
      marks: 6,
      explanationBn: "মহিলাটি জুস চেয়েছেন: 'ジュースをお願い' (জুস এনে দাও)।",
    },
    {
      num: 30,
      prompt: "<ruby>明日<rt>あした</rt></ruby>は、どこで<ruby>会<rt>あ</rt></ruby>いますか？",
      promptBn: "আগামীকাল তারা কোথায় দেখা করবে?",
      audioUrl: "/audio/test37/q30.mp3",
      transcriptJp: "女：明日は駅の改札口で待ってるね。<br>男：改札は混むから、南口のカフェにしようよ。<br>女：わかった、そうしよう。",
      transcriptBn: "মহিলা: কাল স্টেশনের টিকিট গেটের সামনে অপেক্ষা করব।<br>পুরুষ: গেটে ভিড় থাকবে, দক্ষিণ গেটের ক্যাফেতে বসি।<br>মহিলা: ঠিক আছে, তাই হোক।",
      options: [
        { id: "A", text: "駅の改札口 (টিকিট গেট)", romaji: "kaisatsuguchi", bn: "স্টেশনের টিকিট গেট" },
        { id: "B", text: "南口のカフェ (দক্ষিণ গেটের ক্যাফে)", romaji: "minamiguchi no kafe", bn: "দক্ষিণ গেটের ক্যাফে" },
        { id: "C", text: "北口のコンビニ (উত্তর গেটের কনভিনি)", romaji: "kitaguchi no konbini", bn: "উত্তর গেটের কনভিনি" },
        { id: "D", text: "公園 (পার্ক)", romaji: "kouen", bn: "পার্ক" },
      ],
      correctId: "B",
      marks: 6,
      explanationBn: "পুরুষটির প্রস্তাবে মহিলাটি সম্মতি দেয়: '南口のカフェにしよう' -> 'そうしよう' (দক্ষিণ গেটের ক্যাফে)।",
    },
    {
      num: 31,
      prompt: "<ruby>男<rt>おとこ</rt></ruby>の<ruby>人<rt>ひと</rt></ruby>は、<ruby>今<rt>いま</rt></ruby>から<ruby>何<rt>なに</rt></ruby>をしますか？",
      promptBn: "লোকটি এখন থেকে কী করবে?",
      audioUrl: "/audio/test37/q31.mp3",
      transcriptJp: "女：田中さん、先に資料のコピーをお願いできますか？<br>男：はい、すぐやります。",
      transcriptBn: "মহিলা: তানাকা সান, আগে ডকুমেন্টসগুলো ফটোকপি করে দেবেন?<br>পুরুষ: হ্যাঁ, এখুনি করছি।",
      options: [
        { id: "A", text: "資料をコピーする (ডকুমেন্ট ফটোকপি)", romaji: "shiryou o kopii suru", bn: "ডকুমেন্ট ফটোকপি" },
        { id: "B", text: "メールを送る (ইমেইল পাঠানো)", romaji: "meeru o okuru", bn: "ইমেইল পাঠানো" },
        { id: "C", text: "会議に出る (মিটিংয়ে যাওয়া)", romaji: "kaigi ni deru", bn: "মিটিংয়ে যাওয়া" },
        { id: "D", text: "掃除をする (পরিষ্কার করা)", romaji: "souji o suru", bn: "পরিষ্কার করা" },
      ],
      correctId: "A",
      marks: 6,
      explanationBn: "লোকটিকে আগে ফটোকপি করার নির্দেশ দেওয়া হয়েছে: '資料のコピーをお願いできますか'。",
    },
    {
      num: 32,
      prompt: "<ruby>病院<rt>びょういん</rt></ruby>の<ruby>休<rt>やす</rt></ruby>みは<ruby>何曜日<rt>なんようび</rt></ruby>ですか？",
      promptBn: "হাসপাতালের ছুটির দিন কোনটি?",
      audioUrl: "/audio/test37/q32.mp3",
      transcriptJp: "受付：診察は月曜から土曜までです。日曜と祝日は休診となります。",
      transcriptBn: "রিসেপশন: ডাক্তার দেখানোর সময় সোম থেকে শনিবার। রবিবার ও সরকারি ছুটির দিন বন্ধ থাকে।",
      options: [
        { id: "A", text: "月曜日 (সোমবার)", romaji: "getsuyoubi", bn: "সোমবার" },
        { id: "B", text: "土曜日 (শনিবার)", romaji: "doyoubi", bn: "শনিবার" },
        { id: "C", text: "日曜日 (রবিবার)", romaji: "nichiyoubi", bn: "রবিবার" },
        { id: "D", text: "水曜日 (বুধবার)", romaji: "suiyoubi", bn: "বুধবার" },
      ],
      correctId: "C",
      marks: 6,
      explanationBn: "রিসিপশনিস্ট স্পষ্টভাবে বলেছেন: '日曜と祝日は休診' (রবিবার ও বন্ধের দিন ছুটি)।",
    },
    {
      num: 33,
      prompt: "<ruby>次<rt>つぎ</rt></ruby>のバスは、<ruby>何番<rt>なんばん</rt></ruby>ののりばから<ruby>出<rt>で</rt></ruby>ますか？",
      promptBn: "পরবর্তী বাসটি কত নম্বর প্ল্যাটফর্ম থেকে ছাড়বে?",
      audioUrl: "/audio/test37/q33.mp3",
      transcriptJp: "案内：空港行きのバスは、本日は3番のりばから発車いたします。",
      transcriptBn: "ঘোষণা: বিমানবন্দরগামী বাসটি আজ ৩ নম্বর প্ল্যাটফর্ম থেকে ছাড়বে।",
      options: [
        { id: "A", text: "1番 (১ নম্বর)", romaji: "ichi-ban", bn: "১ নম্বর" },
        { id: "B", text: "2番 (২ নম্বর)", romaji: "ni-ban", bn: "২ নম্বর" },
        { id: "C", text: "3番 (৩ নম্বর)", romaji: "san-ban", bn: "৩ নম্বর" },
        { id: "D", text: "4番 (৪ নম্বর)", romaji: "yon-ban", bn: "৪ নম্বর" },
      ],
      correctId: "C",
      marks: 6,
      explanationBn: "ঘোষণায় স্পষ্ট বলা হয়েছে: '3番のりばから発車いたします' (৩ নম্বর প্ল্যাটফর্ম)।",
    },
    {
      num: 34,
      prompt: "<ruby>男<rt>おとこ</rt></ruby>の<ruby>人<rt>ひと</rt></ruby>は、どうして<ruby>遅<rt>おく</rt></ruby>れましたか？",
      promptBn: "লোকটি কেন দেরিতে এসেছে?",
      audioUrl: "/audio/test37/q34.mp3",
      transcriptJp: "男：すみません、電車が事故で止まってしまって...<br>女：そうだったんですね。大丈夫ですよ。",
      transcriptBn: "পুরুষ: মাফ করবেন, দুর্ঘটনার কারণে ট্রেন থেমে গিয়েছিল...<br>মহিলা: তাই নাকি, ঠিক আছে সমস্যা নেই।",
      options: [
        { id: "A", text: "電車が止まったから (ট্রেন থেমে যাওয়ার কারণে)", romaji: "densha ga tomatta", bn: "ট্রেন থেমে যাওয়ার কারণে" },
        { id: "B", text: "朝寝坊したから (দেরিতে ঘুম ভাঙার কারণে)", romaji: "asanebou shita", bn: "দেরিতে ঘুম ভাঙার কারণে" },
        { id: "C", text: "道に迷ったから (রাস্তা হারানোর কারণে)", romaji: "michi ni mayotta", bn: "রাস্তা হারানোর কারণে" },
        { id: "D", text: "雨が降ったから (বৃষ্টির কারণে)", romaji: "ame ga futta", bn: "বৃষ্টির কারণে" },
      ],
      correctId: "A",
      marks: 6,
      explanationBn: "লোকটির কারণ: '電車が事故で止まってしまって' (ট্রেন থেমে যাওয়া)।",
    },
    {
      num: 35,
      prompt: "<ruby>女<rt>おんな</rt></ruby>の<ruby>人<rt>ひと</rt></ruby>は、<ruby>何<rt>なに</rt></ruby>を<ruby>持<rt>も</rt></ruby>っていきますか？",
      promptBn: "মহিলাটি সঙ্গে কী নিয়ে যাবেন?",
      audioUrl: "/audio/test37/q35.mp3",
      transcriptJp: "男：明日のバーベキュー、飲み物はこっちで用意するから、おにぎりだけお願いできる？<br>女：うん、わかった。おにぎり持っていくね。",
      transcriptBn: "পুরুষ: কালকের বারবিকিউ-এর ড্রিংকস আমরা ব্যবস্থা করব, তুমি শুধু ওনিগিরি আনতে পারবে?<br>মহিলা: হ্যাঁ ঠিক আছে, ওনিগিরি নিয়ে আসব।",
      options: [
        { id: "A", text: "おにぎり (রাইস বল / ওনিগিরি)", romaji: "onigiri", bn: "ওনিগিরি (রাইস বল)" },
        { id: "B", text: "飲み物 (পানীয়)", romaji: "nomimono", bn: "পানীয়" },
        { id: "C", text: "お肉 (মাংস)", romaji: "oniku", bn: "মাংস" },
        { id: "D", text: "野菜 (শাকসবজি)", romaji: "yasai", bn: "শাকসবজি" },
      ],
      correctId: "A",
      marks: 7,
      explanationBn: "মহিলাটি ওনিগিরি নিয়ে যেতে রাজি হন: 'おにぎり持っていくね'।",
    },
    {
      num: 36,
      prompt: "<ruby>次<rt>つぎ</rt></ruby>の<ruby>授業<rt>じゅぎょう</rt></ruby>は<ruby>何曜日<rt>なんようび</rt></ruby>ですか？",
      promptBn: "পরবর্তী ক্লাসটি কবে?",
      audioUrl: "/audio/test37/q36.mp3",
      transcriptJp: "先生：月曜日の授業は休みです。次は水曜日に来てください。",
      transcriptBn: "শিক্ষক: সোমবারের ক্লাস বন্ধ থাকবে। পরবর্তী ক্লাস বুধবারে, সবাই চলে আসবেন।",
      options: [
        { id: "A", text: "月曜日 (সোমবার)", romaji: "getsuyoubi", bn: "সোমবার" },
        { id: "B", text: "火曜日 (মঙ্গলবার)", romaji: "kayoubi", bn: "মঙ্গলবার" },
        { id: "C", text: "水曜日 (বুধবার)", romaji: "suiyoubi", bn: "বুধবার" },
        { id: "D", text: "木曜日 (বৃহস্পতিবার)", romaji: "mokuyoubi", bn: "বৃহস্পতিবার" },
      ],
      correctId: "C",
      marks: 7,
      explanationBn: "শিক্ষকের ঘোষণা: '次は水曜日に来てください' (পরবর্তী ক্লাস বুধবার)।",
    },
  ];

  // Section 4: Questions 37 - 46 (Reading, 7 marks each = 70 marks)
  const readQuestions = [
    {
      num: 37,
      prompt: "イベントに<ruby>参加<rt>さんか</rt></ruby>するのに、いくらかかりますか？",
      promptBn: "ইভেন্টে অংশগ্রহণ করতে কত ফি দিতে হবে?",
      passage: `<div class="p-4 rounded-xl border border-blue-200 bg-blue-50/50 dark:bg-blue-950/20 text-sm">
        <h3 class="font-bold text-base text-blue-900 dark:text-blue-300 border-b pb-2 mb-2">【地域交流フェスティバル】</h3>
        <p>日時：12月15日（日）10:00〜15:00<br>場所：市民センター 3階ホール<br>参加費：<strong>200円</strong>（小学生以下は無料）</p>
      </div>`,
      imageUrl: "/images/test37/notice_poster_37.webp",
      options: [
        { id: "A", text: "0円 (無料)", romaji: "zero-en", bn: "০ ইয়েন (বিনামূল্যে)" },
        { id: "B", text: "100円", romaji: "hyaku-en", bn: "১০০ ইয়েন" },
        { id: "C", text: "200円", romaji: "nihyaku-en", bn: "২০০ ইয়েন" },
        { id: "D", text: "500円", romaji: "gohyaku-en", bn: "৫০০ ইয়েন" },
      ],
      correctId: "C",
      marks: 7,
      explanationBn: "নোটিশে '参加費：200円' স্পষ্ট রয়েছে। শিশুদের জন্য ফ্রি কিন্তু সাধারণ অংশগ্রহণকারীদের জন্য ২০০円।",
    },
    {
      num: 38,
      prompt: "フェスティバルは<ruby>何時<rt>なんじ</rt></ruby>から始まりますか？",
      promptBn: "ফেস্টিভাল কয়টা থেকে শুরু হবে?",
      passage: `<div class="p-4 rounded-xl border border-blue-200 bg-blue-50/50 dark:bg-blue-950/20 text-sm">
        <p>日時：12月15日（日）10:00〜15:00<br>場所：市民センター 3階ホール</p>
      </div>`,
      options: [
        { id: "A", text: "9:00", romaji: "ku-ji", bn: "৯:০০ টা" },
        { id: "B", text: "10:00", romaji: "juu-ji", bn: "১০:০০ টা" },
        { id: "C", text: "12:00", romaji: "juuni-ji", bn: "১২:০০ টা" },
        { id: "D", text: "15:00", romaji: "juugo-ji", bn: "১৫:০০ টা" },
      ],
      correctId: "B",
      marks: 7,
      explanationBn: "নোটিশে সময়সীমা 10:00〜15:00 উল্লেখ থাকায় শুরুর সময় ১০:০০ টা।",
    },
    {
      num: 39,
      prompt: "ゴミを<ruby>捨<rt>す</rt></ruby>てるとき、どうしなければなりませんか？",
      promptBn: "আবর্জনা ফেলার সময় কী নিয়ম মানতে হবে?",
      passage: `<div class="p-4 rounded-xl border border-amber-200 bg-amber-50/50 dark:bg-amber-950/20 text-sm">
        <h3 class="font-bold text-base text-amber-900 dark:text-amber-300 border-b pb-2 mb-2">【アパートのゴミ出しルール】</h3>
        <p>・燃えるゴミ：火曜日・金曜日の朝8時までに出してください。<br>・必ず【指定の黄色い袋】に入れて出してください。<br>・前日の夜には出さないでください。</p>
      </div>`,
      options: [
        { id: "A", text: "指定の黄色い袋に入れる (নির্দিষ্ট হলুদ ব্যাগে রাখা)", romaji: "shitei no kiiroi bukuro", bn: "নির্দিষ্ট হলুদ ব্যাগে রাখা" },
        { id: "B", text: "前日の夜に出す (আগের দিন রাতে ফেলা)", romaji: "zenjitsu no yoru", bn: "আগের দিন রাতে ফেলা" },
        { id: "C", text: "何時でも出してよい (যেকোনো সময় ফেলা যাবে)", romaji: "itsudemo yoi", bn: "যেকোনো সময় ফেলা যাবে" },
        { id: "D", text: "黒い袋に入れる (কালো ব্যাগে রাখা)", romaji: "kuroi bukuro", bn: "কালো ব্যাগে রাখা" },
      ],
      correctId: "A",
      marks: 7,
      explanationBn: "রুলে স্পষ্ট লেখা আছে: '必ず指定の黄色い袋に入れて出してください' (অবশ্যই নির্ধারিত হলুদ ব্যাগে ফেলতে হবে)।",
    },
    {
      num: 40,
      prompt: "<ruby>燃<rt>も</rt></ruby>えるゴミは<ruby>何曜日<rt>なんようび</rt></ruby>に出しますか？",
      promptBn: "দাহ্য বর্জ্য (燃えるゴミ) কোন কোন বারে ফেলতে হবে?",
      passage: `<div class="p-4 rounded-xl border border-amber-200 bg-amber-50/50 dark:bg-amber-950/20 text-sm">
        <p>・燃えるゴミ：火曜日・金曜日の朝8時までに出してください。</p>
      </div>`,
      options: [
        { id: "A", text: "月曜日と木曜日 (সোম ও বৃহস্পতি)", romaji: "getsuyoubi to mokuyoubi", bn: "সোম ও বৃহস্পতি" },
        { id: "B", text: "火曜日と金曜日 (মঙ্গল ও শুক্রবার)", romaji: "kayoubi to kinyoubi", bn: "মঙ্গল ও শুক্রবার" },
        { id: "C", text: "水曜日と土曜日 (বুধ ও শনিবার)", romaji: "suiyoubi to doyoubi", bn: "বুধ ও শনিবার" },
        { id: "D", text: "日曜日だけ (শুধু রবিবার)", romaji: "nichiyoubi dake", bn: "শুধু রবিবার" },
      ],
      correctId: "B",
      marks: 7,
      explanationBn: "নোটিশে লেখা: '火曜日・金曜日の朝8時まで' (মঙ্গলবার ও শুক্রবার)।",
    },
    {
      num: 41,
      prompt: "図書館で本を何冊まで借りることができますか？",
      promptBn: "লাইব্রেরি থেকে সর্বোচ্চ কয়টি বই ধার নেওয়া যায়?",
      passage: `<div class="p-4 rounded-xl border border-emerald-200 bg-emerald-50/50 dark:bg-emerald-950/20 text-sm">
        <h3 class="font-bold text-base text-emerald-900 dark:text-emerald-300 border-b pb-2 mb-2">【中央図書館のご案内】</h3>
        <p>・貸出冊数：お一人様<strong>5冊</strong>まで<br>・貸出期間：2週間<br>・返却期限を守ってください。</p>
      </div>`,
      options: [
        { id: "A", text: "3冊 (৩টি)", romaji: "san-satsu", bn: "৩টি" },
        { id: "B", text: "5冊 (৫টি)", romaji: "go-satsu", bn: "৫টি" },
        { id: "C", text: "10冊 (১০টি)", romaji: "jussatsu", bn: "১০টি" },
        { id: "D", text: "何冊でも (যত ইচ্ছা)", romaji: "nansatsudemo", bn: "যত ইচ্ছা" },
      ],
      correctId: "B",
      marks: 7,
      explanationBn: "貸出冊数：お一人様5冊まで (জনপ্রতি সর্বোচ্চ ৫টি বই)।",
    },
    {
      num: 42,
      prompt: "本は何日間借りることができますか？",
      promptBn: "বই কত দিনের জন্য ধার রাখা যাবে?",
      passage: `<div class="p-4 rounded-xl border border-emerald-200 bg-emerald-50/50 dark:bg-emerald-950/20 text-sm">
        <p>・貸出期間：<strong>2週間</strong></p>
      </div>`,
      options: [
        { id: "A", text: "1週間 (১ সপ্তাহ)", romaji: "isshuukan", bn: "১ সপ্তাহ" },
        { id: "B", text: "2週間 (২ সপ্তাহ)", romaji: "nishuu-kan", bn: "২ সপ্তাহ" },
        { id: "C", text: "1か月 (১ মাস)", romaji: "ikkagetsu", bn: "১ মাস" },
        { id: "D", text: "3日間 (৩ দিন)", romaji: "mikkakan", bn: "৩ দিন" },
      ],
      correctId: "B",
      marks: 7,
      explanationBn: "貸出期間：2週間 (ধার নেওয়ার মেয়াদ ২ সপ্তাহ)।",
    },
    {
      num: 43,
      prompt: "メールの送り主は、何を頼んでいますか？",
      promptBn: "ইমেইল প্রেরক কী অনুরোধ করেছেন?",
      passage: `<div class="p-4 rounded-xl border border-slate-200 bg-slate-50 dark:bg-slate-900 text-sm">
        <p>件名：明日のシフトについて<br>山田さん、お疲れ様です。明日の午後、急用が入ってしまいました。もしよろしければ、シフトを代わっていただけませんか？</p>
      </div>`,
      options: [
        { id: "A", text: "シフトを代わってほしい (কাজের শিফট বদলে দিতে)", romaji: "shifuto o kawatte hoshii", bn: "কাজের শিফট বদলে দিতে" },
        { id: "B", text: "お金を貸してほしい (টাকা ধার দিতে)", romaji: "okane o kashite hoshii", bn: "টাকা ধার দিতে" },
        { id: "C", text: "ご飯を食べに行きたい (খাবার খেতে যেতে)", romaji: "gohan o tabeni ikitai", bn: "খাবার খেতে যেতে" },
        { id: "D", text: "仕事を辞めたい (কাজ ছেড়ে দিতে)", romaji: "shigoto o yametai", bn: "কাজ ছেড়ে দিতে" },
      ],
      correctId: "A",
      marks: 7,
      explanationBn: "ইমেইলে স্পষ্ট অনুরোধ: 'シフトを代わっていただけませんか？' (শিফট কি বদলে দেওয়া যাবে?)।",
    },
    {
      num: 44,
      prompt: "この薬は、いつ飲みますか？",
      promptBn: "এই ওষুধটি কখন খেতে হবে?",
      passage: `<div class="p-4 rounded-xl border border-purple-200 bg-purple-50/50 dark:bg-purple-950/20 text-sm">
        <h3 class="font-bold text-base text-purple-900 dark:text-purple-300 border-b pb-2 mb-2">【お薬の説明書】</h3>
        <p>用法・用量：1日3回、<strong>毎食後30分以内</strong>に水またはぬるま湯でお飲みください。</p>
      </div>`,
      options: [
        { id: "A", text: "食事の前 (খাওয়ার আগে)", romaji: "shokuji no mae", bn: "খাওয়ার আগে" },
        { id: "B", text: "毎食後 (প্রতিবার খাবারের পর)", romaji: "maishokugo", bn: "প্রতিবার খাবারের পর" },
        { id: "C", text: "寝る前 (ঘুমানোর আগে)", romaji: "neru mae", bn: "ঘুমানোর আগে" },
        { id: "D", text: "朝起きたときだけ (শুধু সকালে ঘুম থেকে উঠে)", romaji: "asa okita toki", bn: "শুধু সকালে ঘুম থেকে উঠে" },
      ],
      correctId: "B",
      marks: 7,
      explanationBn: "নির্দেশিকায় লেখা: '毎食後30分以内' (প্রতিবার খাবারের ৩০ মিনিটের মধ্যে)।",
    },
    {
      num: 45,
      prompt: "1日に何回薬を飲みますか？",
      promptBn: "দিনে কতবার ওষুধ খেতে হবে?",
      passage: `<div class="p-4 rounded-xl border border-purple-200 bg-purple-50/50 dark:bg-purple-950/20 text-sm">
        <p>用法・用量：<strong>1日3回</strong>、毎食後30分以内に水またはぬるま湯でお飲みください。</p>
      </div>`,
      options: [
        { id: "A", text: "1回 (১ বার)", romaji: "ikkai", bn: "১ বার" },
        { id: "B", text: "2回 (২ বার)", romaji: "nikai", bn: "২ বার" },
        { id: "C", text: "3回 (৩ বার)", romaji: "sankai", bn: "৩ বার" },
        { id: "D", text: "4回 (৪ বার)", romaji: "yonkai", bn: "৪ বার" },
      ],
      correctId: "C",
      marks: 7,
      explanationBn: "নির্দেশিকায় লেখা: '1日3回' (দিনে ৩ বার)।",
    },
    {
      num: 46,
      prompt: "台風のとき、何をしなければなりませんか？",
      promptBn: "ঘূর্ণিঝড়ের সময় কী করতে হবে?",
      passage: `<div class="p-4 rounded-xl border border-rose-200 bg-rose-50/50 dark:bg-rose-950/20 text-sm">
        <h3 class="font-bold text-base text-rose-900 dark:text-rose-300 border-b pb-2 mb-2">【台風接近に伴う注意】</h3>
        <p>強い台風が近づいています。<br>・不要な外出は控えてください。<br>・ベランダの植木鉢などは部屋の中に入れてください。</p>
      </div>`,
      options: [
        { id: "A", text: "外へ遊びに行く (বাইরে খেলতে যাওয়া)", romaji: "soto e asobi ni iku", bn: "বাইরে খেলতে যাওয়া" },
        { id: "B", text: "ベランダの物を部屋に入れる (বারান্দার জিনিস ঘরে ঢোকানো)", romaji: "beranda no mono o heya ni ireru", bn: "বারান্দার জিনিস ঘরে ঢোকানো" },
        { id: "C", text: "窓を開けておく (জানালা খোলা রাখা)", romaji: "mado o akete oku", bn: "জানালা খোলা রাখা" },
        { id: "D", text: "旅行に行く (ভ্রমণে বের হওয়া)", romaji: "ryokou ni iku", bn: "ভ্রমণে বের হওয়া" },
      ],
      correctId: "B",
      marks: 7,
      explanationBn: "ঘূর্ণিঝড়ের সতর্কবার্তায় বলা হয়েছে: 'ベランダの植木鉢などは部屋の中に入れてください' (বারান্দার জিনিস ঘরে ঢুকিয়ে রাখুন)।",
    },
  ];

  // Insert all questions
  const allGroups = [
    { section: sec1, questions: vocabQuestions },
    { section: sec2, questions: convQuestions },
    { section: sec3, questions: listenQuestions },
    { section: sec4, questions: readQuestions },
  ];

  let orderCount = 1;

  for (const group of allGroups) {
    for (const q of group.questions) {
      // Optional QuestionGroup for listening or passage
      let qGroupId: string | null = null;
      const qAny = q as any;
      if (qAny.passage || qAny.audioUrl || qAny.transcriptJp) {
        const createdGroup = await prisma.questionGroup.create({
          data: {
            kind: qAny.audioUrl ? GroupKind.AUDIO : GroupKind.PASSAGE,
            passage: qAny.passage || null,
            mediaUrl: qAny.audioUrl || qAny.imageUrl || null,
            playLimit: 2,
            transcripts: qAny.transcriptJp
              ? JSON.stringify({ jp: qAny.transcriptJp, bn: qAny.transcriptBn })
              : null,
          },
        });
        qGroupId = createdGroup.id;
      }

      const createdQuestion = await prisma.question.create({
        data: {
          type: QuestionType.MCQ_SINGLE,
          skill: group.section.skill || SkillType.VOCABULARY,
          difficulty: 1,
          tags: ["jft-basic-a2", `mock-37-q${q.num}`],
          groupId: qGroupId,
          prompt: q.prompt,
          promptBn: q.promptBn,
          imageUrl: (q as any).imageUrl || null,
          audioUrl: (q as any).audioUrl || null,
          content: {
            options: q.options.map((o) => ({
              id: o.id,
              text: o.text,
              romaji: o.romaji,
              bn: o.bn,
            })),
          },
          answerKey: {
            correctOptionId: q.correctId,
          },
          explanationBn: q.explanationBn,
          defaultMarks: q.marks,
          status: "PUBLISHED",
        },
      });

      // Link to test section
      await prisma.testQuestion.create({
        data: {
          sectionId: group.section.id,
          questionId: createdQuestion.id,
          order: orderCount,
          marks: q.marks,
        },
      });

      // If it's one of the first 8 questions, also link to freeDemoTest
      if (orderCount <= 8) {
        let demoSec = await prisma.testSection.findFirst({
          where: { testId: freeDemoTest.id, skill: group.section.skill },
        });
        if (!demoSec) {
          demoSec = await prisma.testSection.create({
            data: {
              testId: freeDemoTest.id,
              title: group.section.title,
              order: group.section.order,
              skill: group.section.skill,
              instructions: group.section.instructions,
            },
          });
        }
        await prisma.testQuestion.create({
          data: {
            sectionId: demoSec.id,
            questionId: createdQuestion.id,
            order: orderCount,
            marks: q.marks,
          },
        });
      }

      orderCount++;
    }
  }

  console.log(`Successfully seeded Mock Test 37 with ${orderCount - 1} questions.`);
}
