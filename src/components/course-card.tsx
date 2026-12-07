"use client";

import * as React from "react";
import Image from "next/image";
import { Link } from "@/i18n/routing";
import { Clock, Calendar, Users, ArrowRight } from "lucide-react";
import { formatPrice } from "@/lib/utils";

export interface CourseCardData {
  id: string;
  slug: string;
  titleBn: string;
  titleEn: string;
  descriptionBn: string;
  descriptionEn: string;
  durationMonths: number;
  fee: number | string;
  discountFee?: number | string | null;
  earlyBirdSeatsLeft?: number | null;
  scheduleTextBn: string;
  scheduleTextEn: string;
  startInfoBn?: string | null;
  startInfoEn?: string | null;
  demoVideoUrl?: string | null;
  image?: string | null;
}

interface CourseCardProps {
  course: CourseCardData;
  locale?: string;
  onEnrollClick: (courseId: string) => void;
}

export function CourseCard({ course, locale = "bn", onEnrollClick }: CourseCardProps) {
  const isBn = locale === "bn";
  const title = isBn ? course.titleBn : course.titleEn;
  const description = isBn ? course.descriptionBn : course.descriptionEn;
  const schedule = isBn ? course.scheduleTextBn : course.scheduleTextEn;
  const startInfo = isBn ? course.startInfoBn : course.startInfoEn;

  const regularFee = Number(course.fee);
  const discountFee = course.discountFee ? Number(course.discountFee) : null;
  const hasDiscount = discountFee !== null && discountFee < regularFee;
  const discountAmount = hasDiscount ? regularFee - discountFee : 0;

  return (
    <div className="flex flex-col rounded-xl border border-[var(--border)]/80 bg-[var(--surface)]/85 dark:bg-[var(--surface)]/80 backdrop-blur-md shadow-sm hover:border-[var(--primary)] hover:shadow-md transition-all duration-200 overflow-hidden">
      {/* Course banner */}
      {course.image && (
        <div className="border-b border-[var(--border)]/60 bg-[var(--surface-muted)]">
          <Image
            src={course.image}
            alt={title}
            width={1200}
            height={1200}
            sizes="(max-width: 768px) 100vw, (max-width: 1280px) 50vw, 33vw"
            className="w-full h-auto object-cover"
          />
        </div>
      )}

      <div className="p-6 flex flex-col flex-1 justify-between">
        <div>
        {/* Top badges */}
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[var(--primary-tint)] text-[var(--primary)]">
            <Clock className="w-3 h-3" />
            <span>{isBn ? `${course.durationMonths} মাস মেয়াদী` : `${course.durationMonths} Months`}</span>
          </span>

          {course.earlyBirdSeatsLeft !== null && course.earlyBirdSeatsLeft !== undefined && course.earlyBirdSeatsLeft > 0 && (
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-500/10 text-amber-700 dark:text-amber-400 border border-amber-500/20">
              <Users className="w-3 h-3" />
              <span>
                {isBn ? `প্রথম ব্যাচে মাত্র ${course.earlyBirdSeatsLeft}টি আসন বাকি` : `Only ${course.earlyBirdSeatsLeft} seats left`}
              </span>
            </span>
          )}
        </div>

        {/* Title */}
        <h3 className="text-xl font-bold text-[var(--foreground)] tracking-tight">
          {title}
        </h3>

        {/* Description */}
        <p className="mt-2 text-sm text-[var(--muted-foreground)] line-clamp-3 leading-relaxed">
          {description}
        </p>

        {/* Schedule & Start Info */}
        <div className="mt-4 space-y-2 py-3 border-y border-[var(--border)]/70 text-xs">
          <div className="flex items-start gap-2 text-[var(--foreground)]/90">
            <Calendar className="w-3.5 h-3.5 text-[var(--primary)] shrink-0 mt-0.5" />
            <span><strong>{isBn ? "ক্লাস শিডিউল:" : "Schedule:"}</strong> {schedule}</span>
          </div>
          {startInfo && (
            <div className="flex items-center gap-2 text-[var(--muted-foreground)]">
              <span className="w-1.5 h-1.5 rounded-full bg-[var(--primary)] shrink-0" />
              <span><strong>{isBn ? "ক্লাস শুরু:" : "Starts:"}</strong> {startInfo}</span>
            </div>
          )}
        </div>
      </div>

      {/* Pricing & CTA */}
      <div className="mt-6 pt-2">
        <div className="flex items-baseline gap-2 mb-4">
          <span className="text-2xl font-black text-[var(--primary)]">
            {formatPrice(discountFee || regularFee, locale)}
          </span>
          {hasDiscount && (
            <>
              <span className="text-sm line-through text-[var(--muted-foreground)]">
                {formatPrice(regularFee, locale)}
              </span>
              <span className="text-xs font-bold text-emerald-700 dark:text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded">
                {isBn ? `৳${discountAmount.toLocaleString()} ছাড়` : `Save ৳${discountAmount}`}
              </span>
            </>
          )}
        </div>

        <div className="grid grid-cols-2 gap-2">
          <Link
            href={`/courses/${course.slug}`}
            className="inline-flex items-center justify-center gap-1 px-3 py-2 text-xs font-semibold rounded-lg border border-[var(--border)] text-[var(--foreground)] hover:bg-[var(--surface-muted)] transition-colors"
          >
            <span>{isBn ? "বিস্তারিত দেখুন" : "Details"}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>

          <button
            onClick={() => onEnrollClick(course.id)}
            className="inline-flex items-center justify-center px-4 py-2 text-xs font-semibold rounded-lg bg-[var(--primary)] text-white hover:opacity-95 shadow-sm transition-opacity"
          >
            {isBn ? "ভর্তি হন" : "Enroll Now"}
          </button>
        </div>
      </div>
      </div>
    </div>
  );
}
