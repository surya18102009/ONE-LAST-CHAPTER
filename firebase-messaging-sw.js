/* =========================================
   ONE LAST CHAPTER
   CLASS OF 2027
   FIREBASE PUSH NOTIFICATIONS
========================================= */

importScripts(
    "https://www.gstatic.com/firebasejs/13.5.0/firebase-app-compat.js"
);

importScripts(
    "https://www.gstatic.com/firebasejs/13.5.0/firebase-messaging-compat.js"
);


/* =========================================
   FIREBASE CONFIGURATION
========================================= */

firebase.initializeApp({

    apiKey: "AIzaSyB1WQAdg-GUgqQqr9tlYb-SNtmh7TNFaTE",

    authDomain: "my-first-app-8a953.firebaseapp.com",

    projectId: "my-first-app-8a953",

    storageBucket: "my-first-app-8a953.firebasestorage.app",

    messagingSenderId: "830893723659",

    appId: "1:830893723659:web:b323db1ccbd1220a70370e",

    measurementId: "G-FEGRTEBN9M"

});


/* =========================================
   FIREBASE MESSAGING
========================================= */

const messaging = firebase.messaging();


/* =========================================
   BACKGROUND NOTIFICATIONS
========================================= */

messaging.onBackgroundMessage((payload) => {

    console.log(
        "[FCM] Background message received:",
        payload
    );

    const title =
        payload.data?.title ||
        "BE IN TOUCH • CLASS OF 2027";

    const body =
        payload.data?.body ||
        "You have received a new message!";

    const messageId =
        payload.data?.messageId ||
        "class-chat";

    const options = {

        body: body,

        icon: "/favicon.ico",

        badge: "/favicon.ico",

        tag: messageId,

        renotify: false,

        data: {
            url: "/chat.html"
        }

    };

    return self.registration.showNotification(
        title,
        options
    );

});


/* =========================================
   NOTIFICATION CLICK
========================================= */

self.addEventListener(
    "notificationclick",
    (event) => {

        event.notification.close();

        const chatURL = new URL(
            "/chat.html",
            self.location.origin
        ).href;

        event.waitUntil(

            clients.matchAll({

                type: "window",

                includeUncontrolled: true

            }).then((windowClients) => {

                for (const client of windowClients) {

                    if (
                        client.url.startsWith(
                            self.location.origin
                        )
                    ) {

                        return client.navigate(chatURL)
                            .then((windowClient) =>
                                windowClient.focus()
                            );

                    }

                }

                return clients.openWindow(chatURL);

            })

        );

    }
);


/* =========================================
   SERVICE WORKER ACTIVATION
========================================= */

self.addEventListener("install", (event) => {

    self.skipWaiting();

});


self.addEventListener("activate", (event) => {

    event.waitUntil(
        self.clients.claim()
    );

});