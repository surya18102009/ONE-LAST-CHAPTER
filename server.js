/* ============================================================
   ONE LAST CHAPTER | CLASS OF 2027 — LIVE ROOM WEBSOCKET SERVER
   Zero-dependency Node.js HTTP + RFC 6455 WebSocket server
   Run: node server.js (defaults to http://localhost:3000)
   ============================================================ */

"use strict";

const http = require("http");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const PORT = Number(process.env.PORT) || 3000;
const ROOT_DIR = __dirname;
const ONE_WEEK_MS = 7 * 24 * 60 * 60 * 1000;
const WS_MAGIC_GUID = "258EAFA5-E914-47DA-95CA-C5AB0DC85B11";

const MIME_TYPES = {
    ".html": "text/html; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".js": "application/javascript; charset=utf-8",
    ".mjs": "application/javascript; charset=utf-8",
    ".json": "application/json; charset=utf-8",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".png": "image/png",
    ".svg": "image/svg+xml",
    ".ico": "image/x-icon"
};

const clients = new Set();
let recentMessages = [];

function pruneOldMessages() {
    const cutoff = Date.now() - ONE_WEEK_MS;
    recentMessages = recentMessages.filter((m) => (m.createdAt || 0) >= cutoff);
    if (recentMessages.length > 150) {
        recentMessages = recentMessages.slice(-150);
    }
}

function encodeWsFrame(text) {
    const payload = Buffer.from(text, "utf8");
    const len = payload.length;
    let header;
    if (len < 126) {
        header = Buffer.alloc(2);
        header[0] = 0x81; // FIN + text frame
        header[1] = len;
    } else if (len < 65536) {
        header = Buffer.alloc(4);
        header[0] = 0x81;
        header[1] = 126;
        header.writeUInt16BE(len, 2);
    } else {
        header = Buffer.alloc(10);
        header[0] = 0x81;
        header[1] = 127;
        header.writeBigUInt64BE(BigInt(len), 2);
    }
    return Buffer.concat([header, payload]);
}

function sendToClient(socket, obj) {
    if (socket.destroyed || !socket.writable) return;
    try {
        socket.write(encodeWsFrame(JSON.stringify(obj)));
    } catch (e) {}
}

function broadcast(obj, excludeSocket = null) {
    const frame = encodeWsFrame(JSON.stringify(obj));
    for (const client of clients) {
        if (client === excludeSocket || client.destroyed || !client.writable) continue;
        try {
            client.write(frame);
        } catch (e) {}
    }
}

function broadcastPresence() {
    broadcast({ type: "presence", count: clients.size });
}

function decodeWsFrames(buffer, onFrame) {
    let offset = 0;
    while (offset + 2 <= buffer.length) {
        const firstByte = buffer[offset];
        const secondByte = buffer[offset + 1];
        const opcode = firstByte & 0x0f;
        const masked = (secondByte & 0x80) !== 0;
        let payloadLen = secondByte & 0x7f;
        let headerLen = 2;

        if (payloadLen === 126) {
            if (offset + 4 > buffer.length) break;
            payloadLen = buffer.readUInt16BE(offset + 2);
            headerLen = 4;
        } else if (payloadLen === 127) {
            if (offset + 10 > buffer.length) break;
            payloadLen = Number(buffer.readBigUInt64BE(offset + 2));
            headerLen = 10;
        }

        const maskLen = masked ? 4 : 0;
        const totalLen = headerLen + maskLen + payloadLen;
        if (offset + totalLen > buffer.length) break;

        let payload = buffer.subarray(offset + headerLen + maskLen, offset + totalLen);
        if (masked) {
            const mask = buffer.subarray(offset + headerLen, offset + headerLen + 4);
            const unmasked = Buffer.alloc(payloadLen);
            for (let i = 0; i < payloadLen; i++) {
                unmasked[i] = payload[i] ^ mask[i % 4];
            }
            payload = unmasked;
        }

        onFrame(opcode, payload);
        offset += totalLen;
    }
    return buffer.subarray(offset);
}

