// ELITE EMPIRE - WhatsApp & Telegram Bot Server (GitHub Storage Synced - No Firebase Admin Crash)
const {
  default: makeWASocket,
  useMultiFileAuthState,
  DisconnectReason,
  fetchLatestBaileysVersion,
  makeCacheableSignalKeyStore
} = require("@whiskeysockets/baileys");
const pino = require("pino");
const cron = require("node-cron");
const fs = require("fs");

const GH_OWNER = "zenon90";
const GH_REPO = "elite";
const GH_BRANCH = "main";
const FIREBASE_DB_URL = "https://elite-20b16-default-rtdb.firebaseio.com";
const TELEGRAM_BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN || "9068631897:AAFRSKxOZZS29lquSD9ACfzqaG4ZXNklIcc";
const GEMINI_API_KEY = process.env.GEMINI_API_KEY || "";

let cachedGhToken = process.env.GITHUB_TOKEN || "";
let waSock = null;
let isConnecting = false;
let currentPairingPhone = "";

async function resolveGitHubToken() {
  if (cachedGhToken) return cachedGhToken;
  try {
    const res = await fetch(`${FIREBASE_DB_URL}/config/githubToken.json`);
    if (res.ok) {
      const val = await res.json();
      if (val && typeof val === "string") {
        cachedGhToken = val.trim();
        return cachedGhToken;
      }
    }
  } catch (e) {
    console.error("Token fetch error:", e.message);
  }
  return "";
}

const shaMap = new Map();

async function ghGet(path) {
  const cleanPath = `db/${path.replace(/^\/+|\/+$/g, "")}.json`;
  const token = await resolveGitHubToken();
  const headers = { Accept: "application/vnd.github+json" };
  if (token) headers.Authorization = `Bearer ${token}`;

  try {
    const res = await fetch(`https://api.github.com/repos/${GH_OWNER}/${GH_REPO}/contents/${cleanPath}?ref=${GH_BRANCH}&t=${Date.now()}`, { headers });
    if (!res.ok) return null;
    const json = await res.json();
    if (json.sha) shaMap.set(cleanPath, json.sha);
    if (!json.content) return null;
    const decoded = Buffer.from(json.content, "base64").toString("utf8");
    return JSON.parse(decoded);
  } catch (e) {
    console.error(`ghGet(${path}) error:`, e.message);
    return null;
  }
}

async function ghSet(path, data) {
  const cleanPath = `db/${path.replace(/^\/+|\/+$/g, "")}.json`;
  const token = await resolveGitHubToken();
  if (!token) {
    console.warn("Missing GitHub Token! Cannot save:", cleanPath);
    return false;
  }

  const headers = {
    Accept: "application/vnd.github+json",
    Authorization: `Bearer ${token}`,
    "Content-Type": "application/json"
  };

  let sha = shaMap.get(cleanPath);
  if (!sha) {
    const check = await fetch(`https://api.github.com/repos/${GH_OWNER}/${GH_REPO}/contents/${cleanPath}?ref=${GH_BRANCH}`, { headers });
    if (check.ok) {
      const info = await check.json();
      sha = info.sha;
    }
  }

  const body = {
    message: `Bot update ${cleanPath}`,
    content: Buffer.from(JSON.stringify(data, null, 2), "utf8").toString("base64"),
    branch: GH_BRANCH
  };
  if (sha) body.sha = sha;

  const putRes = await fetch(`https://api.github.com/repos/${GH_OWNER}/${GH_REPO}/contents/${cleanPath}`, {
    method: "PUT",
    headers,
    body: JSON.stringify(body)
  });

  if (putRes.ok) {
    const resJson = await putRes.json();
    if (resJson.content && resJson.content.sha) shaMap.set(cleanPath, resJson.content.sha);
    return true;
  }
  return false;
}

