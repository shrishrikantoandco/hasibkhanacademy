import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { FileText, Video, ExternalLink, Download } from "lucide-react";
import { Link } from "@/i18n/routing";

export default async function MaterialsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const isBn = locale === "bn";
  const session = await auth();

  if (!session?.user?.id) return null;

  // Find verified courses
  const enrollments = await prisma.enrollment.findMany({
    where: { userId: session.user.id, status: "VERIFIED" },
    include: {
      course: {
        include: {
          materials: {
            orderBy: { order: "asc" },
          },
        },
      },
    },
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl sm:text-2xl font-black text-[var(--foreground)]">
          {isBn ? "কোর্স স্টাডি ম্যাটেরিয়ালস" : "Course Study Materials"}
        </h1>
        <p className="text-xs text-[var(--muted-foreground)] mt-1">
          {isBn
            ? "আপনার এনরোল করা কোর্সের সমস্ত বই, শিট, পিডিএফ ও রেকর্ডকৃত ক্লাসের লিঙ্ক।"
            : "All books, study sheets, PDFs, and class recordings for your enrolled courses."}
        </p>
      </div>

      {enrollments.length === 0 ? (
        <div className="p-8 rounded-2xl border border-[var(--border)] bg-[var(--surface)] text-center space-y-3">
          <p className="text-sm text-[var(--muted-foreground)]">
            {isBn
              ? "আপনি এখনও কোনো সক্রিয় কোর্সে যুক্ত হননি। কোর্স ভেরিফাই হওয়ার পর ম্যাটেরিয়ালস এখানে প্রদর্শিত হবে।"
              : "Materials will appear here once your course enrollment is verified."}
          </p>
          <Link
            href="/courses"
            className="inline-block px-5 py-2.5 rounded-lg bg-[var(--primary)] text-white text-xs font-bold shadow hover:opacity-95"
          >
            {isBn ? "কোর্সসমূহ দেখুন" : "Browse Courses"}
          </Link>
        </div>
      ) : (
        <div className="space-y-6">
          {enrollments.map((enr) => (
            <div
              key={enr.id}
              className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-4"
            >
              <h2 className="text-lg font-bold text-[var(--foreground)] border-b border-[var(--border)] pb-3">
                {isBn ? enr.course.titleBn : enr.course.titleEn}
              </h2>

              {enr.course.materials.length === 0 ? (
                <p className="text-xs text-[var(--muted-foreground)] py-2">
                  {isBn ? "এই কোর্সের জন্য এখনও কোনো ম্যাটেরিয়াল যুক্ত করা হয়নি।" : "No materials uploaded yet for this course."}
                </p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {enr.course.materials.map((mat) => (
                    <div
                      key={mat.id}
                      className="p-4 rounded-xl border border-[var(--border)] bg-[var(--background)] flex items-center justify-between gap-3 text-xs"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-lg bg-[var(--primary-tint)] flex items-center justify-center text-[var(--primary)] shrink-0">
                          {mat.type === "RECORDING" ? (
                            <Video className="w-4 h-4" />
                          ) : (
                            <FileText className="w-4 h-4" />
                          )}
                        </div>
                        <div>
                          <span className="font-bold text-[var(--foreground)] block">{mat.title}</span>
                          <span className="text-[10px] text-[var(--muted-foreground)] uppercase font-semibold">
                            {mat.type}
                          </span>
                        </div>
                      </div>

                      <a
                        href={mat.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-3 py-1.5 rounded-md bg-[var(--surface-muted)] hover:bg-[var(--primary-tint)] hover:text-[var(--primary)] text-[var(--foreground)] font-bold flex items-center gap-1 transition-colors"
                      >
                        <span>{isBn ? "ওপেন" : "Open"}</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
