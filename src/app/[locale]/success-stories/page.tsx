import { SuccessStoriesPageClient } from "./success-stories-page-client";
import { Metadata } from "next";
import * as fs from "fs";
import * as path from "path";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const isBn = locale === "bn";

  return {
    title: isBn
      ? "শিক্ষার্থীদের সাফল্যের গৌরবগাঁথা ও ভিসা অর্জন | হাসিব খান একাডেমি"
      : "Student Wall of Fame & Japan Visa Milestones | Hasib Khan Academy",
    description: isBn
      ? "হাসিব খান একাডেমি থেকে জাপানি ভাষা শিখে JFT-Basic, JLPT ও NAT-TEST উত্তীর্ণ হয়ে জাপানের স্টুডেন্ট ও জব ভিসা অর্জনকারী শিক্ষার্থীদের শতভাগ আসল সনদ ও অর্জনের প্রদর্শনী।"
      : "Authentic JLPT/NAT-TEST score sheets, Certificates of Eligibility (COE), and Japanese Visa achievements from Hasib Khan Academy students.",
  };
}

export default async function SuccessStoriesPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const isBn = locale === "bn";

  let driftItems: Array<{
    image: string;
    title?: string;
  }> = [];

  try {
    const jsonPath = path.join(process.cwd(), "public", "success-images.json");
    if (fs.existsSync(jsonPath)) {
      const data = JSON.parse(fs.readFileSync(jsonPath, "utf-8"));
      driftItems = data.map((item: any, idx: number) => ({
        image: item.secure_url,
        title: isBn ? `অফিসিয়াল সনদ #${idx + 1}` : `Official Credential #${idx + 1}`,
      }));
    }
  } catch (error) {
    console.error("Error loading success images for DriftWall:", error);
  }

  return <SuccessStoriesPageClient locale={locale} items={driftItems} />;
}
