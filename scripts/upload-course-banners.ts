/**
 * Uploads the three course banner images to Cloudinary and stores the
 * resulting URLs on Course.image.
 *
 * Run: pnpm upload:banners
 */
import path from "node:path";
import { PrismaClient } from "@prisma/client";
import { loadEnv, PROJECT_ROOT } from "./mock/source";
import { uploadToCloudinary } from "./mock/cloudinary";

const BANNERS = [
  { slug: "n5-jft", file: "n5-jft.jpeg" },
  { slug: "jft-full", file: "jft-course.jpeg" },
  { slug: "jft-pro-mock-test", file: "jft-pro-mock-test.jpeg" },
];

async function main() {
  loadEnv();
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME || "";
  const apiKey = process.env.CLOUDINARY_API_KEY || "";
  const apiSecret = process.env.CLOUDINARY_API_SECRET || "";
  if (!cloudName || !apiKey || !apiSecret) {
    throw new Error("CLOUDINARY_CLOUD_NAME / CLOUDINARY_API_KEY / CLOUDINARY_API_SECRET must be set in .env");
  }

  const prisma = new PrismaClient();
  try {
    for (const banner of BANNERS) {
      const result = await uploadToCloudinary({
        filePath: path.join(PROJECT_ROOT, "public", "images", "banners", banner.file),
        publicId: `hasib-khan-academy/courses/banners/${banner.slug}`,
        resourceType: "image",
        cloudName,
        apiKey,
        apiSecret,
      });
      const updated = await prisma.course.updateMany({
        where: { slug: banner.slug },
        data: { image: result.secureUrl },
      });
      console.log(`${banner.slug}: ${result.secureUrl} (courses updated: ${updated.count})`);
    }
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
