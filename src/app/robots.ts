import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const baseUrl = (
    process.env.NEXT_PUBLIC_APP_URL || "https://hasibkhanacademy.com"
  ).replace(/\/$/, "");

  return {
    rules: [
      {
        userAgent: "*",
        allow: [
          "/",
          "/en",
          "/courses",
          "/free-mock-test",
          "/success-stories",
          "/teacher",
          "/faq",
          "/notices",
          "/contact",
        ],
        disallow: ["/admin", "/en/admin", "/portal", "/en/portal", "/api/"],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
