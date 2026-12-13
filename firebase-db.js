/* ============================================================
   ONE LAST CHAPTER | CLASS OF 2027 — FIREBASE FIRESTORE LAYER
   ============================================================ */

import { initializeApp } from "https://www.gstatic.com/firebasejs/13.5.0/firebase-app.js";
import { getAnalytics, isSupported as isAnalyticsSupported } from "https://www.gstatic.com/firebasejs/13.5.0/firebase-analytics.js";
import {
    getFirestore,
    collection,
    doc,
    addDoc,
    setDoc,
    onSnapshot,
    query,
    orderBy,
    limit,
    serverTimestamp,
    increment
} from "https://www.gstatic.com/firebasejs/13.5.0/firebase-firestore.js";

const firebaseConfig = {
    apiKey: "AIzaSyAS-llSFi3FMzJdYntT94MjO6-F_NJZySE",
    authDomain: "my-first-app-8a953.firebaseapp.com",
    projectId: "my-first-app-8a953",
    storageBucket: "my-first-app-8a953.firebasestorage.app",
    messagingSenderId: "830893723659",
    appId: "1:830893723659:web:b323db1ccbd1220a70370e",
    measurementId: "G-FEGRTEBN9M"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

// Optional Analytics (safe under ad-blockers)
isAnalyticsSupported()
    .then((yes) => {
        if (yes) getAnalytics(app);
    })
    .catch(() => {});

const STATS_DOC_REF = doc(db, "stats", "class2027");
const LANTERNS_COL = collection(db, "lanterns");
const NOTES_COL = collection(db, "polaroidNotes");
const CHAT_COL = collection(db, "chatMessages");
const CONTACTS_COL = collection(db, "contacts");

export function subscribeStats(callback) {
    return onSnapshot(
        STATS_DOC_REF,
        (snap) => {
            const data = snap.exists() ? snap.data() : {};
            callback({
                stars: data.stars || {},
                reactions: data.reactions || {},
                resonances: data.resonances || {}
            });
        },
        (err) => {
            console.warn("[Firebase] Stats listener paused:", err.code || err.message);
        }
    );
}

export async function incrementStar(name) {
    const cleanName = String(name || "").trim().slice(0, 40);
    if (!cleanName) return;
    await setDoc(
        STATS_DOC_REF,
        { stars: { [cleanName]: increment(1) } },
        { merge: true }
    );
}

export async function incrementReaction(photoIdx) {
    const key = String(photoIdx);
    await setDoc(
        STATS_DOC_REF,
        { reactions: { [key]: increment(1) } },
        { merge: true }
    );
}

export async function incrementResonance(paragraphIdx) {
    const key = String(paragraphIdx);
    await setDoc(
        STATS_DOC_REF,
        { resonances: { [key]: increment(1) } },
        { merge: true }
    );
}

export function subscribeLanterns(callback, maxItems = 40) {
    const q = query(LANTERNS_COL, orderBy("createdAt", "desc"), limit(maxItems));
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
                    createdAt: data.createdAt ? data.createdAt.toMillis() : Date.now()
                });
            });
            callback(items);
        },
        (err) => {
            console.warn("[Firebase] Lanterns listener paused:", err.code || err.message);
        }
    );
}

export async function addLantern(text, author = "") {
    const cleanText = String(text || "").trim().slice(0, 40);
    const cleanAuthor = String(author || "").trim().slice(0, 30);
    if (!cleanText) return;
    await addDoc(LANTERNS_COL, {
        text: cleanText,
        author: cleanAuthor,
        createdAt: serverTimestamp()
    });
}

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
                items.push({
                    id: d.id,
                    photoIdx: Number(data.photoIdx),
                    text: data.text || "",
                    author: data.author || "Class of 2027",
                    createdAt: data.createdAt ? data.createdAt.toMillis() : Date.now()
                });
            });
            callback(items);
        },
        (err) => {
            console.warn("[Firebase] Notes listener paused:", err.code || err.message);
        }
    );
}

export async function addPolaroidNote(photoIdx, text, author = "") {
    const cleanText = String(text || "").trim().slice(0, 240);
    const cleanAuthor = String(author || "").trim().slice(0, 30) || "Class of 2027";
    if (!cleanText) return;
    await addDoc(NOTES_COL, {
        photoIdx: Number(photoIdx),
        text: cleanText,
        author: cleanAuthor,
        createdAt: serverTimestamp()
    });
}

/* ---------------- SINGLE-ROOM LIVE CHAT (TEXT ONLY) ---------------- */

export function subscribeChat(callback, maxItems = 100) {
    const q = query(CHAT_COL, orderBy("createdAt", "desc"), limit(maxItems));
    return onSnapshot(
        q,
        (snap) => {
            const items = [];
            snap.forEach((d) => {
                const data = d.data();
                items.push({
                    id: d.id,
                    text: String(data.text || ""),
                    author: String(data.author || "Classmate"),
                    createdAt: data.createdAt ? data.createdAt.toMillis() : Date.now()
                });
            });
            items.reverse();
            callback(items);
        },
        (err) => {
            console.warn("[Firebase] Chat listener paused:", err.code || err.message);
        }
    );
}

export async function sendChatMessage(text, author = "") {
    const cleanText = String(text || "").trim().slice(0, 500);
    const cleanAuthor = String(author || "").trim().slice(0, 30) || "Classmate";
    if (!cleanText) return;
    await addDoc(CHAT_COL, {
        text: cleanText,
        author: cleanAuthor,
        createdAt: serverTimestamp()
    });
}

/* ---------------- SOCIALS & CONTACT DIRECTORY ---------------- */

export function subscribeContacts(callback, maxItems = 80) {
    const q = query(CONTACTS_COL, orderBy("updatedAt", "desc"), limit(maxItems));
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
                    otherLinks: Array.isArray(data.otherLinks) ? data.otherLinks.slice(0, 5) : [],
                    updatedAt: data.updatedAt ? data.updatedAt.toMillis() : Date.now()
                });
            });
            callback(items);
        },
        (err) => {
            console.warn("[Firebase] Contacts listener paused:", err.code || err.message);
        }
    );
}

export async function saveContact(contact) {
    const cleanName = String(contact.name || "").trim().slice(0, 35);
    if (!cleanName) return;
    const slug = cleanName
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "_")
        .replace(/^_+|_+$/g, "") || "member";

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
            bio: String(contact.bio || "").trim().slice(0, 100),
            phone: String(contact.phone || "").trim().slice(0, 25),
            email: String(contact.email || "").trim().slice(0, 80),
            instagram: String(contact.instagram || "").trim().slice(0, 100),
            github: String(contact.github || "").trim().slice(0, 100),
            linkedin: String(contact.linkedin || "").trim().slice(0, 120),
            twitter: String(contact.twitter || "").trim().slice(0, 100),
            snapchat: String(contact.snapchat || "").trim().slice(0, 100),
            youtube: String(contact.youtube || "").trim().slice(0, 120),
            otherLinks,
            updatedAt: serverTimestamp()
        },
        { merge: true }
    );
}
