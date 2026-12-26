importScripts("https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js");
importScripts("https://www.gstatic.com/firebasejs/10.12.2/firebase-messaging-compat.js");

firebase.initializeApp({
apiKey: "AIzaSyAS-llSFi3FMzJdYntT94MjO6-F_NJZySE",
authDomain: "my-first-app-8a953.firebaseapp.com",
projectId: "my-first-app-8a953",
storageBucket: "my-first-app-8a953.firebasestorage.app",
messagingSenderId: "830893723659",
appId: "1:830893723659:web:9c0676e17980d9c470370e",
measurementId: "G-3MEHGHMW6Y"
});

const messaging = firebase.messaging();

messaging.onBackgroundMessage((payload) => {
const title = payload.data?.title || "Class of 2027";
const body = payload.data?.body || "You have a new message!";

self.registration.showNotification(title, {
    body: body,
    icon: "/favicon.ico",
    data: {
        url: "/chat.html"
    },
    tag: payload.data?.messageId || "class-chat",
    renotify: false
});

});

self.addEventListener("notificationclick", (event) => {
event.notification.close();

event.waitUntil(
    clients.openWindow(
        new URL("/chat.html", self.location.origin).href
    )
);

});