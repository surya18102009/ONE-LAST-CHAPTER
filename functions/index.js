const { initializeApp } = require("firebase-admin/app");

const {
    getFirestore
} = require("firebase-admin/firestore");

const {
    getMessaging
} = require("firebase-admin/messaging");

const {
    onDocumentCreated
} = require("firebase-functions/v2/firestore");

initializeApp();

const db = getFirestore();
const messaging = getMessaging();


/* =====================================
   CLASS OF 2027 CHAT NOTIFICATIONS
===================================== */

exports.sendChatNotifications = onDocumentCreated(
    "chatMessages/{messageId}",

    async (event) => {

        try {

            const message = event.data.data();

            if (!message) return;

            const senderId = String(message.ownerId || "");
            const senderName = String(message.author || "Classmate");
            const messageText = String(message.text || "").trim();
            const messageId = event.params.messageId;

            if (!senderId || !messageText) return;

            // Get registered devices
            const snapshot = await db
                .collection("fcmTokens")
                .get();

            const recipients = [];

            snapshot.forEach((document) => {

                const data = document.data();

                // Exclude the sender
                if (data.ownerId === senderId) return;

                if (data.token) {
                    recipients.push({
                        token: data.token,
                        documentId: document.id
                    });
                }

            });

            if (recipients.length === 0) {
                console.log("No notification recipients.");
                return;
            }

            // Create message preview
            const preview = messageText.length > 100
                ? messageText.slice(0, 100) + "..."
                : messageText;

            // Send in batches of 500
            for (let i = 0; i < recipients.length; i += 500) {

                const batch = recipients.slice(i, i + 500);

                const response = await messaging.sendEachForMulticast({

                    tokens: batch.map(item => item.token),

                    data: {
                        title: "💬 " + senderName,
                        body: preview,
                        senderId: senderId,
                        messageId: messageId
                    },

                    webpush: {
                        headers: {
                            Urgency: "high"
                        }
                    }

                });

                // Remove expired tokens
                const deleteTasks = [];

                response.responses.forEach((result, index) => {

                    if (!result.success) {

                        const errorCode = result.error?.code;

                        if (
                            errorCode === "messaging/invalid-registration-token" ||
                            errorCode === "messaging/registration-token-not-registered"
                        ) {

                            deleteTasks.push(
                                db.collection("fcmTokens")
                                    .doc(batch[index].documentId)
                                    .delete()
                            );

                        }

                    }

                });

                await Promise.all(deleteTasks);

                console.log(
                    "Notifications sent:",
                    response.successCount
                );

            }

        } catch (error) {

            console.error("Notification error:", error);

        }

    }
);