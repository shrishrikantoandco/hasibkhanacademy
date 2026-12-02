import type { Metadata } from "next";
import "./globals.css";
import { validateEnv } from "@/lib/env";
validateEnv();
import { Noto_Serif_Bengali, Plus_Jakarta_Sans } from "next/font/google";

export const metadata: Metadata = {
  icons: {
    icon: [
      { url: "/images/hasib-khan-logo.png", sizes: "96x96", type: "image/png" },
      { url: "/images/hasib-khan-sensei.jpg", sizes: "512x512", type: "image/jpeg" },
    ],
    shortcut: "/images/hasib-khan-logo.png",
    apple: "/images/hasib-khan-logo.png",
  },
};

const notoSerifBn = Noto_Serif_Bengali({
  subsets: ["bengali"],
  variable: "--font-bn",
  display: "swap",
  weight: ["400", "500", "600", "700"],
});

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
  weight: ["400", "500", "600", "700", "800"],
});

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${notoSerifBn.variable} ${plusJakartaSans.variable}`}>{children}</body>
    </html>
  );
}