const server = http.createServer((req, res) => {
    const reqPath = (req.url || "/").split("?")[0];
    const relPath = reqPath === "/" ? "index.html" : reqPath.replace(/^\/+/, "");
    const safePath = path.normalize(relPath).replace(/^(\.\.[/\\])+/, "");
    const fullPath = path.join(ROOT_DIR, safePath);

    if (!fullPath.startsWith(ROOT_DIR)) {
        res.writeHead(403);
        res.end("Forbidden");
        return;
    }

    fs.stat(fullPath, (err, stat) => {
        if (err || !stat.isFile()) {
            res.writeHead(404, { "Content-Type": "text/plain" });
            res.end("Not found");
            return;
        }
        const ext = path.extname(fullPath).toLowerCase();
        res.writeHead(200, { "Content-Type": MIME_TYPES[ext] || "application/octet-stream" });
        fs.createReadStream(fullPath).pipe(res);
    });
});

server.on("upgrade", (req, socket) => {
    const urlPath = (req.url || "").split("?")[0];
    if (urlPath !== "/ws") {
        socket.destroy();
        return;
    }

    const key = req.headers["sec-websocket-key"];
    if (!key) {
        socket.destroy();
        return;
    }

    const acceptKey = crypto
        .createHash("sha1")
        .update(key + WS_MAGIC_GUID)
        .digest("base64");

    socket.write(
        "HTTP/1.1 101 Switching Protocols\r\n" +
        "Upgrade: websocket\r\n" +
        "Connection: Upgrade\r\n" +
        `Sec-WebSocket-Accept: ${acceptKey}\r\n\r\n`
    );

    clients.add(socket);
    pruneOldMessages();
    sendToClient(socket, { type: "history", messages: recentMessages });
    broadcastPresence();

    let rxBuffer = Buffer.alloc(0);

    socket.on("data", (chunk) => {
        rxBuffer = Buffer.concat([rxBuffer, chunk]);
        rxBuffer = decodeWsFrames(rxBuffer, (opcode, payload) => {
            if (opcode === 0x8) {
                socket.end();
                return;
            }
            if (opcode === 0x9) {
                // Ping -> Pong
                const pong = Buffer.alloc(2 + payload.length);
                pong[0] = 0x8a;
                pong[1] = payload.length;
                payload.copy(pong, 2);
                socket.write(pong);
                return;
            }
            if (opcode !== 0x1) return;

            try {
                const msg = JSON.parse(payload.toString("utf8"));
                if (msg.type === "chat" && msg.message && msg.message.text) {
                    const cleanMsg = {
                        id: String(msg.message.id || `ws_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`),
                        clientMsgId: String(msg.message.clientMsgId || ""),
                        author: String(msg.message.author || "Classmate").trim().slice(0, 30) || "Classmate",
                        text: String(msg.message.text || "").trim().slice(0, 500),
                        createdAt: Number(msg.message.createdAt) || Date.now()
                    };
                    if (!cleanMsg.text) return;
                    recentMessages.push(cleanMsg);
                    pruneOldMessages();
                    broadcast({ type: "chat", message: cleanMsg }, socket);
                } else if (msg.type === "contact" && msg.contact && msg.contact.name) {
                    broadcast({ type: "contact", contact: msg.contact }, socket);
                } else if (msg.type === "contact_delete" && msg.name) {
                    broadcast({ type: "contact_delete", name: String(msg.name) }, socket);
                }
            } catch (e) {}
        });
    });

    const cleanup = () => {
        if (clients.delete(socket)) {
            broadcastPresence();
        }
    };

    socket.on("close", cleanup);
    socket.on("error", cleanup);
});

server.listen(PORT, () => {
    console.log(`One Last Chapter live server running at http://localhost:${PORT} (WebSocket at /ws)`);
});
