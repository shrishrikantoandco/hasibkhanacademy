import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "CBT Exam Engine | Hasib Khan Academy",
  description: "Computer-Based Testing (CBT) Mock Exam Engine for JFT-Basic A2 and JLPT",
};

export default function CbtLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 antialiased font-sans">
      {children}
    </div>
  );
}
