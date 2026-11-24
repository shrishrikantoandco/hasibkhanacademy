"use client";

import * as React from "react";
import { useRouter } from "@/i18n/routing";
import {
  Bell,
  Check,
  CheckCheck,
  Trash2,
  Sparkles,
  BookOpen,
  Award,
  Megaphone,
  Info,
  ExternalLink,
  Volume2,
  BellRing,
  ShieldCheck,
} from "lucide-react";
import { useFirebaseAuth } from "@/context/firebase-auth-context";
import {
  NotificationItem,
  subscribeToUserNotifications,
  markNotificationAsRead,
  markAllNotificationsAsRead,
  deleteNotification,
  sendTestNotification,
  playNotificationTone,
} from "@/lib/notifications";
import {
  requestNotificationPermission,
  subscribeToForegroundMessages,
} from "@/lib/firebase-messaging";

export function NotificationBell() {
  const { user } = useFirebaseAuth();
  const router = useRouter();

  const [notifications, setNotifications] = React.useState<NotificationItem[]>([]);
  const [isOpen, setIsOpen] = React.useState<boolean>(false);
  const [pushStatus, setPushStatus] = React.useState<"default" | "granted" | "denied">("default");
  const [isPushLoading, setIsPushLoading] = React.useState<boolean>(false);
  const [isTesting, setIsTesting] = React.useState<boolean>(false);
  const [toastMessage, setToastMessage] = React.useState<{ title: string; body: string } | null>(null);

  const popoverRef = React.useRef<HTMLDivElement>(null);
  const isFirstLoad = React.useRef<boolean>(true);

  // Check notification permission state
  React.useEffect(() => {
    if (typeof window !== "undefined" && "Notification" in window) {
      setPushStatus(Notification.permission as "default" | "granted" | "denied");
    }
  }, []);

  // Listen to Firestore real-time notifications
  React.useEffect(() => {
    if (!user?.uid) {
      setNotifications([]);
      return;
    }

    const unsubscribe = subscribeToUserNotifications(user.uid, (items) => {
      // Check for incoming new unread notifications (ignoring the very first snapshot load)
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
  }, [user?.uid, notifications.length]);

  // Listen to foreground FCM Web Push messages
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

  // Close popover on outside click
  React.useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (popoverRef.current && !popoverRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isOpen]);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const handleEnablePush = async () => {
    if (!user?.uid) return;
    setIsPushLoading(true);
    try {
      const token = await requestNotificationPermission(user.uid);
      if (token) {
        setPushStatus("granted");
      } else {
        if (typeof window !== "undefined" && "Notification" in window) {
          setPushStatus(Notification.permission as "default" | "granted" | "denied");
        }
      }
    } finally {
      setIsPushLoading(false);
    }
  };

  const handleSendTest = async () => {
    if (!user?.uid) return;
    setIsTesting(true);
    try {
      await sendTestNotification(user.uid);
    } catch (err) {
      console.error("Test notification error:", err);
    } finally {
      setIsTesting(false);
    }
  };

  const handleMarkAllRead = async () => {
    if (!user?.uid) return;
    const unreadIds = notifications.filter((n) => !n.read).map((n) => n.id);
    await markAllNotificationsAsRead(user.uid, unreadIds);
  };

  const handleNotificationClick = async (notif: NotificationItem) => {
    if (!user?.uid) return;
    if (!notif.read) {
      await markNotificationAsRead(user.uid, notif.id);
    }
    if (notif.link) {
      setIsOpen(false);
      router.push(notif.link);
    }
  };

  const handleDelete = async (e: React.MouseEvent, notifId: string) => {
    e.stopPropagation();
    if (!user?.uid) return;
    await deleteNotification(user.uid, notifId);
  };

  const getTypeIcon = (type: NotificationItem["type"]) => {
    switch (type) {
      case "course":
        return <BookOpen className="w-4 h-4 text-blue-500" />;
      case "quiz":
        return <Award className="w-4 h-4 text-emerald-500" />;
      case "announcement":
        return <Megaphone className="w-4 h-4 text-amber-500" />;
      default:
        return <Info className="w-4 h-4 text-[var(--primary)]" />;
    }
  };

  // If user is not logged in, don't show the notification center
  if (!user) return null;

  return (
    <div className="relative" ref={popoverRef}>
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

      {/* Bell Trigger Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="relative p-2 rounded-lg text-[var(--foreground)]/80 hover:text-[var(--foreground)] hover:bg-[var(--surface-muted)] transition-colors"
        title="নোটিফিকেশন সেন্টার"
        aria-label="Notifications"
      >
        <Bell className="w-5 h-5" />
        {unreadCount > 0 && (
          <span className="absolute top-1 right-1 flex items-center justify-center min-w-4 h-4 px-1 text-[10px] font-black text-white bg-[var(--primary)] rounded-full ring-2 ring-[var(--background)] animate-pulse">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {/* Dropdown Popover */}
      {isOpen && (
        <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-2xl z-50 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
          {/* Header */}
          <div className="p-4 border-b border-[var(--border)] flex items-center justify-between bg-[var(--surface-muted)]/50">
            <div className="flex items-center gap-2">
              <h3 className="font-black text-sm text-[var(--foreground)]">বিজ্ঞপ্তি</h3>
              {unreadCount > 0 && (
                <span className="px-2 py-0.5 text-[10px] font-bold rounded-full bg-[var(--primary-tint)] text-[var(--primary)]">
                  {unreadCount} নতুন
                </span>
              )}
            </div>

            <div className="flex items-center gap-1">
              {unreadCount > 0 && (
                <button
                  onClick={handleMarkAllRead}
                  className="text-[11px] text-[var(--muted-foreground)] hover:text-[var(--primary)] flex items-center gap-1 font-semibold px-2 py-1 rounded transition-colors"
                  title="সবগুলো পড়া হয়েছে হিসেবে চিহ্নিত করুন"
                >
                  <CheckCheck className="w-3.5 h-3.5" />
                  <span>সব পড়া</span>
                </button>
              )}
            </div>
          </div>

          {/* FCM Push Notification Opt-in / Status Banner */}
          <div className="px-4 py-2.5 bg-[var(--surface-muted)]/30 border-b border-[var(--border)] flex items-center justify-between text-xs">
            <div className="flex items-center gap-2 text-[var(--muted-foreground)]">
              <Volume2 className="w-3.5 h-3.5 text-[var(--primary)]" />
              <span className="text-[11px]">
                {pushStatus === "granted" ? "রিয়েলটাইম পুশ সক্রিয়" : "ব্রাউজার পুশ নোটিফিকেশন"}
              </span>
            </div>

            {pushStatus !== "granted" ? (
              <button
                onClick={handleEnablePush}
                disabled={isPushLoading || pushStatus === "denied"}
                className="text-[10px] font-bold px-2 py-0.5 rounded bg-[var(--primary)] text-white hover:opacity-90 disabled:opacity-40 transition-opacity"
              >
                {isPushLoading ? "সক্রিয় হচ্ছে..." : pushStatus === "denied" ? "ব্লক করা" : "চালু করুন"}
              </button>
            ) : (
              <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
                <Check className="w-3 h-3" /> সক্রিয়
              </span>
            )}
          </div>

          {/* Quick Action: Send Test Notification Button */}
          <div className="px-4 py-2 border-b border-[var(--border)] flex items-center justify-between text-xs bg-[var(--surface)]">
            <span className="text-[11px] text-[var(--muted-foreground)] font-medium">রিয়েলটাইম টেস্ট:</span>
            <button
              onClick={handleSendTest}
              disabled={isTesting}
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--primary)] hover:underline disabled:opacity-50"
            >
              <Sparkles className="w-3 h-3" />
              <span>{isTesting ? "পাঠানো হচ্ছে..." : "টেস্ট নোটিফিকেশন পাঠান"}</span>
            </button>
          </div>

          {/* Notifications Scroll List */}
          <div className="max-h-80 overflow-y-auto divide-y divide-[var(--border)]">
            {notifications.length === 0 ? (
              <div className="py-12 px-4 text-center space-y-2">
                <div className="w-12 h-12 mx-auto rounded-full bg-[var(--surface-muted)] flex items-center justify-center text-[var(--muted-foreground)]">
                  <Bell className="w-6 h-6 opacity-40" />
                </div>
                <p className="text-xs font-semibold text-[var(--foreground)]">আপনার কোনো নতুন বিজ্ঞপ্তি নেই</p>
                <p className="text-[11px] text-[var(--muted-foreground)]">
                  নতুন ক্লাস বা পরীক্ষার আপডেট এলে আপনি এখানে রিয়েলটাইমে দেখতে পাবেন।
                </p>
              </div>
            ) : (
              notifications.map((item) => (
                <div
                  key={item.id}
                  onClick={() => handleNotificationClick(item)}
                  className={`p-3.5 flex items-start gap-3 transition-colors cursor-pointer group ${
                    item.read
                      ? "bg-[var(--surface)] hover:bg-[var(--surface-muted)]/50 opacity-80"
                      : "bg-[var(--primary-tint)]/15 hover:bg-[var(--primary-tint)]/25"
                  }`}
                >
                  <div className="p-2 rounded-xl bg-[var(--surface)] border border-[var(--border)] shadow-xs shrink-0 mt-0.5">
                    {getTypeIcon(item.type)}
                  </div>

                  <div className="flex-1 min-w-0 space-y-1">
                    <div className="flex items-center justify-between gap-1">
                      <h4
                        className={`text-xs truncate ${
                          item.read ? "font-semibold text-[var(--foreground)]" : "font-black text-[var(--foreground)]"
                        }`}
                      >
                        {item.title}
                      </h4>
                      {!item.read && (
                        <span className="w-2 h-2 rounded-full bg-[var(--primary)] shrink-0" />
                      )}
                    </div>

                    <p className="text-[11px] text-[var(--muted-foreground)] line-clamp-2 leading-relaxed">
                      {item.message}
                    </p>

                    <div className="flex items-center justify-between pt-1">
                      <span className="text-[10px] text-[var(--muted-foreground)]/70">
                        {item.createdAt?.toDate ? (
                          new Date(item.createdAt.toDate()).toLocaleTimeString([], {
                            hour: "2-digit",
                            minute: "2-digit",
                          })
                        ) : (
                          "এইমাত্র"
                        )}
                      </span>

                      <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                        {item.link && (
                          <span className="text-[10px] text-[var(--primary)] flex items-center gap-0.5 font-semibold">
                            দেখা <ExternalLink className="w-2.5 h-2.5" />
                          </span>
                        )}
                        <button
                          onClick={(e) => handleDelete(e, item.id)}
                          className="p-1 rounded text-[var(--muted-foreground)] hover:text-[var(--destructive)] hover:bg-[var(--surface-muted)]"
                          title="মুছে ফেলুন"
                        >
                          <Trash2 className="w-3 h-3" />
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
  );
}
