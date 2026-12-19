/* ==========================================
   ONE LAST CHAPTER — NEW CHAT SYSTEM
   CLASS OF 2027
========================================== */

import { firebaseConfig } from "./firebase-config.js";

import { initializeApp } from
"https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";

import {
    getAuth,
    signInAnonymously,
    onAuthStateChanged
} from
"https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";

import {
    getFirestore,
    collection,
    addDoc,
    updateDoc,
    deleteDoc,
    doc,
    query,
    orderBy,
    limit,
    onSnapshot,
    serverTimestamp
} from
"https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";


/* FIREBASE CONNECTION */

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);


/* HTML ELEMENTS */

const nameInput = document.getElementById("senderName");
const messageInput = document.getElementById("messageInput");
const sendButton = document.getElementById("sendButton");
const messagesContainer = document.getElementById("chatMessages");
const statusText = document.getElementById("chatStatus");


let currentUser = null;
let unsubscribeMessages = null;
let sending = false;


/* USER NAME */

let savedName = localStorage.getItem("olc_chat_username");

if (savedName) {
    nameInput.value = savedName;
}


/* AUTHENTICATION */

statusText.textContent = "Connecting...";

onAuthStateChanged(auth, async (user) => {

    if (user) {
        currentUser = user;
        startChat();
        return;
    }

    try {
        await signInAnonymously(auth);
    } catch (error) {
        console.error(error);
        statusText.textContent = "Connection failed";
    }

});


/* START CHAT */

function startChat() {

    statusText.textContent = "● CONNECTED";

    const messagesQuery = query(
        collection(db, "chatMessages"),
        orderBy("createdAt", "desc"),
        limit(100)
    );

    if (unsubscribeMessages) {
        unsubscribeMessages();
    }

    unsubscribeMessages = onSnapshot(
        messagesQuery,

        (snapshot) => {

            messagesContainer.innerHTML = "";

            const messages = snapshot.docs.reverse();

            messages.forEach((messageDoc) => {

                displayMessage(
                    messageDoc.id,
                    messageDoc.data()
                );

            });

            messagesContainer.scrollTop =
                messagesContainer.scrollHeight;

        },

        (error) => {
            console.error(error);
            statusText.textContent = "Unable to load messages";
        }
    );

}


/* DISPLAY MESSAGE */

function displayMessage(id, data) {

    const message = document.createElement("div");

    message.className = "message";

    if (data.ownerId === currentUser.uid) {
        message.classList.add("own");
    }

    const name = document.createElement("div");
    name.className = "message-name";
    name.textContent = data.senderName || "Unknown";

    const text = document.createElement("div");
    text.className = "message-text";
    text.textContent = data.text || "";

    const time = document.createElement("div");
    time.className = "message-time";

    if (data.createdAt) {
        time.textContent =
            data.createdAt.toDate().toLocaleString();
    }

    message.appendChild(name);
    message.appendChild(text);
    message.appendChild(time);

    if (data.ownerId === currentUser.uid) {

        const actions = document.createElement("div");
        actions.className = "message-actions";

        const editButton = document.createElement("button");
        editButton.textContent = "EDIT";

        editButton.onclick = () => editMessage(id, data.text);

        const deleteButton = document.createElement("button");
        deleteButton.textContent = "DELETE";
        deleteButton.className = "delete-btn";

        deleteButton.onclick = () => deleteMessage(id);

        actions.appendChild(editButton);
        actions.appendChild(deleteButton);

        message.appendChild(actions);
    }

    messagesContainer.appendChild(message);

}


/* SEND MESSAGE */

sendButton.addEventListener("click", async () => {

    if (!currentUser || sending) return;

    const senderName = nameInput.value.trim();
    const messageText = messageInput.value.trim();

    if (!senderName) {
        alert("Enter your name first.");
        return;
    }

    if (!messageText) {
        alert("Enter a message.");
        return;
    }

    if (senderName.length > 30 || messageText.length > 500) {
        alert("Name or message is too long.");
        return;
    }

    sending = true;
    sendButton.disabled = true;

    try {

        localStorage.setItem(
            "olc_chat_username",
            senderName
        );

        await addDoc(collection(db, "chatMessages"), {

            senderName: senderName,
            text: messageText,
            ownerId: currentUser.uid,
            createdAt: serverTimestamp()

        });

        messageInput.value = "";

    } catch (error) {

        console.error(error);
        alert("Message could not be sent. Please try again.");

    } finally {

        sending = false;
        sendButton.disabled = false;

    }

});


/* EDIT MESSAGE */

async function editMessage(id, oldText) {

    const newText = prompt("Edit your message:", oldText);

    if (newText === null) return;

    const updatedText = newText.trim();

    if (!updatedText) {
        alert