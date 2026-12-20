"use client";

import * as React from "react";
import Image from "next/image";
import {
  Trophy,
  Plus,
  Search,
  Filter,
  Edit2,
  Trash2,
  Star,
  CheckCircle2,
  X,
  ExternalLink,
  ImageIcon,
  UserCheck,
  AlertCircle,
  Loader2,
  Eye,
  SlidersHorizontal,
  Upload,
} from "lucide-react";

interface StudentOption {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  image: string | null;
}

interface HostedImage {
  filename: string;
  public_id: string;
  secure_url: string;
  width?: number;
  height?: number;
  bytes?: number;
}

interface SuccessStoryItem {
  id: string;
  title: string;
  story: string;
  studentName: string;
  studentId: string | null;
  student?: StudentOption | null;
  imageUrl: string;
  publicId: string | null;
  batchName: string | null;
  jlptLevel: string | null;
  currentStatus: string | null;
  quote: string | null;
  featured: boolean;
  order: number;
  createdAt: string;
}

const JLPT_LEVELS = [
  "JFT-Basic",
  "JLPT N5",
  "JLPT N4",
  "JLPT N3",
  "JLPT N2",
  "SSW Visa",
  "NAT-TEST",
  "Student Visa",
  "Engineer Visa",
];

export function SuccessStoriesClient({
  locale,
  initialStories,
  students,
  hostedImages,
}: {
  locale: string;
  initialStories: SuccessStoryItem[];
  students: StudentOption[];
  hostedImages: HostedImage[];
}) {
  const isBn = locale === "bn";

  const [stories, setStories] = React.useState<SuccessStoryItem[]>(initialStories);
  const [galleryList, setGalleryList] = React.useState<HostedImage[]>(hostedImages);
  const [search, setSearch] = React.useState("");
  const [selectedLevel, setSelectedLevel] = React.useState("ALL");

  // Modal states
  const [isFormOpen, setIsFormOpen] = React.useState(false);
  const [isGalleryOpen, setIsGalleryOpen] = React.useState(false);
  const [gallerySearch, setGallerySearch] = React.useState("");
  const [editingStory, setEditingStory] = React.useState<SuccessStoryItem | null>(null);
  const [previewStory, setPreviewStory] = React.useState<SuccessStoryItem | null>(null);

  // Upload states
  const [uploadingImage, setUploadingImage] = React.useState(false);
  const fileInputRef = React.useRef<HTMLInputElement | null>(null);
  const galleryFileInputRef = React.useRef<HTMLInputElement | null>(null);
  const headerFileInputRef = React.useRef<HTMLInputElement | null>(null);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    setUploadingImage(true);
    setErrorMsg(null);
    try {
      const uploadedItems: HostedImage[] = [];
      let lastUrl = "";
      let lastPublicId = "";

      for (const file of files) {
        const data = new FormData();
        data.append("file", file);
        data.append("purpose", "success-story");

        const res = await fetch("/api/admin/upload", {
          method: "POST",
          body: data,
        });

        const result = await res.json();
        if (!res.ok || !result.success) {
          throw new Error(result.error || "Upload failed");
        }

        lastUrl = result.url;
        lastPublicId = result.publicId;
        uploadedItems.push({
          filename: file.name,
          public_id: result.publicId,
          secure_url: result.url,
          width: result.width,
          height: result.height,
          bytes: result.bytes,
        });
      }

      if (lastUrl) {
        setFormData((prev) => ({
          ...prev,
          imageUrl: lastUrl,
          publicId: lastPublicId,
        }));
      }

      setGalleryList((prev) => [...uploadedItems.reverse(), ...prev]);
      setSuccessMsg(
        isBn
          ? `${uploadedItems.length}টি ছবি সফলভাবে ক্লাউডিনারিতে আপলোড হয়েছে!`
          : `${uploadedItems.length} image${uploadedItems.length > 1 ? "s" : ""} uploaded to Cloudinary successfully!`
      );
      setTimeout(() => setSuccessMsg(null), 3500);
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to upload image");
    } finally {
      setUploadingImage(false);
      if (e.target) e.target.value = "";
    }
  };

  // Form states
  const [formData, setFormData] = React.useState({
    title: "",
    story: "",
    studentName: "",
    studentId: "",
    imageUrl: "",
    publicId: "",
    batchName: "",
    jlptLevel: "JFT-Basic",
    currentStatus: "",
    quote: "",
    featured: true,
    order: 0,
  });

  const [submitting, setSubmitting] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);
  const [successMsg, setSuccessMsg] = React.useState<string | null>(null);

  // Gallery pagination
  const [galleryPage, setGalleryPage] = React.useState(1);
  const GALLERY_PER_PAGE = 36;

  // Filtered stories
  const filteredStories = stories.filter((s) => {
    const matchesSearch =
      s.title.toLowerCase().includes(search.toLowerCase()) ||
      s.studentName.toLowerCase().includes(search.toLowerCase()) ||
      (s.currentStatus && s.currentStatus.toLowerCase().includes(search.toLowerCase())) ||
      (s.batchName && s.batchName.toLowerCase().includes(search.toLowerCase()));

    const matchesLevel =
      selectedLevel === "ALL" || s.jlptLevel?.toLowerCase() === selectedLevel.toLowerCase();

    return matchesSearch && matchesLevel;
  });

  // Filtered hosted images for gallery picker
  const filteredGalleryImages = galleryList.filter((img) =>
    img.filename.toLowerCase().includes(gallerySearch.toLowerCase())
  );
  const totalGalleryPages = Math.ceil(filteredGalleryImages.length / GALLERY_PER_PAGE);
  const currentGalleryImages = filteredGalleryImages.slice(
    (galleryPage - 1) * GALLERY_PER_PAGE,
    galleryPage * GALLERY_PER_PAGE
  );

  const openCreateModal = () => {
    setEditingStory(null);
    setFormData({
      title: "",
      story: "",
      studentName: "",
      studentId: "",
      imageUrl: hostedImages[0]?.secure_url || "",
      publicId: hostedImages[0]?.public_id || "",
      batchName: "",
      jlptLevel: "JFT-Basic",
      currentStatus: "",
      quote: "",
      featured: true,
      order: stories.length + 1,
    });
    setErrorMsg(null);
    setIsFormOpen(true);
  };

  const openEditModal = (item: SuccessStoryItem) => {
    setEditingStory(item);
    setFormData({
      title: item.title,
      story: item.story,
      studentName: item.studentName,
      studentId: item.studentId || "",
      imageUrl: item.imageUrl,
      publicId: item.publicId || "",
      batchName: item.batchName || "",
      jlptLevel: item.jlptLevel || "JFT-Basic",
      currentStatus: item.currentStatus || "",
      quote: item.quote || "",
      featured: item.featured,
      order: item.order,
    });
    setErrorMsg(null);
    setIsFormOpen(true);
  };

  const handleStudentSelectChange = (studentId: string) => {
    if (!studentId) {
      setFormData((prev) => ({ ...prev, studentId: "" }));
      return;
    }
    const found = students.find((st) => st.id === studentId);
    setFormData((prev) => ({
      ...prev,
      studentId,
      studentName: found ? found.name : prev.studentName,
    }));
  };

  const handleSelectGalleryImage = (img: HostedImage) => {
    setFormData((prev) => ({
      ...prev,
      imageUrl: img.secure_url,
      publicId: img.public_id,
    }));
    setIsGalleryOpen(false);
  };

  const handleSubmitForm = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg(null);

    try {
      if (!formData.title.trim() || !formData.story.trim() || !formData.imageUrl.trim()) {
        throw new Error(
          isBn
            ? "শিরোনাম, বিস্তারিত গল্প এবং শিক্ষার্থীর ছবি আবশ্যক।"
            : "Title, story details, and student photo are required."
        );
      }

      const url = editingStory
        ? `/api/admin/success-stories/${editingStory.id}`
        : `/api/admin/success-stories`;
      const method = editingStory ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to save success story");
      }

      if (editingStory) {
        setStories((prev) => prev.map((s) => (s.id === editingStory.id ? data.story : s)));
        setSuccessMsg(isBn ? "সফলতার গল্প আপডেট হয়েছে!" : "Success story updated!");
      } else {
        setStories((prev) => [data.story, ...prev]);
        setSuccessMsg(isBn ? "নতুন গল্প সফলভাবে যুক্ত হয়েছে!" : "New success story added!");
      }

      setIsFormOpen(false);
      setTimeout(() => setSuccessMsg(null), 4000);
    } catch (err: any) {
      setErrorMsg(err.message || "An error occurred");
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleFeatured = async (story: SuccessStoryItem) => {
    try {
      const newFeatured = !story.featured;
      const res = await fetch(`/api/admin/success-stories/${story.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ featured: newFeatured }),
      });
      const data = await res.json();
      if (data.success) {
        setStories((prev) =>
          prev.map((s) => (s.id === story.id ? { ...s, featured: newFeatured } : s))
        );
      }
    } catch (err) {
      console.error("Toggle featured error:", err);
    }
  };

  const handleDeleteStory = async (id: string) => {
    if (
      !confirm(
        isBn
          ? "আপনি কি নিশ্চিত যে এই সফলতার গল্পটি মুছে ফেলতে চান?"
          : "Are you sure you want to delete this success story?"
      )
    ) {
      return;
    }

    try {
      const res = await fetch(`/api/admin/success-stories/${id}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (data.success) {
        setStories((prev) => prev.filter((s) => s.id !== id));
        setSuccessMsg(isBn ? "গল্পটি মুছে ফেলা হয়েছে।" : "Story deleted successfully.");
        setTimeout(() => setSuccessMsg(null), 3000);
      }
    } catch (err) {
      console.error("Delete error:", err);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Banner / Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 rounded-2xl bg-gradient-to-r from-red-600 via-rose-600 to-amber-600 text-white shadow-lg relative overflow-hidden">
        <div className="relative z-10">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/20 backdrop-blur-md text-xs font-semibold uppercase tracking-wider mb-2">
            <Trophy className="w-3.5 h-3.5 text-amber-200" />
            {isBn ? "সফল শিক্ষার্থী শোকেস" : "Student Showcase"}
          </div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
            {isBn ? "সফলতার গল্প ব্যবস্থাপনা" : "Success Stories Manager"}
          </h1>
          <p className="text-sm text-white/90 mt-1 max-w-xl">
            {isBn
              ? "জাপানি ভাষা শিখে জাপানে ভিসা ও ক্যারিয়ার গড়া শিক্ষার্থীদের গল্প যুক্ত ও পরিচালনা করুন।"
              : "Manage student testimonials, visa successes, and JLPT/JFT achievements."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 relative z-10 shrink-0">
          <input
            ref={headerFileInputRef}
            type="file"
            accept="image/*"
            multiple
            onChange={handleFileUpload}
            className="hidden"
          />
          <button
            type="button"
            disabled={uploadingImage}
            onClick={() => headerFileInputRef.current?.click()}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 text-white border border-white/30 backdrop-blur-md font-bold text-sm shadow-sm transition-all active:scale-95 disabled:opacity-60"
          >
            {uploadingImage ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Upload className="w-4 h-4" />
            )}
            {uploadingImage
              ? isBn
                ? "আপলোড হচ্ছে..."
                : "Uploading..."
              : isBn
              ? "নতুন ছবি আপলোড"
              : "Upload New Images"}
          </button>

          <button
            type="button"
            onClick={() => setIsGalleryOpen(true)}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 text-white border border-white/30 backdrop-blur-md font-bold text-sm shadow-sm transition-all active:scale-95"
          >
            <ImageIcon className="w-4 h-4" />
            {isBn ? `গ্যালারি (${galleryList.length})` : `Gallery (${galleryList.length})`}
          </button>

          <button
            onClick={openCreateModal}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white text-rose-700 hover:bg-rose-50 font-bold text-sm shadow-md transition-all active:scale-95"
          >
            <Plus className="w-4 h-4" />
            {isBn ? "নতুন গল্প যোগ করুন" : "Add Success Story"}
          </button>
        </div>

        {/* Decorative background circle */}
        <div className="absolute -right-10 -bottom-10 w-48 h-48 rounded-full bg-white/10 blur-2xl pointer-events-none" />
      </div>

      {/* Notifications */}
      {successMsg && (
        <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200 flex items-center justify-between animate-in fade-in slide-in-from-top-2">
          <div className="flex items-center gap-3 text-sm font-semibold">
            <CheckCircle2 className="w-5 h-5 text-emerald-600" />
            {successMsg}
          </div>
          <button onClick={() => setSuccessMsg(null)}>
            <X className="w-4 h-4 text-emerald-600" />
          </button>
        </div>
      )}

      {errorMsg && !isFormOpen && (
        <div className="p-4 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200 flex items-center justify-between">
          <span className="text-sm font-semibold">{errorMsg}</span>
          <button onClick={() => setErrorMsg(null)}>
            <X className="w-4 h-4 text-rose-600" />
          </button>
        </div>
      )}

      {/* Stats bar */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="p-4 rounded-xl bg-[var(--surface)] border border-[var(--border)]">
          <p className="text-xs font-medium text-[var(--muted)]">
            {isBn ? "মোট সফলতার গল্প" : "Total Stories"}
          </p>
          <p className="text-2xl font-black text-[var(--foreground)] mt-1">{stories.length}</p>
        </div>
        <div className="p-4 rounded-xl bg-[var(--surface)] border border-[var(--border)]">
          <p className="text-xs font-medium text-[var(--muted)]">
            {isBn ? "ল্যান্ডিং স্লাইডারে ফিচার্ড" : "Featured in Slider"}
          </p>
          <p className="text-2xl font-black text-rose-600 mt-1">
            {stories.filter((s) => s.featured).length}
          </p>
        </div>
        <div className="p-4 rounded-xl bg-[var(--surface)] border border-[var(--border)]">
          <p className="text-xs font-medium text-[var(--muted)]">
            {isBn ? "ক্লাউডিনারি হোস্টেড ছবি" : "Cloudinary Images"}
          </p>
          <p className="text-2xl font-black text-indigo-600 mt-1">{galleryList.length}</p>
        </div>
        <div className="p-4 rounded-xl bg-[var(--surface)] border border-[var(--border)]">
          <p className="text-xs font-medium text-[var(--muted)]">
            {isBn ? "ভিসা / পাস ক্যাটাগরি" : "JLPT / Exam Types"}
          </p>
          <p className="text-2xl font-black text-amber-600 mt-1">
            {new Set(stories.map((s) => s.jlptLevel).filter(Boolean)).size}
          </p>
        </div>
      </div>

      {/* Search & Filter Toolbar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 p-4 rounded-xl bg-[var(--surface)] border border-[var(--border)]">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--muted)]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={
              isBn
                ? "শিক্ষার্থীর নাম, শিরোনাম বা পদবী দিয়ে খুঁজুন..."
                : "Search by student, title, or status..."
            }
            className="w-full pl-10 pr-4 py-2 rounded-lg bg-[var(--background)] border border-[var(--border)] text-sm focus:outline-none focus:ring-2 focus:ring-[var(--primary)] text-[var(--foreground)]"
          />
        </div>

        <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0">
          <Filter className="w-4 h-4 text-[var(--muted)] shrink-0" />
          <button
            onClick={() => setSelectedLevel("ALL")}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all shrink-0 ${
              selectedLevel === "ALL"
                ? "bg-[var(--primary)] text-white shadow-sm"
                : "bg-[var(--background)] border border-[var(--border)] text-[var(--muted)] hover:text-[var(--foreground)]"
            }`}
          >
            {isBn ? "সবগুলো" : "All"} ({stories.length})
          </button>
          {JLPT_LEVELS.slice(0, 5).map((lvl) => (
            <button
              key={lvl}
              onClick={() => setSelectedLevel(lvl)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all shrink-0 ${
                selectedLevel === lvl
                  ? "bg-[var(--primary)] text-white shadow-sm"
                  : "bg-[var(--background)] border border-[var(--border)] text-[var(--muted)] hover:text-[var(--foreground)]"
              }`}
            >
              {lvl}
            </button>
          ))}
        </div>
      </div>

      {/* Stories Grid */}
      {filteredStories.length === 0 ? (
        <div className="text-center py-16 bg-[var(--surface)] rounded-2xl border border-dashed border-[var(--border)]">
          <Trophy className="w-12 h-12 mx-auto text-[var(--muted)] mb-3 opacity-40" />
          <p className="text-base font-bold text-[var(--foreground)]">
            {isBn ? "কোনো সফলতার গল্প পাওয়া যায়নি" : "No success stories found"}
          </p>
          <p className="text-sm text-[var(--muted)] mt-1">
            {isBn
              ? "নতুন গল্প যুক্ত করতে উপরের বাটনে ক্লিক করুন।"
              : "Click 'Add Success Story' above to create one."}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredStories.map((item) => (
            <div
              key={item.id}
              className="group flex flex-col rounded-2xl bg-[var(--surface)] border border-[var(--border)] overflow-hidden shadow-sm hover:shadow-md transition-all hover:border-[var(--primary)]/50"
            >
              {/* Image banner */}
              <div className="relative w-full h-52 bg-slate-900 overflow-hidden">
                <Image
                  src={item.imageUrl}
                  alt={item.studentName}
                  fill
                  className="object-cover group-hover:scale-105 transition-transform duration-300"
                  sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />

                {/* Top Badges */}
                <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
                  {item.jlptLevel && (
                    <span className="px-2.5 py-1 rounded-full text-xs font-black bg-rose-600 text-white shadow-sm">
                      {item.jlptLevel}
                    </span>
                  )}
                  {item.batchName && (
                    <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-white/20 backdrop-blur-md text-white border border-white/20">
                      {item.batchName}
                    </span>
                  )}
                </div>

                {/* Featured toggle badge on top right */}
                <button
                  onClick={() => handleToggleFeatured(item)}
                  title={
                    item.featured
                      ? isBn
                        ? "ফিচার্ড চালু আছে (ক্লিক করে বন্ধ করুন)"
                        : "Featured in Slider (click to toggle)"
                      : isBn
                      ? "ফিচার্ড বন্ধ (ক্লিক করে চালু করুন)"
                      : "Not featured (click to feature)"
                  }
                  className={`absolute top-3 right-3 p-1.5 rounded-full backdrop-blur-md transition-all ${
                    item.featured
                      ? "bg-amber-400 text-black shadow-md ring-2 ring-amber-300"
                      : "bg-black/50 text-white/70 hover:text-white"
                  }`}
                >
                  <Star className={`w-4 h-4 ${item.featured ? "fill-black" : ""}`} />
                </button>

                {/* Student Info on bottom of image */}
                <div className="absolute bottom-3 left-3 right-3 text-white">
                  <p className="font-bold text-base tracking-tight leading-snug drop-shadow-md">
                    {item.studentName}
                  </p>
                  {item.currentStatus && (
                    <p className="text-xs text-amber-200 font-medium truncate drop-shadow">
                      {item.currentStatus}
                    </p>
                  )}
                </div>
              </div>

              {/* Story Content */}
              <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                <div>
                  <h3 className="font-bold text-sm text-[var(--foreground)] line-clamp-2 leading-snug">
                    {item.title}
                  </h3>
                  {item.quote && (
                    <p className="text-xs text-[var(--muted)] italic mt-2 line-clamp-2 border-l-2 border-[var(--primary)] pl-2">
                      &ldquo;{item.quote}&rdquo;
                    </p>
                  )}
                </div>

                {/* Actions Footer */}
                <div className="pt-3 border-t border-[var(--border)] flex items-center justify-between gap-2">
                  <button
                    onClick={() => setPreviewStory(item)}
                    className="flex items-center gap-1.5 text-xs font-semibold text-[var(--muted)] hover:text-[var(--foreground)] py-1 px-2 rounded-md hover:bg-[var(--background)] transition-colors"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    {isBn ? "প্রিভিউ" : "Preview"}
                  </button>

                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => openEditModal(item)}
                      className="p-1.5 rounded-lg text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950/40 transition-colors"
                      title={isBn ? "এডিট করুন" : "Edit"}
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDeleteStory(item.id)}
                      className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
                      title={isBn ? "মুছে ফেলুন" : "Delete"}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* CREATE / EDIT MODAL */}
      {isFormOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm overflow-y-auto animate-in fade-in">
          <div className="relative w-full max-w-2xl bg-[var(--surface)] border border-[var(--border)] rounded-2xl shadow-2xl p-6 max-h-[90vh] overflow-y-auto space-y-5">
            <div className="flex items-center justify-between pb-4 border-b border-[var(--border)]">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-[var(--primary)]/10 text-[var(--primary)]">
                  <Trophy className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-[var(--foreground)]">
                    {editingStory
                      ? isBn
                        ? "সফলতার গল্প সম্পাদনা করুন"
                        : "Edit Success Story"
                      : isBn
                      ? "নতুন সফলতার গল্প যুক্ত করুন"
                      : "Add New Success Story"}
                  </h2>
                  <p className="text-xs text-[var(--muted)]">
                    {isBn
                      ? "শিক্ষার্থীর ছবি, অর্জন ও অভিজ্ঞতা বিস্তারিত পূরণ করুন।"
                      : "Fill in student details, achievement, and story."}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsFormOpen(false)}
                className="p-1.5 rounded-lg text-[var(--muted)] hover:text-[var(--foreground)] hover:bg-[var(--background)]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {errorMsg && (
              <div className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs font-semibold flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                {errorMsg}
              </div>
            )}

            <form onSubmit={handleSubmitForm} className="space-y-4">
              {/* Title */}
              <div>
                <label className="block text-xs font-bold text-[var(--foreground)] mb-1">
                  {isBn ? "শিরোনাম / অর্জন *" : "Title / Achievement Headline *"}
                </label>
                <input
                  type="text"
                  required
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  placeholder={
                    isBn
                      ? "যেমন: JFT-Basic A2 প্রথম চেষ্টায় ২৩০ পেয়ে উত্তীর্ণ ও ভিসা লাভ"
                      : "e.g. Passed JLPT N4 with top score & secured SSW Visa"
                  }
                  className="w-full px-3.5 py-2 rounded-lg bg-[var(--background)] border border-[var(--border)] text-sm focus:outline-none focus:ring-2 focus:ring-[var(--primary)] text-[var(--foreground)]"
                />
              </div>

              {/* Student Selection (optional) + Student Name */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-[var(--foreground)] mb-1">
                    {isBn
                      ? "নিবন্ধিত শিক্ষার্থী নির্বাচন (ঐচ্ছিক)"
                      : "Registered Student (Optional)"}
                  </label>
                  <select
                    value={formData.studentId}
                    onChange={(e) => handleStudentSelectChange(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-lg bg-[var(--background)] border border-[var(--border)] text-sm focus:outline-none focus:ring-2 focus:ring-[var(--primary)] text-[var(--foreground)]"
                  >
                    <option value="">{isBn ? "-- কোনোটি নয় --" : "-- None --"}</option>
                    {students.map((st) => (
                      <option key={st.id} value={st.id}>
                        {st.name} {st.phone ? `(${st.phone})` : ""}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[var(--foreground)] mb-1">
                    {isBn ? "শিক্ষার্থীর নাম *" : "Student Name *"}
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.studentName}
                    onChange={(e) => setFormData({ ...formData, studentName: e.target.value })}
                    placeholder={isBn ? "যেমন: মো: তানভীর আহমেদ" : "e.g. Tanvir Ahmed"}
                    className="w-full px-3.5 py-2 rounded-lg bg-[var(--background)] border border-[var(--border)] text-sm focus:outline-none focus:ring-2 focus:ring-[var(--primary)] text-[var(--foreground)]"
                  />
                </div>
              </div>

              {/* Level + Batch */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-[var(--foreground)] mb-1">
                    {isBn ? "লেভেল / পরীক্ষার ধরণ" : "Exam / Visa Category"}
                  </label>
                  <select
                    value={formData.jlptLevel}
                    onChange={(e) => setFormData({ ...formData, jlptLevel: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-lg bg-[var(--background)] border border-[var(--border)] text-sm focus:outline-none focus:ring-2 focus:ring-[var(--primary)] text-[var(--foreground)]"
                  >
                    {JLPT_LEVELS.map((lvl) => (
                      <option key={lvl} value={lvl}>
                        {lvl}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[var(--foreground)] mb-1">
                    {isBn ? "ব্যাচ এর নাম (ঐচ্ছিক)" : "Batch Name (Optional)"}
                  </label>
                  <input
                    type="text"
                    value={formData.batchName}
                    onChange={(e) => setFormData({ ...formData, batchName: e.target.value })}
                    placeholder={isBn ? "যেমন: JFT Intensive Batch 03" : "e.g. Batch 03"}
                    className="w-full px-3.5 py-2 rounded-lg bg-[var(--background)] border border-[var(--border)] text-sm focus:outline-none focus:ring-2 focus:ring-[var(--primary)] text-[var(--foreground)]"
                  />
                </div>
              </div>

              {/* Current Status + Quote */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-[var(--foreground)] mb-1">
                    {isBn ? "বর্তমান অবস্থা / কর্মস্থল" : "Current Status / City in Japan"}
                  </label>
                  <input
                    type="text"
                    value={formData.currentStatus}
                    onChange={(e) => setFormData({ ...formData, currentStatus: e.target.value })}
                    placeholder={
                      isBn ? "যেমন: ওসাকা, জাপানে ফুড সার্ভিস" : "e.g. Living in Tokyo, Japan"
                    }
                    className="w-full px-3.5 py-2 rounded-lg bg-[var(--background)] border border-[var(--border)] text-sm focus:outline-none focus:ring-2 focus:ring-[var(--primary)] text-[var(--foreground)]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-[var(--foreground)] mb-1">
                    {isBn ? "সংক্ষিপ্ত উক্তি / কোটেশন" : "Short Quote for Slider"}
                  </label>
                  <input
                    type="text"
                    value={formData.quote}
                    onChange={(e) => setFormData({ ...formData, quote: e.target.value })}
                    placeholder={
                      isBn
                        ? "যেমন: একাডেমি আমাকে ১ম সুযোগেই পাস করিয়েছে"
                        : "e.g. Best Japanese academy in Bangladesh"
                    }
                    className="w-full px-3.5 py-2 rounded-lg bg-[var(--background)] border border-[var(--border)] text-sm focus:outline-none focus:ring-2 focus:ring-[var(--primary)] text-[var(--foreground)]"
                  />
                </div>
              </div>

              {/* Image Picker */}
              <div>
                <label className="block text-xs font-bold text-[var(--foreground)] mb-1">
                  {isBn ? "শিক্ষার্থীর ছবি *" : "Student Photo *"}
                </label>
                <div className="flex flex-col sm:flex-row items-center gap-3">
                  {formData.imageUrl ? (
                    <div className="relative w-20 h-20 rounded-xl overflow-hidden border border-[var(--border)] shrink-0 bg-slate-900">
                      <Image
                        src={formData.imageUrl}
                        alt="Preview"
                        fill
                        className="object-cover"
                      />
                    </div>
                  ) : (
                    <div className="w-20 h-20 rounded-xl border border-dashed border-[var(--border)] flex items-center justify-center text-[var(--muted-foreground)] shrink-0 bg-[var(--background)]">
                      <ImageIcon className="w-6 h-6" />
                    </div>
                  )}

                  <div className="flex-1 w-full space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/*"
                        onChange={handleFileUpload}
                        className="hidden"
                      />
                      <button
                        type="button"
                        disabled={uploadingImage}
                        onClick={() => fileInputRef.current?.click()}
                        className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-lg bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 hover:bg-rose-100 font-semibold text-xs border border-rose-200 dark:border-rose-800 transition-colors disabled:opacity-50"
                      >
                        {uploadingImage ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Upload className="w-3.5 h-3.5" />
                        )}
                        {uploadingImage
                          ? isBn
                            ? "আপলোড হচ্ছে..."
                            : "Uploading..."
                          : isBn
                          ? "নতুন ছবি আপলোড করুন"
                          : "Upload New Image"}
                      </button>

                      <button
                        type="button"
                        onClick={() => setIsGalleryOpen(true)}
                        className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-lg bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 font-semibold text-xs border border-indigo-200 dark:border-indigo-800 transition-colors"
                      >
                        <ImageIcon className="w-3.5 h-3.5" />
                        {isBn
                          ? `ক্লাউডিনারি গ্যালারি থেকে ছবি বাছুন (${galleryList.length}টি)`
                          : `Choose from Gallery (${galleryList.length})`}
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Detailed Story */}
              <div>
                <label className="block text-xs font-bold text-[var(--foreground)] mb-1">
                  {isBn ? "বিস্তারিত সফলতার গল্প *" : "Detailed Success Story *"}
                </label>
                <textarea
                  required
                  rows={4}
                  value={formData.story}
                  onChange={(e) => setFormData({ ...formData, story: e.target.value })}
                  placeholder={
                    isBn
                      ? "শিক্ষার্থীর অভিজ্ঞতা, পরীক্ষার ফলাফল, হাসিব স্যারের ক্লাস ও জাপানে যাওয়ার পূর্ণ বিবরণ লিখুন..."
                      : "Describe student's journey, exam preparation, and career in Japan..."
                  }
                  className="w-full px-3.5 py-2 rounded-lg bg-[var(--background)] border border-[var(--border)] text-sm focus:outline-none focus:ring-2 focus:ring-[var(--primary)] text-[var(--foreground)] resize-none"
                />
              </div>

              {/* Featured toggle & Order */}
              <div className="flex items-center justify-between pt-2">
                <label className="flex items-center gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.featured}
                    onChange={(e) => setFormData({ ...formData, featured: e.target.checked })}
                    className="w-4 h-4 rounded text-[var(--primary)] focus:ring-[var(--primary)] border-[var(--border)]"
                  />
                  <span className="text-xs font-bold text-[var(--foreground)]">
                    {isBn ? "ল্যান্ডিং পেজ স্লাইডারে প্রদর্শন করুন" : "Feature in Landing Page Slider"}
                  </span>
                </label>

                <div className="flex items-center gap-2">
                  <span className="text-xs text-[var(--muted)]">{isBn ? "ক্রম / অর্ডার:" : "Order:"}</span>
                  <input
                    type="number"
                    value={formData.order}
                    onChange={(e) => setFormData({ ...formData, order: parseInt(e.target.value) || 0 })}
                    className="w-16 px-2 py-1 rounded bg-[var(--background)] border border-[var(--border)] text-xs text-center font-bold text-[var(--foreground)]"
                  />
                </div>
              </div>

              {/* Form Buttons */}
              <div className="pt-4 border-t border-[var(--border)] flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsFormOpen(false)}
                  className="px-4 py-2 rounded-xl border border-[var(--border)] text-xs font-semibold text-[var(--muted)] hover:text-[var(--foreground)] hover:bg-[var(--background)] transition-colors"
                >
                  {isBn ? "বাতিল" : "Cancel"}
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex items-center gap-2 px-5 py-2 rounded-xl bg-[var(--primary)] hover:bg-[var(--primary-dark)] text-white text-xs font-bold shadow-md transition-all disabled:opacity-50"
                >
                  {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  {isBn ? "সংরক্ষণ করুন" : "Save Story"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CLOUDINARY GALLERY PICKER MODAL */}
      {isGalleryOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md animate-in fade-in">
          <div className="relative w-full max-w-4xl bg-[var(--surface)] border border-[var(--border)] rounded-2xl shadow-2xl p-6 max-h-[85vh] flex flex-col space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[var(--border)] shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600">
                  <ImageIcon className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-base text-[var(--foreground)]">
                    {isBn ? "ক্লাউডিনারি হোস্টেড ছবি নির্বাচন করুন" : "Select from Cloudinary Gallery"}
                  </h3>
                  <p className="text-xs text-[var(--muted)]">
                    {isBn
                      ? `সফল ফোল্ডারের মোট ${galleryList.length}টি ক্লাউডিনারি ছবি থেকে পছন্দ করুন`
                      : `Browse and pick from ${galleryList.length} hosted images in success folder`}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsGalleryOpen(false)}
                className="p-1.5 rounded-lg text-[var(--muted)] hover:text-[var(--foreground)]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Gallery Search & Direct Upload */}
            <div className="shrink-0 flex items-center gap-3">
              <input
                type="text"
                value={gallerySearch}
                onChange={(e) => {
                  setGallerySearch(e.target.value);
                  setGalleryPage(1);
                }}
                placeholder={isBn ? "ফাইলের নাম দিয়ে খুঁজুন..." : "Filter by filename..."}
                className="flex-1 px-3.5 py-2 rounded-lg bg-[var(--background)] border border-[var(--border)] text-xs text-[var(--foreground)]"
              />

              <input
                ref={galleryFileInputRef}
                type="file"
                accept="image/*"
                multiple
                onChange={handleFileUpload}
                className="hidden"
              />
              <button
                type="button"
                disabled={uploadingImage}
                onClick={() => galleryFileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[var(--primary)] text-white text-xs font-bold hover:bg-[var(--primary-dark)] transition-colors shrink-0 disabled:opacity-50"
              >
                {uploadingImage ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Upload className="w-3.5 h-3.5" />
                )}
                {uploadingImage
                  ? isBn
                    ? "আপলোড হচ্ছে..."
                    : "Uploading..."
                  : isBn
                  ? "নতুন আপলোড"
                  : "Upload New"}
              </button>
            </div>

            {/* Images Grid */}
            <div className="flex-1 overflow-y-auto min-h-[300px] pr-1">
              <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-3">
                {currentGalleryImages.map((img, i) => {
                  const isSelected = formData.imageUrl === img.secure_url;
                  return (
                    <button
                      key={img.filename + i}
                      type="button"
                      onClick={() => handleSelectGalleryImage(img)}
                      className={`group relative aspect-[4/3] rounded-xl overflow-hidden border-2 transition-all active:scale-95 ${
                        isSelected
                          ? "border-[var(--primary)] ring-2 ring-[var(--primary)] shadow-md"
                          : "border-transparent hover:border-indigo-400"
                      }`}
                    >
                      <Image
                        src={img.secure_url}
                        alt={img.filename}
                        fill
                        className="object-cover group-hover:scale-110 transition-transform duration-200"
                        sizes="160px"
                      />
                      <div className="absolute inset-0 bg-black/20 group-hover:bg-transparent transition-colors" />
                      {isSelected && (
                        <div className="absolute top-1.5 right-1.5 p-1 rounded-full bg-[var(--primary)] text-white shadow-sm">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                        </div>
                      )}
                      <div className="absolute bottom-0 inset-x-0 bg-black/70 p-1 text-[9px] text-white truncate text-center">
                        {img.filename.slice(0, 15)}...
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Gallery Pagination */}
            {totalGalleryPages > 1 && (
              <div className="flex items-center justify-between pt-3 border-t border-[var(--border)] shrink-0 text-xs text-[var(--muted)]">
                <div>
                  {isBn ? "পৃষ্ঠা:" : "Page"} {galleryPage} / {totalGalleryPages} (মোট{" "}
                  {filteredGalleryImages.length})
                </div>
                <div className="flex items-center gap-2">
                  <button
                    disabled={galleryPage <= 1}
                    onClick={() => setGalleryPage((p) => p - 1)}
                    className="px-3 py-1 rounded bg-[var(--background)] border border-[var(--border)] disabled:opacity-40"
                  >
                    {isBn ? "পূর্ববর্তী" : "Prev"}
                  </button>
                  <button
                    disabled={galleryPage >= totalGalleryPages}
                    onClick={() => setGalleryPage((p) => p + 1)}
                    className="px-3 py-1 rounded bg-[var(--background)] border border-[var(--border)] disabled:opacity-40"
                  >
                    {isBn ? "পরবর্তী" : "Next"}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* STORY DETAIL PREVIEW MODAL */}
      {previewStory && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-in fade-in">
          <div className="relative w-full max-w-xl bg-[var(--surface)] border border-[var(--border)] rounded-2xl shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
            <div className="relative w-full h-64 bg-slate-900 shrink-0">
              <Image
                src={previewStory.imageUrl}
                alt={previewStory.studentName}
                fill
                className="object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/30" />
              <button
                onClick={() => setPreviewStory(null)}
                className="absolute top-3 right-3 p-1.5 rounded-full bg-black/60 text-white hover:bg-black transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
              <div className="absolute bottom-4 left-4 right-4 text-white">
                <div className="flex items-center gap-2 mb-1.5">
                  {previewStory.jlptLevel && (
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-black bg-rose-600">
                      {previewStory.jlptLevel}
                    </span>
                  )}
                  {previewStory.batchName && (
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-white/20">
                      {previewStory.batchName}
                    </span>
                  )}
                </div>
                <h3 className="text-xl font-black">{previewStory.studentName}</h3>
                {previewStory.currentStatus && (
                  <p className="text-xs text-amber-200 mt-0.5">{previewStory.currentStatus}</p>
                )}
              </div>
            </div>

            <div className="p-6 overflow-y-auto space-y-4">
              <h4 className="font-bold text-base text-[var(--foreground)] leading-snug">
                {previewStory.title}
              </h4>
              {previewStory.quote && (
                <blockquote className="p-3 rounded-xl bg-[var(--background)] border-l-4 border-[var(--primary)] text-xs text-[var(--muted)] italic">
                  &ldquo;{previewStory.quote}&rdquo;
                </blockquote>
              )}
              <div className="text-sm text-[var(--foreground)] whitespace-pre-line leading-relaxed">
                {previewStory.story}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
