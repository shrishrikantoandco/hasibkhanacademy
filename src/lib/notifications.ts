"use client";

import {
  collection,
  doc,
  onSnapshot,
  query,
  orderBy,
  limit,
  setDoc,
  updateDoc,
  deleteDoc,
  serverTimestamp,
  writeBatch,
  Timestamp,
} from "firebase/firestore";
import { db } from "./firebase";

export type NotificationType = "info" | "course" | "quiz" | "announcement" | "system";

export interface NotificationItem {
  id: string;
  userId: string;
  title: string;
  message: string;
  type: NotificationType;
  link?: string;
  read: boolean;
  createdAt: any;
}

/**
 * Play a gentle two-tone chime via the Web Audio API without needing external audio files.
 */
export function playNotificationTone(): void {
  if (typeof window === "undefined") return;
  try {
    const AudioContextClass = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioContextClass) return;
    const ctx = new AudioContextClass();

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = "sine";
    // First pleasant tone (E5 ~ 659 Hz) transitioning to (A5 ~ 880 Hz)
    osc.frequency.setValueAtTime(659.25, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.12);

    gain.gain.setValueAtTime(0.12, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start();
    osc.stop(ctx.currentTime + 0.35);
  } catch {
    // Browsers block autoplay audio if not initiated by a user gesture
  }
}

/**
 * Subscribes to real-time notification updates for a specific user from Firestore.
 */
export function subscribeToUserNotifications(
  userId: string,
  callback: (notifications: NotificationItem[]) => void
): () => void {
  if (!userId) return () => {};

  const colRef = collection(db, "users", userId, "notifications");
  const q = query(colRef, orderBy("createdAt", "desc"), limit(40));

  return onSnapshot(
    q,
    (snapshot) => {
      const items: NotificationItem[] = snapshot.docs.map((docSnap) => {
        const data = docSnap.data();
        return {
          id: docSnap.id,
          userId,
          title: data.title || "বিজ্ঞপ্তি",
          message: data.message || "",
          type: (data.type as NotificationType) || "info",
          link: data.link,
          read: Boolean(data.read),
          createdAt: data.createdAt,
        };
      });
      callback(items);
    },
    (err) => {
      console.warn("Could not listen to notifications:", err.message);
    }
  );
}

/**
 * Mark a single notification as read
 */
export async function markNotificationAsRead(
  userId: string,
  notificationId: string
): Promise<void> {
  const notifRef = doc(db, "users", userId, "notifications", notificationId);
  await updateDoc(notifRef, {
    read: true,
  });
}

/**
 * Mark multiple notifications as read in a batch
 */
export async function markAllNotificationsAsRead(
  userId: string,
  notificationIds: string[]
): Promise<void> {
  if (notificationIds.length === 0) return;
  const batch = writeBatch(db);

  notificationIds.forEach((id) => {
    const notifRef = doc(db, "users", userId, "notifications", id);
    batch.update(notifRef, { read: true });
  });

  await batch.commit();
}

/**
 * Delete / dismiss a notification
 */
export async function deleteNotification(
  userId: string,
  notificationId: string
): Promise<void> {
  const notifRef = doc(db, "users", userId, "notifications", notificationId);
  await deleteDoc(notifRef);
}

/**
 * Send / push a real-time notification to a user's Firestore notifications inbox
 */
export async function sendNotificationToUser(
  userId: string,
  notification: {
    title: string;
    message: string;
    type?: NotificationType;
    link?: string;
  }
): Promise<string> {
  const colRef = collection(db, "users", userId, "notifications");
  const newDocRef = doc(colRef);

  await setDoc(newDocRef, {
    title: notification.title,
    message: notification.message,
    type: notification.type || "info",
    link: notification.link || null,
    read: false,
    createdAt: serverTimestamp(),
  });

  return newDocRef.id;
}

/**
 * Helper to trigger a realistic test notification for the user to verify real-time mechanics
 */
export async function sendTestNotification(
  userId: string,
  customTitle?: string,
  customBody?: string
): Promise<void> {
  const sampleNotifications = [
    {
      title: customTitle || "নতুন জাপানি ক্লাস আপডেট! 🇯🇵",
      message: customBody || "হাসিব খান স্যারের JLPT N5 এর নতুন লাইভ ক্লাস লিংক যুক্ত করা হয়েছে।",
      type: "course" as const,
      link: "/portal",
    },
    {
      title: customTitle || "মক টেস্টের ফলাফল প্রকাশিত হয়েছে! 📝",
      message: customBody || "আপনার সাম্প্রতিক Kanji & Vocabulary টেস্টের স্কোর যাচাই করুন।",
      type: "quiz" as const,
      link: "/portal/results",
    },
    {
      title: customTitle || "হাসিব খান একাডেমি নোটিশ 📢",
      message: customBody || "আসন্ন JLPT পরীক্ষার রেজিস্ট্রেশন শুরু হয়েছে। বিস্তারিত নোটিশে দেখুন।",
      type: "announcement" as const,
      link: "/notices",
    },
  ];

  const selected = sampleNotifications[Math.floor(Math.random() * sampleNotifications.length)];
  await sendNotificationToUser(userId, selected);
}