function getEgyptDateKey() {
  const now = new Date(new Date().toLocaleString("en-US", { timeZone: "Africa/Cairo" }));
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function isWithinStatsWindow() {
  const now = new Date(new Date().toLocaleString("en-US", { timeZone: "Africa/Cairo" }));
  const mins = now.getHours() * 60 + now.getMinutes();
  return mins >= 0 && mins <= 11 * 60 + 30;
}

async function getGroupJidFromInvite(sock, link) {
  if (!link) return null;
  if (link.endsWith("@g.us")) return link;
  const match = link.match(/chat\.whatsapp\.com\/([A-Za-z0-9]+)/);
  if (!match) return null;
  try {
    const info = await sock.groupGetInviteInfo(match[1]);
    return info && info.id ? info.id : null;
  } catch {
    return null;
  }
}

async function generateStatsTableImage(groupTitle, totalCount, leaderboard) {
  const topLines = leaderboard
    .slice(0, 10)
    .map((u, idx) => `${idx + 1}. ${u.name}: ${u.count}`)
    .join("\n");

  if (GEMINI_API_KEY) {
    try {
      const prompt = `Create a dark royal gold and neon purple leaderboard table card image titled "${groupTitle}" showing Total Messages: ${totalCount} and top members:\n${topLines}`;
      const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/imagen-3.0-generate-002:predict?key=${GEMINI_API_KEY}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          instances: [{ prompt }],
          parameters: { sampleCount: 1 }
        })
      });
      if (res.ok) {
        const data = await res.json();
        const b64 = data?.predictions?.[0]?.bytesBase64Encoded;
        if (b64) return Buffer.from(b64, "base64");
      }
    } catch {}
  }

  const text = encodeURIComponent(`ELITE EMPIRE\n${groupTitle}\nTotal: ${totalCount}\n${topLines || "No messages"}`);
  const fallbackRes = await fetch(`https://placehold.co/900x1100/0b0516/ffd700.png?text=${text}`);
  const arrBuf = await fallbackRes.arrayBuffer();
  return Buffer.from(arrBuf);
}

async function publishDailyStats() {
  if (!waSock) return;
  try {
    const botCfg = (await ghGet("botConfig")) || {};
    const mainGroups = botCfg.mainGroups || {};
    const statsGroupLink = botCfg.statsGroupLink || "";
    const preStatsMentionMsg = botCfg.preStatsMentionMsg || "⚜️ حسبة التفاعل اليومية لإمبراطورية ELITE ⚜️";
    const statsGroupJid = await getGroupJidFromInvite(waSock, statsGroupLink);
    if (!statsGroupJid) return;

    const dateKey = getEgyptDateKey();
    const dailyStats = (await ghGet(`botStats/${dateKey}`)) || {};

    try {
      const meta = await waSock.groupMetadata(statsGroupJid);
      const participants = (meta.participants || []).map(p => p.id);
      await waSock.sendMessage(statsGroupJid, {
        text: preStatsMentionMsg,
        mentions: participants
      });
    } catch (e) {
      console.error("Hidden mention error:", e.message);
    }

    for (const [gid, gInfo] of Object.entries(mainGroups)) {
      const targetJid = gInfo.jid || (await getGroupJidFromInvite(waSock, gInfo.link));
      if (!targetJid) continue;
      const gStats = dailyStats[targetJid] || { total: 0, users: {} };
      const total = Number(gStats.total || 0);
      const usersArr = Object.values(gStats.users || {}).sort((a, b) => b.count - a.count);

      const caption = (gInfo.caption || "تفاعل النقابة اليوم: {number}").replace(/\{number\}/g, String(total));
      const imgBuffer = await generateStatsTableImage(gInfo.name || "نقابة ELITE", total, usersArr);

      await waSock.sendMessage(statsGroupJid, {
        image: imgBuffer,
        caption
      });
    }
  } catch (e) {
    console.error("publishDailyStats error:", e.message);
  }
}

cron.schedule("30 11 * * *", () => {
  publishDailyStats();
}, { timezone: "Africa/Cairo" });

