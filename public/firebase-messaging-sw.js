importScripts("https://www.gstatic.com/firebasejs/10.12.0/firebase-app-compat.js");
importScripts("https://www.gstatic.com/firebasejs/10.12.0/firebase-messaging-compat.js");

firebase.initializeApp({
  apiKey: "AIzaSyBxDCqtUhAq9gx1IkFnmb7Xy0VDu2wl84E",
  authDomain: "hasib-khan-academy.firebaseapp.com",
  projectId: "hasib-khan-academy",
  storageBucket: "hasib-khan-academy.firebasestorage.app",
  messagingSenderId: "683007120346",
  appId: "1:683007120346:web:3e35cf992603f2ba2526e3",
});

const messaging = firebase.messaging();

messaging.onBackgroundMessage((payload) => {
  console.log("[firebase-messaging-sw.js] Received background message: ", payload);
  const notificationTitle = payload.notification?.title || "Hasib Khan Academy | হাসিব খান একাডেমি";
  const notificationOptions = {
    body: payload.notification?.body || "New update available in your course portal.",
    icon: "/favicon.ico",
    data: payload.data,
  };

  self.registration.showNotification(notificationTitle, notificationOptions);
});
