/* ============================================================
   ONE LAST CHAPTER | CLASS OF 2027
   FIREBASE FIRESTORE LAYER
   PERMANENT CHAT HISTORY + PUSH NOTIFICATIONS
   ============================================================ */

import { initializeApp } from "https://www.gstatic.com/firebasejs/13.5.0/firebase-app.js";

import {
    getAnalytics,
    isSupported as isAnalyticsSupported
} from "https://www.gstatic.com/firebasejs/13.5.0/firebase-analytics.js";

import {
    getAuth,
    onAuthStateChanged,
    signInAnonymously
} from "https://www.gstatic.com/firebasejs/13.5.0/firebase-auth.js";

import {
    getFirestore,
    collection,
    doc,
    addDoc,
    setDoc,
    getDoc,
    onSnapshot,
    query,
    orderBy,
    limit,
    where,
    deleteDoc,
    updateDoc,
    Timestamp,
    serverTimestamp,
    increment
} from "https://www.gstatic.com/firebasejs/13.5.0/firebase-firestore.js";

/* FIREBASE MESSAGING IMPORTS */

import {
    getMessaging,
    getToken,
    isSupported as isMessagingSupported,
    onMessage
} from "https://www.gstatic.com/firebasejs/13.5.0/firebase-messaging.js";


/* ---------------- FIREBASE CONFIG ---------------- */