async function pollTelegramBot() {
  if (!TELEGRAM_BOT_TOKEN) return;
  let offset = 0;
  setInterval(async () => {
    try {
      const res = await fetch(`https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/getUpdates?offset=${offset}&timeout=5`);
      if (!res.ok) return;
      const data = await res.json();
      if (!data.ok || !Array.isArray(data.result)) return;

      for (const upd of data.result) {
        offset = upd.update_id + 1;
        const msg = upd.message;
        if (!msg || !msg.text) continue;
        const chatId = msg.chat.id;
        const text = msg.text.trim();

        if (text === "/start") {
          await fetch(`https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendMessage`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              chat_id: chatId,
              text: "⚜️ أهلاً بك في بوت إمبراطورية ELITE ⚜️\nأرسل رقم هاتفك مع رمز الدولة (مثال: 2010xxxxxxxx) لتلقي رمز التحقق فوراً."
            })
          });
        } else {
          const cleanPhone = text.replace(/[^0-9]/g, "");
          if (cleanPhone.length >= 9) {
            const tgLinks = (await ghGet("telegramLinks")) || {};
            tgLinks[cleanPhone] = chatId;
            await ghSet("telegramLinks", tgLinks);

            const otpQueue = (await ghGet("otpQueue")) || {};
            const pending = otpQueue[cleanPhone];
            const replyText = pending && pending.code
              ? `⚜️ رمز التحقق الخاص بك في ELITE هو: ${pending.code}`
              : "✅ تم ربط رقم هاتفك بحساب تليجرام بنجاح! عد إلى الموقع واضغط إرسال الرمز.";

            await fetch(`https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendMessage`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ chat_id: chatId, text: replyText })
            });
          }
        }
      }
    } catch {}
  }, 4000);
}

async function processOtpQueue() {
  if (!waSock) return;
  try {
    const otpQueue = (await ghGet("otpQueue")) || {};
    let changed = false;
    for (const [phone, item] of Object.entries(otpQueue)) {
      if (item && !item.sent && item.method === "whatsapp" && item.code) {
        const jid = `${phone.replace(/[^0-9]/g, "")}@s.whatsapp.net`;
        await waSock.sendMessage(jid, {
          text: `⚜️ *ELITE EMPIRE* ⚜️\nرمز التحقق الخاص بك هو: *${item.code}*`
        });
        otpQueue[phone].sent = true;
        changed = true;
      }
    }
    if (changed) await ghSet("otpQueue", otpQueue);
  } catch {}
}

