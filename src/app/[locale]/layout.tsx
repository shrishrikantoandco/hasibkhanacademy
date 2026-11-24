import type { Metadata } from "next";
import { Noto_Serif_Bengali, Plus_Jakarta_Sans } from "next/font/google";
import { NextIntlClientProvider } from "next-intl";
import { getMessages } from "next-intl/server";
import { ThemeProvider } from "@/components/theme-provider";
import { SessionProvider } from "@/components/session-provider";
import { Navbar } from "@/components/navbar";
import { Footer } from "@/components/footer";
import { MobileCta } from "@/components/mobile-cta";
import { JapaneseSiteBackground } from "@/components/japanese-site-background";
import { routing } from "@/i18n/routing";
import { notFound } from "next/navigation";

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

export const metadata: Metadata = {
  title: "Hasib Khan Academy | হাসিব খান একাডেমি — Japanese Language & JFT-Basic",
  description: "Learn Japanese from N5 to JFT-Basic with Hasib Khan Sensei. Realistic dynamic mock tests, live classes on Google Meet, and full exam prep.",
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
    <html lang={locale} suppressHydrationWarning className={`${notoSerifBn.variable} ${plusJakartaSans.variable}`}>
      <body className="min-h-screen flex flex-col antialiased pb-16 sm:pb-0">
        <SessionProvider>
          <ThemeProvider attribute="class" defaultTheme="light" enableSystem disableTransitionOnChange>
            <NextIntlClientProvider locale={locale} messages={messages}>
              <JapaneseSiteBackground />
              <Navbar />
              <main className="flex-1 relative z-10">{children}</main>
              <Footer />
              <MobileCta />
            </NextIntlClientProvider>
          </ThemeProvider>
        </SessionProvider>
      </body>
    </html>
  );
}
