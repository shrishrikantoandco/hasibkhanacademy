import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = (
    process.env.NEXT_PUBLIC_APP_URL || "https://hasibkhanacademy.com"
  ).replace(/\/$/, "");

  const staticPaths = [
    "",
    "/courses",
    "/free-mock-test",
    "/success-stories",
    "/teacher",
    "/faq",
    "/notices",
    "/contact",
    "/en",
    "/en/courses",
    "/en/free-mock-test",
    "/en/success-stories",
    "/en/teacher",
    "/en/faq",
    "/en/notices",
    "/en/contact",
  ];

  const now = new Date();
  return staticPaths.map((path) => ({
    url: `${baseUrl}${path}`,
    lastModified: now,
    changeFrequency: path === "" || path === "/en" ? "weekly" : "monthly",
    priority: path === "" || path === "/en" ? 1.0 : 0.8,
  }));
}
