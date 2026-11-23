"use client";

import * as React from "react";
import { CourseCard, CourseCardData } from "@/components/course-card";
import { EnrollModal } from "@/components/enroll-modal";

export function CoursesClient({
  locale,
  courses,
}: {
  locale: string;
  courses: CourseCardData[];
}) {
  const isBn = locale === "bn";
  const [modalOpen, setModalOpen] = React.useState(false);
  const [selectedCourseId, setSelectedCourseId] = React.useState<string | undefined>(undefined);

  const handleEnrollClick = (courseId: string) => {
    setSelectedCourseId(courseId);
    setModalOpen(true);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16">
      <div className="text-center max-w-2xl mx-auto mb-12">
        <span className="text-xs font-bold uppercase tracking-wider text-[var(--primary)]">
          {isBn ? "কোর্সসমূহ" : "All Courses"}
        </span>
        <h1 className="text-3xl sm:text-4xl font-black text-[var(--foreground)] tracking-tight mt-1">
          {isBn ? "জাপানি ভাষা ও JFT প্রস্তুতি কোর্স" : "Japanese Language & JFT Prep Courses"}
        </h1>
        <p className="mt-2 text-sm text-[var(--muted-foreground)]">
          {isBn
            ? "প্রতিটি কোর্সে রয়েছে গুগল মিটে লাইভ ইন্টারঅ্যাক্টিভ ক্লাস, পূর্ণাঙ্গ শিট/পিডিএফ এবং বাস্তবমুখী মক টেস্ট।"
            : "Every course features interactive Google Meet classes, complete PDF study materials, and dynamic mock tests."}
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {courses.map((course) => (
          <CourseCard
            key={course.id}
            course={course}
            locale={locale}
            onEnrollClick={handleEnrollClick}
          />
        ))}
      </div>

      <EnrollModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        courses={courses}
        selectedCourseId={selectedCourseId}
        locale={locale}
      />
    </div>
  );
}
