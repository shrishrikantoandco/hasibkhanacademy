import type { Metadata } from "next";
import { NextIntlClientProvider } from "next-intl";
import { getMessages } from "next-intl/server";
import { ThemeProvider } from "@/components/theme-provider";
import { SessionProvider } from "@/components/session-provider";
import { Navbar } from "@/components/navbar";
import { Footer } from "@/components/footer";
import { MobileCta } from "@/components/mobile-cta";
import { SetHtmlLang } from "@/components/set-html-lang";
import { routing } from "@/i18n/routing";
import { notFound } from "next/navigation";

export const metadata: Metadata = {
  title: "Hasib Khan Academy | হাসিব খান একাডেমি — Japanese Language & JFT-Basic",
  description: "Learn Japanese from N5 to JFT-Basic with Hasib Khan Sensei. Realistic dynamic mock tests, live classes on Google Meet, and full exam prep.",
  authors: [{ name: "Hasib Khan" }],
  openGraph: {
    title: "Hasib Khan Academy | হাসিব খান একাডেমি — Japanese Language & JFT-Basic",
    description: "Learn Japanese from N5 to JFT-Basic with Hasib Khan Sensei. Realistic dynamic mock tests, live classes on Google Meet, and full exam prep.",
    images: [
      {
        url: `${process.env.NEXT_PUBLIC_BASE_URL}/images/hasib-khan-sensei.jpg`,
      },
    ],
    type: "website",
    siteName: "Hasib Khan Academy",
  },
  twitter: {
    card: "summary_large_image",
    title: "Hasib Khan Academy | হাসিব খান একাডেমি — Japanese Language & JFT-Basic",
    description: "Learn Japanese from N5 to JFT-Basic with Hasib Khan Sensei. Realistic dynamic mock tests, live classes on Google Meet, and full exam prep.",
    images: [
      {
        url: `${process.env.NEXT_PUBLIC_BASE_URL}/images/hasib-khan-sensei.jpg`,
      },
    ],
  },
};

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;

  if (!routing.locales.includes(locale as "bn" | "en")) {
    notFound();
  }

  const messages = await getMessages();

  return (
    <div className="min-h-screen flex flex-col antialiased pb-16 sm:pb-0">
      <SetHtmlLang lang={locale} />
      <SessionProvider>
        <ThemeProvider attribute="class" defaultTheme="light" enableSystem disableTransitionOnChange>
          <NextIntlClientProvider locale={locale} messages={messages}>
            <Navbar />
            <main className="flex-1 relative z-10">{children}</main>
            <Footer />
            <MobileCta />
          </NextIntlClientProvider>
        </ThemeProvider>
      </SessionProvider>
    </div>
  );
}