const firebaseConfig = {
    apiKey: "AIzaSyB1WQAdg-GUgqQqr9tlYb-SNtmh7TNFaTE",
    authDomain: "my-first-app-8a953.firebaseapp.com",
    projectId: "my-first-app-8a953",
    storageBucket: "my-first-app-8a953.firebasestorage.app",
    messagingSenderId: "830893723659",
    appId: "1:830893723659:web:b323db1ccbd1220a70370e",
    measurementId: "G-FEGRTEBN9M"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const auth = getAuth(app);


/* ---------------- ANALYTICS ---------------- */

isAnalyticsSupported()
    .then((yes) => {
        if (yes) getAnalytics(app);
    })
    .catch(() => {});


/* ---------------- ANONYMOUS AUTHENTICATION ---------------- */

const authReady = new Promise((resolve, reject) => {

    const unsubscribe = onAuthStateChanged(
        auth,

        async (user) => {
            unsubscribe();

            if (user) {
                resolve(user);
                return;
            }

            try {
                const credential = await signInAnonymously(auth);
                resolve(credential.user);

            } catch (error) {

                console.error(
                    "[Firebase] Anonymous authentication failed:",
                    error
                );

                reject(error);
            }
        },

        (error) => {
            unsubscribe();
            reject(error);
        }
    );

});


export async function getChatOwnerId() {
    const user = await authReady;
    return user.uid;
}


/* ---------------- COLLECTIONS ---------------- */

const STATS_DOC_REF = doc(db, "stats", "class2027");

const LANTERNS_COL = collection(db, "lanterns");
const NOTES_COL = collection(db, "polaroidNotes");
const CHAT_COL = collection(db, "chatMessages");
const CONTACTS_COL = collection(db, "contacts");
const PRESENCE_COL = collection(db, "roomPresence");
const FCM_TOKENS_COL = collection(db, "fcmTokens");


/* ============================================================
   PUSH NOTIFICATIONS
   ============================================================ */

const VAPID_KEY =
    "BGW6TMrIUoNWfXqjwvUqTqmfwHf-co2rLk1w3I6tHmAPFcimB-XbKykB2GR-ncsw2Ivw4pF-Kd1ydd3zay7hYjg";

let messagingInstance = null;
let foregroundListenerStarted = false;


/* ENABLE CHAT NOTIFICATIONS */

export async function enableChatNotifications(
    displayName = "Class Member"
) {

    try {

        if (!("serviceWorker" in navigator)) {
            throw new Error(
                "Service workers are not supported by this browser."
            );
        }

        if (!("Notification" in window)) {
            throw new Error(
                "Notifications are not supported by this browser."
            );
        }

        const supported = await isMessagingSupported();

        if (!supported) {
            throw new Error(
                "Firebase Messaging is not supported."
            );
        }

        /* REQUEST PERMISSION */

        let permission = Notification.permission;

        if (permission !== "granted") {

            permission =
                await Notification.requestPermission();

        }

        if (permission !== "granted") {
            throw new Error(
                "Please allow notifications in your browser settings."
            );
        }


        /* REGISTER SERVICE WORKER */

        const registration =
            await navigator.serviceWorker.register(
                "/firebase-messaging-sw.js",
                { scope: "/" }
            );


        /* WAIT FOR AUTHENTICATION */

        const user = await authReady;


        /* INITIALIZE MESSAGING */

        if (!messagingInstance) {
            messagingInstance = getMessaging(app);
        }


        /* GENERATE FCM TOKEN */

        const token = await getToken(
            messagingInstance,
            {
                vapidKey: VAPID_KEY,
                serviceWorkerRegistration: registration
            }
        );

        if (!token) {
            throw new Error(
                "Firebase could not generate a notification token."
            );
        }


        /* SAVE TOKEN IN FIRESTORE */

        await setDoc(
            doc(FCM_TOKENS_COL, user.uid),
            {

                token: token,

                ownerId: user.uid,

                name: String(displayName || "Class Member")
                    .trim()
                    .slice(0, 40),

                updatedAt: serverTimestamp()

            },
            { merge: true }
        );


        /* FOREGROUND MESSAGE LISTENER */

        if (!foregroundListenerStarted) {

            onMessage(
                messagingInstance,
                (payload) => {

                    console.log(
                        "[FCM] Foreground message:",
                        payload
                    );

                    const senderId =
                        payload.data?.senderId || "";

                    /* NEVER NOTIFY THE MESSAGE SENDER */

                    if (senderId === user.uid) {
                        return;
                    }

                    /* AVOID DUPLICATE NOTIFICATIONS */

                    if (
                        document.visibilityState !== "hidden"
                    ) {
                        return;
                    }

                    const title =
                        payload.data?.title ||
                        "BE IN TOUCH • CLASS OF 2027";

                    const body =
                        payload.data?.body ||
                        "You received a new message!";

                    const messageId =
                        payload.data?.messageId ||
                        "class-chat";

                    new Notification(title, {

                        body: body,

                        icon: "/favicon.ico",

                        tag: messageId,

                        renotify: false

                    });

                }
            );

            foregroundListenerStarted = true;

        }


        console.log(
            "[Firebase] Chat notifications enabled successfully."
        );

        return {

            success: true,

            message: "Notifications enabled successfully."

        };

    } catch (error) {

        console.error(
            "[Firebase] Notification setup failed:",
            error
        );

        return {

            success: false,

            message: error.message || "Notification setup failed."

        };

    }

}


/* ============================================================
   STATS
   ============================================================ */

export function subscribeStats(callback) {

    return onSnapshot(
        STATS_DOC_REF,

        (snap) => {

            const data = snap.exists()
                ? snap.data()
                : {};

            callback({
                stars: data.stars || {},
                reactions: data.reactions || {},
                resonances: data.resonances || {}
            });

        },

        (err) => {
            console.warn(
                "[Firebase] Stats listener paused:",
                err.code || err.message
            );
        }
    );
}


export async function incrementStar(name) {

    const cleanName = String(name || "")
        .trim()
        .slice(0, 40);

    if (!cleanName) return;

    await setDoc(
        STATS_DOC_REF,
        {
            stars: {
                [cleanName]: increment(1)
            }
        },
        { merge: true }
    );
}


export async function incrementReaction(photoIdx) {

    const key = String(photoIdx);

    await setDoc(
        STATS_DOC_REF,
        {
            reactions: {
                [key]: increment(1)
            }
        },
        { merge: true }
    );
}


export async function incrementResonance(paragraphIdx) {

    const key = String(paragraphIdx);

    await setDoc(
        STATS_DOC_REF,
        {
            resonances: {
                [key]: increment(1)
            }
        },
        { merge: true }
    );
}


/* ============================================================
   LANTERNS
   ============================================================ */

export function subscribeLanterns(callback, maxItems = 40) {

    const q = query(
        LANTERNS_COL,
        orderBy("createdAt", "desc"),
        limit(maxItems)
    );

    return onSnapshot(
        q,

        (snap) => {

            const items = [];

            snap.forEach((d) => {

                const data = d.data();

                items.push({
                    id: d.id,
                    text: data.text || "",
                    author: data.author || "",
                    createdAt: data.createdAt
                        ? data.createdAt.toMillis()
                        : Date.now()
                });

            });

            callback(items);

        },

        (err) => {
            console.warn(
                "[Firebase] Lanterns listener paused:",
                err.code || err.message
            );
        }
    );
}


export async function addLantern(text, author = "") {

    const cleanText = String(text || "")
        .trim()
        .slice(0, 40);

    const cleanAuthor = String(author || "")
        .trim()
        .slice(0, 30);

    if (!cleanText) return;

    await addDoc(LANTERNS_COL, {
        text: cleanText,
        author: cleanAuthor,
        createdAt: serverTimestamp()
    });
}


/* ============================================================
   POLAROID NOTES
   ============================================================ */

export function subscribePolaroidNotes(callback, maxItems = 60) {

    const q = query(
        NOTES_COL,
        orderBy("createdAt", "desc"),
        limit(maxItems)
    );

    return onSnapshot(
        q,

        (snap) => {

            const items = [];

            snap.forEach((d) => {

                const data = d.data();

                if (
                    data.deleted === true ||
                    data.status === "deleted"
                ) {
                    return;
                }

                items.push({
                    id: d.id,
                    photoIdx: Number(data.photoIdx),
                    text: data.text || "",
                    author: data.author || "Class of 2027",
                    ownerId: data.ownerId || "",
                    createdAt: data.createdAt
                        ? data.createdAt.toMillis()
                        : Date.now()
                });

            });

            callback(items);

        },

        (err) => {
            console.warn(
                "[Firebase] Notes listener paused:",
                err.code || err.message
            );
        }
    );
}


/* ADD NEW MEMORY NOTE */

export async function addPolaroidNote(
    photoIdx,
    text,
    author = "",
    ownerId = ""
) {

    const cleanText = String(text || "")
        .trim()
        .slice(0, 240);

    const cleanAuthor = String(author || "")
        .trim()
        .slice(0, 30) || "Class of 2027";

    const cleanOwnerId = String(ownerId || "").trim();

    if (!cleanText || !cleanOwnerId) {
        return {
            ok: false,
            error: "invalid-data"
        };
    }

    try {

        const noteRef = await addDoc(NOTES_COL, {
            photoIdx: Number(photoIdx),
            text: cleanText,
            author: cleanAuthor,
            ownerId: cleanOwnerId,
            deleted: false,
            status: "active",
            createdAt: serverTimestamp()
        });

        return {
            ok: true,
            id: noteRef.id
        };

    } catch (error) {

        console.error(
            "[Firebase] Add note failed:",
            error
        );

        return {
            ok: false,
            error: error.code || error.message || "save-failed"
        };
    }
}


/* DELETE MEMORY NOTES */

export async function deletePolaroidNote(
    noteId,
    ownerId,
    legacyAuthor = ""
) {

    const cleanId = String(noteId || "").trim();
    const cleanOwnerId = String(ownerId || "").trim();
    const cleanAuthor = String(legacyAuthor || "").trim();

    if (!cleanId || !cleanOwnerId) {
        return {
            ok: false,
            error: "invalid-data"
        };
    }

    try {

        const noteRef = doc(db, "polaroidNotes", cleanId);
        const noteSnap = await getDoc(noteRef);

        if (!noteSnap.exists()) {
            return {
                ok: false,
                error: "not-found"
            };
        }

        const noteData = noteSnap.data();

        const isOriginalOwner =
            Boolean(noteData.ownerId) &&
            noteData.ownerId === cleanOwnerId;

        const isLegacyNote =
            !noteData.ownerId &&
            cleanAuthor &&
            String(noteData.author || "").trim() === cleanAuthor;

        if (!isOriginalOwner && !isLegacyNote) {
            return {
                ok: false,
                error: "not-owner"
            };
        }

        await deleteDoc(noteRef);

        console.log(
            "[Firebase] Memory permanently deleted:",
            cleanId
        );

        return {
            ok: true,
            permanentlyDeleted: true
        };

    } catch (error) {

        console.error(
            "[Firebase] Permanent deletion failed:",
            error
        );

        return {
            ok: false,
            error: error.code || error.message || "delete-failed"
        };
    }
}


/* ============================================================
   SINGLE-ROOM LIVE CHAT
   PERMANENT MESSAGE HISTORY
   ============================================================ */

export function subscribeChat(
    callback,
    onError = null,
    maxItems = 150
) {

    const q = query(
        CHAT_COL,
        orderBy("createdAt", "asc")
    );

    return onSnapshot(
        q,
        { includeMetadataChanges: true },

        (snap) => {

            const items = [];

            snap.forEach((d) => {

                const data = d.data();

                const ts = data.createdAt
                    ? data.createdAt.toMillis()
                    : (Number(data.clientTs) || Date.now());

                items.push({

                    id: d.id,

                    clientMsgId: data.clientMsgId || "",

                    text: String(data.text || ""),

                    author: String(data.author || "Classmate"),

                    ownerId: String(data.ownerId || ""),

                    edited: data.edited === true,

                    createdAt: ts,

                    pending: d.metadata.hasPendingWrites

                });

            });

            callback(items);

        },

        (err) => {

            console.warn(
                "[Firebase] Chat listener error:",
                err.code || err.message
            );

            if (typeof onError === "function") {
                onError(err.code || err.message || "unavailable");
            }

        }
    );
}


/* SEND CHAT MESSAGE — PERMANENT */

export async function sendChatMessage(
    text,
    author = "",
    clientMsgId = ""
) {

    const cleanText = String(text || "")
        .trim()
        .slice(0, 500);

    const cleanAuthor = String(author || "")
        .trim()
        .slice(0, 30) || "Classmate";

    if (!cleanText) {
        return {
            ok: false,
            error: "empty"
        };
    }

    try {

        const user = await authReady;

        const now = Date.now();

        await addDoc(CHAT_COL, {

            text: cleanText,

            author: cleanAuthor,

            ownerId: user.uid,

            clientMsgId: String(clientMsgId || "").slice(0, 48),

            clientTs: now,

            createdAt: serverTimestamp(),

            edited: false

        });

        return {
            ok: true
        };

    } catch (error) {

        console.error(
            "[Firebase] Send message failed:",
            error
        );

        return {
            ok: false,
            error: error.code || error.message || "send-failed"
        };
    }
}


/* EDIT OWN CHAT MESSAGE */

export async function editChatMessage(
    messageId,
    newText
) {

    const cleanId = String(messageId || "").trim();

    const cleanText = String(newText || "")
        .trim()
        .slice(0, 500);

    if (!cleanId || !cleanText) {
        return {
            ok: false,
            error: "invalid-data"
        };
    }

    try {

        const user = await authReady;

        const messageRef = doc(
            db,
            "chatMessages",
            cleanId
        );

        const messageSnap = await getDoc(messageRef);

        if (!messageSnap.exists()) {
            return {
                ok: false,
                error: "not-found"
            };
        }

        const data = messageSnap.data();

        if (data.ownerId !== user.uid) {
            return {
                ok: false,
                error: "not-owner"
            };
        }

        await updateDoc(messageRef, {

            text: cleanText,

            edited: true,

            updatedAt: serverTimestamp()

        });

        return {
            ok: true
        };

    } catch (error) {

        console.error(
            "[Firebase] Edit message failed:",
            error
        );

        return {
            ok: false,
            error: error.code || error.message || "edit-failed"
        };
    }
}


/* PERMANENTLY UNSEND OWN CHAT MESSAGE */

export async function deleteChatMessage(messageId) {

    const cleanId = String(messageId || "").trim();

    if (!cleanId) {
        return {
            ok: false,
            error: "invalid-id"
        };
    }

    try {

        const user = await authReady;

        const messageRef = doc(
            db,
            "chatMessages",
            cleanId
        );

        const messageSnap = await getDoc(messageRef);

        if (!messageSnap.exists()) {
            return {
                ok: false,
                error: "not-found"
            };
        }

        const data = messageSnap.data();

        if (data.ownerId !== user.uid) {
            return {
                ok: false,
                error: "not-owner"
            };
        }

        await deleteDoc(messageRef);

        console.log(
            "[Firebase] Chat message permanently unsent:",
            cleanId
        );

        return {
            ok: true,
            permanentlyDeleted: true
        };

    } catch (error) {

        console.error(
            "[Firebase] Unsend message failed:",
            error
        );

        return {
            ok: false,
            error: error.code || error.message || "delete-failed"
        };
    }
}


/* ============================================================
   LIVE ROOM PRESENCE
   ============================================================ */

export async function heartbeatPresence(clientId, name = "") {

    const cleanId = String(clientId || "")
        .replace(/[^a-zA-Z0-9_-]/g, "")
        .slice(0, 48);

    if (!cleanId) return;

    const now = Date.now();

    await setDoc(
        doc(PRESENCE_COL, cleanId),
        {
            name: String(name || "Classmate")
                .trim()
                .slice(0, 30) || "Classmate",

            lastSeen: serverTimestamp(),

            clientTs: now,

            expiresAt: Timestamp.fromMillis(
                now + 7 * 24 * 60 * 60 * 1000
            )
        },
        { merge: true }
    );
}


export function subscribePresence(callback, onError = null) {

    const activeCutoff = Timestamp.fromMillis(
        Date.now() - 45000
    );

    const q = query(
        PRESENCE_COL,
        where("lastSeen", ">=", activeCutoff),
        limit(60)
    );

    return onSnapshot(
        q,

        (snap) => {

            const members = [];
            const now = Date.now();

            snap.forEach((d) => {

                const data = d.data();

                const seen = data.lastSeen
                    ? data.lastSeen.toMillis()
                    : (Number(data.clientTs) || now);

                if (now - seen <= 60000) {

                    members.push({
                        id: d.id,
                        name: String(data.name || "Classmate")
                    });

                }

            });

            callback(members);

        },

        (err) => {

            if (typeof onError === "function") {
                onError(err.code || err.message);
            }

        }
    );
}


/* ============================================================
   CONTACT DIRECTORY
   ============================================================ */

export function subscribeContacts(
    callback,
    onError = null,
    maxItems = 200
) {

    const q = query(
        CONTACTS_COL,
        orderBy("updatedAt", "desc"),
        limit(maxItems)
    );

    return onSnapshot(
        q,

        (snap) => {

            const items = [];

            snap.forEach((d) => {

                const data = d.data();

                items.push({

                    id: d.id,

                    name: String(data.name || ""),

                    bio: String(data.bio || ""),

                    phone: String(data.phone || ""),

                    email: String(data.email || ""),

                    instagram: String(data.instagram || ""),

                    github: String(data.github || ""),

                    linkedin: String(data.linkedin || ""),

                    twitter: String(data.twitter || ""),

                    snapchat: String(data.snapchat || ""),

                    youtube: String(data.youtube || ""),

                    otherLinks: Array.isArray(data.otherLinks)
                        ? data.otherLinks.slice(0, 5)
                        : [],

                    permanent: true,

                    updatedAt: data.updatedAt
                        ? data.updatedAt.toMillis()
                        : Date.now()

                });

            });

            callback(items);

        },

        (err) => {

            console.warn(
                "[Firebase] Contacts listener error:",
                err.code || err.message
            );

            if (typeof onError === "function") {
                onError(err.code || err.message || "unavailable");
            }

        }
    );
}


function contactSlug(nameOrId) {

    return String(nameOrId || "")
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "_")
        .replace(/^_+|_+$/g, "") || "member";
}


