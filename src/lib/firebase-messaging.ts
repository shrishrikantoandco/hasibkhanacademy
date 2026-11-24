import { getMessaging, getToken, onMessage, isSupported, Messaging, MessagePayload } from "firebase/messaging";
import { doc, updateDoc, arrayUnion } from "firebase/firestore";
import { app, db } from "./firebase";

export const VAPID_KEY =
  process.env.NEXT_PUBLIC_FIREBASE_VAPID_KEY ||
  "BMN0-fx9Ab4UxiMWT9XpJrZpRbw7C-p6U0E2WRFqaC5DvB50QPR8wfi47WBP8vwFgZW-ve4hz_Ilm88rH7Jfrbc";

let messagingInstance: Messaging | null = null;

export async function getFirebaseMessaging(): Promise<Messaging | null> {
  if (typeof window === "undefined") return null;
  const supported = await isSupported();
  if (!supported) return null;
  if (!messagingInstance) {
    messagingInstance = getMessaging(app);
  }
  return messagingInstance;
}

/**
 * Request browser push notification permission and get FCM Device Token
 */
export async function requestNotificationPermission(userId?: string): Promise<string | null> {
  if (typeof window === "undefined" || !("Notification" in window)) {
    return null;
  }

  try {
    const permission = await Notification.requestPermission();
    if (permission !== "granted") {
      console.log("Notification permission was not granted:", permission);
      return null;
    }

    const msg = await getFirebaseMessaging();
    if (!msg) return null;

    let registration: ServiceWorkerRegistration | undefined;
    if ("serviceWorker" in navigator) {
      registration = await navigator.serviceWorker.register("/firebase-messaging-sw.js");
    }

    const token = await getToken(msg, {
      vapidKey: VAPID_KEY,
      serviceWorkerRegistration: registration,
    });

    if (token && userId) {
      // Store FCM push token on user document for targeted course / live notice pushes
      const userRef = doc(db, "users", userId);
      await updateDoc(userRef, {
        fcmTokens: arrayUnion(token),
      }).catch((err) => {
        console.warn("Could not append FCM token to user profile:", err.message);
      });
    }

    return token;
  } catch (error) {
    console.error("Error setting up Firebase Cloud Messaging:", error);
    return null;
  }
}

/**
 * Subscribe to realtime foreground push notifications
 */
export async function subscribeToForegroundMessages(
  callback: (payload: MessagePayload) => void
): Promise<() => void> {
  const msg = await getFirebaseMessaging();
  if (!msg) return () => {};
  return onMessage(msg, callback);
}
