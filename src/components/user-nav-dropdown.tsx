"use client";

import * as React from "react";
import { UserAvatar } from "./user-avatar";
import { Link, useRouter } from "@/i18n/routing";
import { useTranslations } from "next-intl";
import {
  GraduationCap,
  Bell,
  LogOut,
  ChevronRight,
  CheckCheck,
  Trash2,
  ExternalLink,
  BookOpen,
  Award,
  Megaphone,
  Info,
  BellRing,
} from "lucide-react";
import {
  NotificationItem,
  subscribeToUserNotifications,
  markNotificationAsRead,
  markAllNotificationsAsRead,
  deleteNotification,
  playNotificationTone,
} from "@/lib/notifications";
import { subscribeToForegroundMessages } from "@/lib/firebase-messaging";

interface UserNavDropdownProps {
  displayName: string;
  email?: string | null;
  userPhoto?: string | null;
  userId?: string | null;
  onLogout: () => Promise<void>;
}

export function UserNavDropdown({
  displayName,
  email,
  userPhoto,
  userId,
  onLogout,
}: UserNavDropdownProps) {
  const t = useTranslations("nav");
  const router = useRouter();

  const [isOpen, setIsOpen] = React.useState<boolean>(false);
  const [showNotifications, setShowNotifications] = React.useState<boolean>(false);
  const [notifications, setNotifications] = React.useState<NotificationItem[]>([]);
  const [toastMessage, setToastMessage] = React.useState<{ title: string; body: string } | null>(null);

  const containerRef = React.useRef<HTMLDivElement>(null);
  const closeTimeoutRef = React.useRef<NodeJS.Timeout | null>(null);
  const isFirstLoad = React.useRef<boolean>(true);

  // Subscribe to Firestore notifications for the user
  React.useEffect(() => {
    if (!userId) {
      setNotifications([]);
      return;
    }

    const unsubscribe = subscribeToUserNotifications(userId, (items) => {
      // Check for incoming new unread notifications
      if (!isFirstLoad.current && items.length > notifications.length) {
        const newest = items[0];
        if (newest && !newest.read) {
          playNotificationTone();
          setToastMessage({
            title: newest.title,
            body: newest.message,
          });
          setTimeout(() => setToastMessage(null), 5000);
        }
      }
      isFirstLoad.current = false;
      setNotifications(items);
    });

    return () => unsubscribe();
  }, [userId, notifications.length]);

  // Foreground FCM messages listener
  React.useEffect(() => {
    let unsubscribeFCM: (() => void) | undefined;
    subscribeToForegroundMessages((payload) => {
      playNotificationTone();
      const title = payload.notification?.title || "বিজ্ঞপ্তি";
      const body = payload.notification?.body || "";
      setToastMessage({ title, body });
      setTimeout(() => setToastMessage(null), 5000);
    }).then((unsub) => {
      unsubscribeFCM = unsub;
    });

    return () => {
      if (unsubscribeFCM) unsubscribeFCM();
    };
  }, []);

  // Close dropdown on click outside
  React.useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
        setShowNotifications(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  // Close dropdown on Escape key
  React.useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setIsOpen(false);
        setShowNotifications(false);
      }
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const handleMouseEnter = () => {
    if (closeTimeoutRef.current) {
      clearTimeout(closeTimeoutRef.current);
      closeTimeoutRef.current = null;
    }
    setIsOpen(true);
  };

  const handleMouseLeave = () => {
    closeTimeoutRef.current = setTimeout(() => {
      setIsOpen(false);
      setShowNotifications(false);
    }, 220);
  };

  const handleMarkAllRead = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!userId) return;
    const unreadIds = notifications.filter((n) => !n.read).map((n) => n.id);
    await markAllNotificationsAsRead(userId, unreadIds);
  };

  const handleNotificationClick = async (notif: NotificationItem) => {
    if (!userId) return;
    if (!notif.read) {
      await markNotificationAsRead(userId, notif.id);
    }
    if (notif.link) {
      setIsOpen(false);
      setShowNotifications(false);
      router.push(notif.link);
    }
  };

  const handleDeleteNotification = async (e: React.MouseEvent, notifId: string) => {
    e.stopPropagation();
    if (!userId) return;
    await deleteNotification(userId, notifId);
  };

  const getTypeIcon = (type: NotificationItem["type"]) => {
    switch (type) {
      case "course":
        return <BookOpen className="w-3.5 h-3.5 text-blue-500" />;
      case "quiz":
        return <Award className="w-3.5 h-3.5 text-emerald-500" />;
      case "announcement":
        return <Megaphone className="w-3.5 h-3.5 text-amber-500" />;
      default:
        return <Info className="w-3.5 h-3.5 text-[var(--primary)]" />;
    }
  };

  const initialLetter = (displayName || "U").charAt(0).toUpperCase();

  return (
    <div
      ref={containerRef}
      className="relative"
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      {/* Floating Foreground Realtime Alert Toast */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 max-w-sm w-full bg-[var(--surface)] text-[var(--foreground)] border border-[var(--primary)] shadow-2xl rounded-2xl p-4 animate-in slide-in-from-bottom-5 duration-300 flex items-start gap-3">
          <div className="p-2 rounded-xl bg-[var(--primary-tint)] text-[var(--primary)] shrink-0">
            <BellRing className="w-5 h-5 animate-bounce" />
          </div>
          <div className="flex-1 space-y-0.5">
            <h4 className="font-bold text-xs text-[var(--foreground)]">{toastMessage.title}</h4>
            <p className="text-[11px] text-[var(--muted-foreground)] leading-snug">{toastMessage.body}</p>
          </div>
          <button
            onClick={() => setToastMessage(null)}
            className="text-[var(--muted-foreground)] hover:text-[var(--foreground)] text-xs p-1"
          >
            ✕
          </button>
        </div>
      )}

      {/* Avatar Trigger Button */}
      <button
        onClick={() => setIsOpen((prev) => !prev)}
        className="relative flex items-center justify-center p-0.5 rounded-full ring-2 ring-[var(--primary)]/30 hover:ring-[var(--primary)] focus:outline-none transition-all group"
        aria-label="User profile menu"
        aria-expanded={isOpen}
      >
        <UserAvatar
          src={userPhoto}
          name={displayName}
          size={36}
          className="transition-transform group-hover:scale-105"
        />

        {/* Real-time Unread Badge Dot on Avatar */}
        {unreadCount > 0 && (
          <span className="absolute -top-0.5 -right-0.5 flex h-3.5 w-3.5" title={`${unreadCount} নতুন নোটিফিকেশন`}>
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75" />
            <span className="relative inline-flex items-center justify-center rounded-full h-3.5 w-3.5 bg-red-600 text-white text-[9px] font-black border-2 border-[var(--background)]">
              {unreadCount > 9 ? "!" : unreadCount}
            </span>
          </span>
        )}
      </button>

      {/* Dropdown Menu Container (positioned with top padding bridge to prevent hover loss) */}
      {isOpen && (
        <div className="absolute right-0 top-full pt-2 z-50 w-80 sm:w-84">
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-2xl overflow-hidden backdrop-blur-md animate-in fade-in zoom-in-95 duration-150">
            {/* Header: User Profile Details */}
            <div className="p-4 bg-[var(--surface-muted)]/50 border-b border-[var(--border)] flex items-center gap-3">
              <UserAvatar
                src={userPhoto}
                name={displayName}
                size={44}
                className="ring-2 ring-[var(--primary)]/40"
              />

              <div className="flex-1 min-w-0">
                <p className="text-sm font-bold text-[var(--foreground)] truncate leading-tight">
                  {displayName}
                </p>
                {email && (
                  <p className="text-xs text-[var(--muted-foreground)] truncate mt-0.5">
                    {email}
                  </p>
                )}
                <span className="inline-block mt-1 px-2 py-0.5 text-[10px] font-semibold rounded-full bg-[var(--primary-tint)] text-[var(--primary)]">
                  স্টুডেন্ট একাউন্ট
                </span>
              </div>
            </div>

            {/* Menu Links */}
            <div className="p-2 space-y-1">
              {/* 1. Portal URL */}
              <Link
                href="/portal"
                onClick={() => {
                  setIsOpen(false);
                  setShowNotifications(false);
                }}
                className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold text-[var(--foreground)] hover:bg-[var(--surface-muted)] hover:text-[var(--primary)] transition-colors group"
              >
                <div className="w-8 h-8 rounded-lg bg-[var(--primary-tint)] text-[var(--primary)] flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                  <GraduationCap className="w-4 h-4" />
                </div>
                <div className="flex-1 min-w-0 text-left">
                  <span className="block font-bold text-xs text-[var(--foreground)] group-hover:text-[var(--primary)]">
                    {t("portal")}
                  </span>
                  <span className="block text-[10px] text-[var(--muted-foreground)] font-normal">
                    কোর্স, ক্লাস ও ফলাফল ড্যাশবোর্ড
                  </span>
                </div>
                <ChevronRight className="w-4 h-4 text-[var(--muted-foreground)] group-hover:translate-x-0.5 transition-transform" />
              </Link>

              {/* 2. Notification Toggle / View */}
              <button
                type="button"
                onClick={() => setShowNotifications((prev) => !prev)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold transition-colors group ${
                  showNotifications
                    ? "bg-[var(--surface-muted)] text-[var(--primary)]"
                    : "text-[var(--foreground)] hover:bg-[var(--surface-muted)]"
                }`}
              >
                <div className="relative w-8 h-8 rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                  <Bell className="w-4 h-4" />
                  {unreadCount > 0 && (
                    <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-red-500 rounded-full ring-2 ring-[var(--surface)]" />
                  )}
                </div>
                <div className="flex-1 min-w-0 text-left">
                  <span className="block font-bold text-xs text-[var(--foreground)] group-hover:text-[var(--primary)]">
                    বিজ্ঞপ্তি (Notifications)
                  </span>
                  <span className="block text-[10px] text-[var(--muted-foreground)] font-normal">
                    {unreadCount > 0 ? `${unreadCount} টি নতুন বার্তা` : "নোটিফিকেশন সেন্টার"}
                  </span>
                </div>
                {unreadCount > 0 ? (
                  <span className="px-2 py-0.5 text-[10px] font-bold rounded-full bg-[var(--primary)] text-white">
                    {unreadCount}
                  </span>
                ) : (
                  <ChevronRight
                    className={`w-4 h-4 text-[var(--muted-foreground)] transition-transform duration-200 ${
                      showNotifications ? "rotate-90 text-[var(--primary)]" : ""
                    }`}
                  />
                )}
              </button>

              {/* Sub-panel: Inline Notifications List */}
              {showNotifications && (
                <div className="mt-1 rounded-xl border border-[var(--border)] bg-[var(--background)] overflow-hidden animate-in fade-in duration-150">
                  {/* Notifications Header */}
                  <div className="px-3 py-2 bg-[var(--surface-muted)]/70 border-b border-[var(--border)] flex items-center justify-between">
                    <span className="text-[11px] font-bold text-[var(--foreground)]">
                      সাম্প্রতিক আপডেট ({notifications.length})
                    </span>
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={handleMarkAllRead}
                        className="text-[10px] text-[var(--muted-foreground)] hover:text-[var(--primary)] flex items-center gap-0.5 font-semibold transition-colors"
                      >
                        <CheckCheck className="w-3 h-3" />
                        <span>সব পড়া</span>
                      </button>
                    )}
                  </div>

                  {/* Notifications Scroll List */}
                  <div className="max-h-60 overflow-y-auto divide-y divide-[var(--border)]">
                    {notifications.length === 0 ? (
                      <div className="py-6 px-3 text-center space-y-1">
                        <Bell className="w-5 h-5 mx-auto text-[var(--muted-foreground)] opacity-40" />
                        <p className="text-xs font-medium text-[var(--muted-foreground)]">
                          কোনো নতুন বিজ্ঞপ্তি নেই
                        </p>
                      </div>
                    ) : (
                      notifications.slice(0, 6).map((item) => (
                        <div
                          key={item.id}
                          onClick={() => handleNotificationClick(item)}
                          className={`p-2.5 flex items-start gap-2.5 transition-colors cursor-pointer group ${
                            item.read
                              ? "bg-transparent hover:bg-[var(--surface-muted)]/60 opacity-80"
                              : "bg-[var(--primary-tint)]/15 hover:bg-[var(--primary-tint)]/25"
                          }`}
                        >
                          <div className="p-1.5 rounded-lg bg-[var(--surface)] border border-[var(--border)] shrink-0 mt-0.5">
                            {getTypeIcon(item.type)}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between gap-1">
                              <h5
                                className={`text-[11px] truncate ${
                                  item.read ? "font-medium text-[var(--foreground)]" : "font-bold text-[var(--foreground)]"
                                }`}
                              >
                                {item.title}
                              </h5>
                              {!item.read && (
                                <span className="w-1.5 h-1.5 rounded-full bg-[var(--primary)] shrink-0" />
                              )}
                            </div>
                            <p className="text-[10px] text-[var(--muted-foreground)] line-clamp-2 leading-snug mt-0.5">
                              {item.message}
                            </p>
                            <div className="flex items-center justify-between pt-1">
                              <span className="text-[9px] text-[var(--muted-foreground)]/70">
                                {item.createdAt?.toDate ? (
                                  new Date(item.createdAt.toDate()).toLocaleTimeString([], {
                                    hour: "2-digit",
                                    minute: "2-digit",
                                  })
                                ) : (
                                  "এইমাত্র"
                                )}
                              </span>
                              <div className="flex items-center gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
                                {item.link && (
                                  <span className="text-[9px] text-[var(--primary)] flex items-center gap-0.5 font-semibold">
                                    দেখা <ExternalLink className="w-2 h-2" />
                                  </span>
                                )}
                                <button
                                  type="button"
                                  onClick={(e) => handleDeleteNotification(e, item.id)}
                                  className="p-0.5 rounded text-[var(--muted-foreground)] hover:text-[var(--destructive)]"
                                  title="মুছুন"
                                >
                                  <Trash2 className="w-2.5 h-2.5" />
                                </button>
                              </div>
                            </div>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Divider */}
            <div className="border-t border-[var(--border)] my-1" />

            {/* 3. Logout Button */}
            <div className="p-2">
              <button
                type="button"
                onClick={() => {
                  setIsOpen(false);
                  setShowNotifications(false);
                  onLogout();
                }}
                className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold text-[var(--destructive)] hover:bg-[var(--destructive)]/10 transition-colors group"
              >
                <div className="w-8 h-8 rounded-lg bg-[var(--destructive)]/10 text-[var(--destructive)] flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                  <LogOut className="w-4 h-4" />
                </div>
                <div className="flex-1 min-w-0 text-left">
                  <span className="block font-bold text-xs text-[var(--destructive)]">
                    {t("logout")}
                  </span>
                  <span className="block text-[10px] text-[var(--muted-foreground)] font-normal">
                    একাউন্ট থেকে নিরাপদ প্রস্থান
                  </span>
                </div>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
