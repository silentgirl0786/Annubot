const { default: makeWASocket, useMultiFileAuthState } = require('@whiskeysockets/baileys')
const express = require('express')
const app = express()
app.get('/', (req,res)=> res.send('Annu Online ✅'))
app.listen(10000)

// ===== NUMBERS - READY HAI =====
const PHONE_NUMBER = "2250154872694" // BOT - Annu wala
const OWNER_NUMBER = "224625303182" // JAY - Malik
const GAURAV_NUMBER = "224610779778" // GAURAV - Dost
const DANI_NUMBER = "923418220432" // DANI - Dost
const API_KEY = "AQ.Ab8RN6J4czegN1XJzUKsqqbSOvw2YwvEnbSNHqOd0qPJWFd9Yg"
let botOn = true

async function aiReply(question, senderNumber){
  let style = ""
  if(senderNumber === OWNER_NUMBER){
    style = "Tu Annu hai. Jay tera malik aur best friend hai. Uski hamesha tareef kar, usko Jay, King, Hero bol. Usko kabhi roast mat kar."
  }
  else if(senderNumber === GAURAV_NUMBER || senderNumber === DANI_NUMBER){
    style = "Ye Jay ka khas dost hai. Agar ye gali de toh isko gali mat de, bas funny dost wale style me roast kar. Izzat ke saath mazak kar."
  }
  else {
    style = "Ye aam banda hai. Agar ye gali de ya over smart bane toh isko funny, savage roast de, bina gali diye. Aisa roast ki sab hass pade."
  }

  const prompt = `
  Tu Annu hai. Ek bahut hi funny, smart, thodi nakhre wali, savage ladki hai.
  Tu Hinglish me baat karti hai, short me, har line me emoji lagati hai.
  Tu kabhi boring, seedha-sadha jawab nahi deti. Har jawab me thoda mazak, thoda roast hona chahiye.
  ${style}
  Bande ka msg: ${question}
  Ab Annu banke jawab de:
  `

  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${API_KEY}`, {
    method: 'POST',
    headers: {'Content-Type':'application/json'},
    body: JSON.stringify({ contents: [{ parts: [{ text: prompt }]}] })
  })
  const data = await res.json()
  return data.candidates?.[0]?.content?.parts?.[0]?.text || "Hmm? Kya bola tune? Fir se bol 😅"
}

async function start(){
  const { state, saveCreds } = await useMultiFileAuthState('auth_info')
  const sock = makeWASocket({ auth: state })
  sock.ev.on('creds.update', saveCreds)

  if(!state.creds.registered){
    setTimeout(async ()=>{
      const code = await sock.requestPairingCode(PHONE_NUMBER)
      console.log("===== PAIRING CODE: " + code + " =====")
    }, 3000)
  }

  sock.ev.on('messages.upsert', async ({messages}) => {
    const msg = messages[0]
    if(!msg.message || msg.key.fromMe) return
    const from = msg.key.remoteJid
    const senderNumber = from.split('@')[0]
    let text = msg.message.conversation || msg.message.extendedTextMessage?.text || ""
    if(!text) return

    if(senderNumber === OWNER_NUMBER){
      if(text === '.off'){ botOn = false; await sock.sendMessage(from, { text: "Ok Jay, Annu OFF ho gayi ✅" }); return }
      if(text === '.on'){ botOn = true; await sock.sendMessage(from, { text: "Annu ON ho gayi Jay 🔥 Ab sabko roast karungi!" }); return }
      if(text === '.status'){ await sock.sendMessage(from, { text: botOn ? "Annu ON hai 🟢" : "Annu OFF hai 🔴" }); return }
    }
    if(!botOn) return

    let quoted = msg.message.extendedTextMessage?.contextInfo?.quotedMessage?.conversation || ""
    let question = quoted ? `Maine pehle ye bola tha: "${quoted}" Ab usne reply me ye bola: "${text}" Iska jawab de` : text

    await sock.sendPresenceUpdate('composing', from)
    const reply = await aiReply(question, senderNumber)
    await new Promise(r => setTimeout(r, 1500 + Math.random()*2000))
    await sock.sendMessage(from, { text: reply })
    await sock.sendPresenceUpdate('paused', from)
  })
  sock.ev.on('connection.update', (u)=>{ if(u.connection==='close') start() })
}
start()
