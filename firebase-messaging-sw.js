/* ONE LAST CHAPTER - BACKGROUND PUSH NOTIFICATIONS */

importScripts(
  "https://www.gstatic.com/firebasejs/10.13.2/firebase-app-compat.js"
);

importScripts(
  "https://www.gstatic.com/firebasejs/10.13.2/firebase-messaging-compat.js"
);

firebase.initializeApp({
  apiKey: "AIzaSyB1WQAdg-GUgqQqr9tlYb-SNtmh7TNFaTE",
  authDomain: "my-first-app-8a953.firebaseapp.com",
  projectId: "my-first-app-8a953",
  storageBucket: "my-first-app-8a953.firebasestorage.app",
  messagingSenderId: "830893723659",
  appId: "1:830893723659:web:b323db1ccbd1220a70370e",
  measurementId: "G-FEGRTEBN9M"
});

const messaging = firebase.messaging();

messaging.onBackgroundMessage((payload) => {
  const title =
    payload.data?.title || "BE IN TOUCH • CLASS OF 2027";

  const options = {
    body: payload.data?.body || "You received a new message!",
    icon: "/favicon.ico",
    tag: payload.data?.messageId || "class-chat",
    data: {
      url: "/"
    }
  };

  self.registration.showNotification(title, options);
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();

  event.waitUntil(
    clients.openWindow("/")
  );
});