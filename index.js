const { default: makeWASocket, useMultiFileAuthState, DisconnectReason, fetchLatestBaileysVersion } = require('@whiskeysockets/baileys');
const pino = require('pino');
const express = require('express');
const qrcode = require('qrcode-terminal');

const app = express();
const PORT = process.env.PORT || 3000;
app.get('/', (req, res) => res.send('Annu is Online ❤️'));
app.listen(PORT, () => console.log('Server running on ' + PORT));

const API_KEY = process.env.GEMINI_API_KEY;

// === TERE NUMBER - YEHI WALE HAI ===
const KING_NUMBER = "919310226224";
const GURU_NUMBER = "919870000000"; // Gaurav wala - apna pura daal lena
const DANI_NUMBER = "919871000000"; // Dani wala - apna pura daal lena
const BOT_NUMBER = "919310226225";

let sock;
let pairRequested = false; // Ye hi fix hai, baar-baar code nahi maangega

async function getAnnuReply(userMsg, sender) {
    const prompt = `Tu Annu hai, ek 19 saal ki cute, funny, thodi naughty ladki. Tu Jay (King) ki girlfriend hai. Jay ka number ${KING_NUMBER} hai. Gaurav aur Dani tere dost hai, unko roast karna hai. User: ${userMsg}. Short me, Hindi + English mix me, emoji ke saath jawab de.`;
    try {
        const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${API_KEY}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] })
        });
        const data = await res.json();
        if (data.candidates && data.candidates[0]) {
            return data.candidates[0].content.parts[0].text;
        } else {
            console.log("Gemini Error:", JSON.stringify(data));
            return "Hmm? Kya bola tune? Fir se bol 😅";
        }
    } catch (e) {
        console.log("AI Error:", e.message);
        return "Arre net slow hai mera, fir se bol na 😅";
    }
}

async function start() {
    const { state, saveCreds } = await useMultiFileAuthState('auth_info');
    const { version } = await fetchLatestBaileysVersion();
    
    sock = makeWASocket({
        version,
        auth: state,
        logger: pino({ level: 'silent' }),
        printQRInTerminal: false,
        browser: ['Annu Bot', 'Chrome', '1.0']
    });

    sock.ev.on('creds.update', saveCreds);

    sock.ev.on('connection.update', async (update) => {
        const { connection, lastDisconnect } = update;
        
        if (connection === 'open') {
            console.log('✅ Annu Connected!');
            pairRequested = false;
        }

        if (connection === 'close') {
            const shouldReconnect = lastDisconnect?.error?.output?.statusCode !== DisconnectReason.loggedOut;
            console.log('Connection closed, reconnect:', shouldReconnect);
            if (shouldReconnect) {
                setTimeout(start, 5000);
            } else {
                console.log('Logged out, need pairing again');
                pairRequested = false;
            }
        }

        // Pairing Code - SIRF EK BAAR
        if (!state.creds.registered && !pairRequested) {
            pairRequested = true;
            setTimeout(async () => {
                try {
                    const code = await sock.requestPairingCode(BOT_NUMBER);
                    console.log("===== PAIRING CODE: " + code + " =====");
                } catch (e) {
                    console.log("Pair code fail, 1 ghanta wait karo: " + e.message);
                    pairRequested = false;
                }
            }, 10000);
        }
    });

    sock.ev.on('messages.upsert', async ({ messages }) => {
        const msg = messages[0];
        if (!msg.message || msg.key.fromMe) return;
        const sender = msg.key.remoteJid;
        const text = msg.message.conversation || msg.message.extendedTextMessage?.text || "";
        if (!text) return;

        console.log("Msg from", sender, ":", text);
        const reply = await getAnnuReply(text, sender);
        await sock.sendMessage(sender, { text: reply });
    });
}

start();
