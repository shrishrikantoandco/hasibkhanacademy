import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";

export default async function VerifyEmailPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const session = await auth();
  if (!session?.user?.id) redirect(locale === "bn" ? "/login" : `/${locale}/login`);
  const isBn = locale === "bn";
  return (
    <div className="max-w-lg mx-auto px-4 py-16 text-center space-y-4">
      <h1 className="text-2xl font-bold">{isBn ? "ইমেইল যাচাই করুন" : "Verify your email"}</h1>
      <p className="text-sm text-[var(--muted-foreground)]">
        {isBn ? "পোর্টাল ব্যবহার করতে আপনার ইমেইল যাচাই করুন। আপনার ইনবক্সে পাঠানো লিংকটি খুলুন।" : "Verify your email to access the portal. Open the link sent to your inbox."}
      </p>
    </div>
  );
}
