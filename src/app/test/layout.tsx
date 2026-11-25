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
    <div className="min-h-screen bg-[#f4f7fb] text-slate-900 antialiased font-sans">
      {children}
    </div>
  );
}