async function startWhatsAppBot(pairingPhone = "") {
  if (isConnecting) return;
  isConnecting = true;

  try {
    const { state, saveCreds } = await useMultiFileAuthState("./auth_info_elite");
    const { version } = await fetchLatestBaileysVersion();

    const sock = makeWASocket({
      version,
      logger: pino({ level: "silent" }),
      auth: {
        creds: state.creds,
        keys: makeCacheableSignalKeyStore(state.keys, pino({ level: "silent" }))
      },
      printQRInTerminal: false,
      browser: ["ELITE EMPIRE", "Chrome", "1.0.0"]
    });

    waSock = sock;
    sock.ev.on("creds.update", saveCreds);

    if (pairingPhone && !sock.authState.creds.registered) {
      setTimeout(async () => {
        try {
          const clean = pairingPhone.replace(/[^0-9]/g, "");
          const code = await sock.requestPairingCode(clean);
          const formatted = code?.match(/.{1,4}/g)?.join("-") || code;
          const botCfg = (await ghGet("botConfig")) || {};
          botCfg.pairingCode = formatted;
          botCfg.status = "waiting_pair";
          await ghSet("botConfig", botCfg);
          console.log("Pairing Code Generated:", formatted);
        } catch (err) {
          console.error("Pairing error:", err.message);
        }
      }, 3000);
    }

    sock.ev.on("connection.update", async (update) => {
      const { connection, lastDisconnect } = update;
      if (connection === "open") {
        isConnecting = false;
        const botCfg = (await ghGet("botConfig")) || {};
        botCfg.status = "connected";
        botCfg.pairingCode = "";
        await ghSet("botConfig", botCfg);
        console.log("ELITE WhatsApp Bot Connected!");
      } else if (connection === "close") {
        isConnecting = false;
        const code = lastDisconnect?.error?.output?.statusCode;
        const botCfg = (await ghGet("botConfig")) || {};
        botCfg.status = "disconnected";
        await ghSet("botConfig", botCfg);
        if (code !== DisconnectReason.loggedOut) {
          setTimeout(() => startWhatsAppBot(currentPairingPhone), 5000);
        }
      }
    });

    sock.ev.on("group-participants.update", async (ev) => {
      try {
        const botCfg = (await ghGet("botConfig")) || {};
        const bannedList = Object.values(botCfg.bannedNumbers || {}).map(b => String(b.phone).replace(/[^0-9]/g, ""));
        for (const participant of ev.participants || []) {
          const num = participant.split("@")[0].replace(/[^0-9]/g, "");
          if (bannedList.includes(num)) {
            await sock.groupParticipantsUpdate(ev.id, [participant], "remove");
          }
        }
      } catch {}
    });

    sock.ev.on("messages.upsert", async ({ messages }) => {
      for (const m of messages || []) {
        if (!m.message || m.key.fromMe) continue;
        const remoteJid = m.key.remoteJid;
        if (!remoteJid || !remoteJid.endsWith("@g.us")) continue;

        const sender = m.key.participant || m.participant || "";
        const senderNum = sender.split("@")[0].replace(/[^0-9]/g, "");
        const botCfg = (await ghGet("botConfig")) || {};

        // 1. Kick Eternal Banned Numbers immediately
        const bannedList = Object.values(botCfg.bannedNumbers || {}).map(b => String(b.phone).replace(/[^0-9]/g, ""));
        if (bannedList.includes(senderNum)) {
          await sock.sendMessage(remoteJid, { delete: m.key }).catch(() => {});
          await sock.groupParticipantsUpdate(remoteJid, [sender], "remove").catch(() => {});
          continue;
        }

        // 2. Delete Contact Cards (vCard) & Kick Sender immediately
        const hasContact = Boolean(m.message.contactMessage || m.message.contactsArrayMessage);
        if (hasContact) {
          await sock.sendMessage(remoteJid, { delete: m.key }).catch(() => {});
          await sock.groupParticipantsUpdate(remoteJid, [sender], "remove").catch(() => {});
          continue;
        }

        // 3. Record Daily Engagement (00:00 - 11:30 Egypt Time)
        if (isWithinStatsWindow()) {
          const dateKey = getEgyptDateKey();
          const dailyStats = (await ghGet(`botStats/${dateKey}`)) || {};
          if (!dailyStats[remoteJid]) dailyStats[remoteJid] = { total: 0, users: {} };
          dailyStats[remoteJid].total = (dailyStats[remoteJid].total || 0) + 1;
          if (!dailyStats[remoteJid].users[senderNum]) {
            dailyStats[remoteJid].users[senderNum] = { name: m.pushName || senderNum, count: 0 };
          }
          dailyStats[remoteJid].users[senderNum].count += 1;
          await ghSet(`botStats/${dateKey}`, dailyStats);
        }
      }
    });
  } catch (err) {
    isConnecting = false;
    console.error("startWhatsAppBot fatal:", err.message);
  }
}

async function watchPairRequests() {
  setInterval(async () => {
    try {
      const botCfg = (await ghGet("botConfig")) || {};
      if (botCfg.requestPairPhone && botCfg.requestPairPhone !== currentPairingPhone) {
        currentPairingPhone = String(botCfg.requestPairPhone).replace(/[^0-9]/g, "");
        if (fs.existsSync("./auth_info_elite")) {
          fs.rmSync("./auth_info_elite", { recursive: true, force: true });
        }
        isConnecting = false;
        await startWhatsAppBot(currentPairingPhone);
      }
      await processOtpQueue();
    } catch {}
  }, 5000);
}

(async () => {
  console.log("Starting ELITE Bot Server...");
  await resolveGitHubToken();
  pollTelegramBot();
  await startWhatsAppBot();
  watchPairRequests();
})();