export async function saveContact(contact) {

    const cleanName = String(contact.name || "")
        .trim()
        .slice(0, 35);

    if (!cleanName) {
        return {
            ok: false,
            error: "empty"
        };
    }

    const slug = contact.id
        ? contactSlug(contact.id)
        : contactSlug(cleanName);

    const otherLinks = Array.isArray(contact.otherLinks)
        ? contact.otherLinks
            .filter((l) => l && l.label && l.url)
            .slice(0, 5)
            .map((l) => ({
                label: String(l.label).trim().slice(0, 24),
                url: String(l.url).trim().slice(0, 160)
            }))
        : [];

    await setDoc(
        doc(CONTACTS_COL, slug),
        {

            name: cleanName,

            bio: String(contact.bio || "")
                .trim()
                .slice(0, 100),

            phone: String(contact.phone || "")
                .trim()
                .slice(0, 25),

            email: String(contact.email || "")
                .trim()
                .slice(0, 80),

            instagram: String(contact.instagram || "")
                .trim()
                .slice(0, 100),

            github: String(contact.github || "")
                .trim()
                .slice(0, 100),

            linkedin: String(contact.linkedin || "")
                .trim()
                .slice(0, 120),

            twitter: String(contact.twitter || "")
                .trim()
                .slice(0, 100),

            snapchat: String(contact.snapchat || "")
                .trim()
                .slice(0, 100),

            youtube: String(contact.youtube || "")
                .trim()
                .slice(0, 120),

            otherLinks,

            permanent: true,

            updatedAt: serverTimestamp()

        },
        { merge: true }
    );

    return {
        ok: true,
        id: slug
    };
}


export async function deleteContact(idOrName) {

    const slug = contactSlug(idOrName);

    if (!slug) {
        return {
            ok: false,
            error: "invalid-id"
        };
    }

    await deleteDoc(
        doc(CONTACTS_COL, slug)
    );

    return {
        ok: true
    };
}