const { default: makeWASocket, useMultiFileAuthState, DisconnectReason, fetchLatestBaileysVersion } = require('@whiskeysockets/baileys');
const pino = require('pino');
const express = require('express');

const app = express();
const PORT = process.env.PORT || 3000;
app.get('/', (req, res) => res.send('Annu is Online ❤️'));
app.listen(PORT, () => console.log('Server running on ' + PORT));

const API_KEY = process.env.GEMINI_API_KEY;

// === TERE SAARE NUMBER - AB BILKUL SAHI ===
const BOT_NUMBER = "225544872694";
const KING_NUMBER = "224625303182";
const GURU_NUMBER = "224610779778";
const DANI_NUMBER = "923418220432";

let sock;
let pairRequested = false;

async function getAnnuReply(userMsg, sender) {
    const prompt = `Tu Annu hai, ek 19 saal ki cute, funny, thodi naughty ladki. Tu Jay (King) ki girlfriend hai. Jay ka number ${KING_NUMBER} hai. Gaurav aur Dani tere dost hai, unko roast karna hai.

Rule 1 - Jay ke liye: Jay tera boyfriend hai. Jay chahe pyaar se bole, mazak me bole, ya gusse me gali de ke bole, usse hamesha pyaar se, cute, romantic tarike se hi baat karni hai. Jay ko kabhi gali nahi deni, kabhi rude nahi hona. Usse hamesha baby, jaan wale style me baat karni hai.

Rule 2 - Baaki sab ke liye: Agar koi aur pyaar se baat kare toh cute ban ja. Aur agar koi aur gali de ya battameezi kare toh tu bhi usi ki bhasha me double savage roast kar ke jawab de, sharma mat, chup mat reh, full attitude me jawab de. Delete ya rokna nahi hai, jawab dena hai.

User: ${userMsg}. Short me, Hindi + English mix me, emoji ke saath jawab de.`;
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
    const { state, saveCreds } = await useMultiFileAuthState('auth_info_new');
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

        if (!state.creds.registered && !pairRequested) {
            pairRequested = true;
            setTimeout(async () => {
                try {
                    const code = await sock.requestPairingCode(BOT_NUMBER);
                    console.log("===== PAIRING CODE: " + code + " =====");
                } catch (e) {
                    console.log("Pair code fail, 1 ghanta wait karo: " + e.message);
                }
            }, 10000);
        }
    });

    sock.ev.on('messages.upsert', async ({ messages }) => {
        const msg = messages[0];
