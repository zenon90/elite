const { default: makeWASocket, useMultiFileAuthState, fetchLatestBaileysVersion, DisconnectReason } = require("@whiskeysockets/baileys");
const pino = require("pino");
const cron = require("node-cron");
const { createCanvas } = require("canvas");
const admin = require("firebase-admin");

admin.initializeApp({
  databaseURL: "https://elite-20b16-default-rtdb.firebaseio.com/"
});
const db = admin.database();

const GITHUB_REPO = "zenon90/elite.storage";

async function getGithubList(filePath) {
  try {
    const tokenSnap = await db.ref("config/githubToken").once("value");
    const token = tokenSnap.val();
    const headers = { "Accept": "application/vnd.github.v3+json" };
    if (token) headers["Authorization"] = `Bearer ${token}`;
    const res = await fetch(`https://api.github.com/repos/${GITHUB_REPO}/contents/${filePath}?t=${Date.now()}`, { headers });
    if (!res.ok) return [];
    const data = await res.json();
    return JSON.parse(Buffer.from(data.content, "base64").toString("utf8"));
  } catch {
    return [];
  }
}

function getCairoDateKey() {
  const cairoNow = new Date(new Date().toLocaleString("en-US", { timeZone: "Africa/Cairo" }));
  return `${cairoNow.getFullYear()}-${String(cairoNow.getMonth() + 1).padStart(2, "0")}-${String(cairoNow.getDate()).padStart(2, "0")}`;
}

function generateActivityTableImage(groupName, rows, totalCount) {
  const rowHeight = 46;
  const headerHeight = 120;
  const width = 720;
  const height = headerHeight + Math.max(rows.length, 1) * rowHeight + 60;

  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = "#080610";
  ctx.fillRect(0, 0, width, height);

  ctx.strokeStyle = "#ffd700";
  ctx.lineWidth = 4;
  ctx.strokeRect(10, 10, width - 20, height - 20);

  ctx.fillStyle = "#ffd700";
  ctx.font = "bold 28px Arial";
  ctx.textAlign = "center";
  ctx.fillText(`⚜️ ELITE EMPIRE - ${groupName} ⚜️`, width / 2, 55);

  ctx.fillStyle = "#1f0d38";
  ctx.fillRect(25, 80, width - 50, 42);
  ctx.fillStyle = "#e08aff";
  ctx.font = "bold 20px Arial";
  ctx.fillText("رقم الهاتف", width * 0.3, 108);
  ctx.fillText("عدد التفاعل", width * 0.75, 108);

  rows.forEach((item, idx) => {
    const y = headerHeight + idx * rowHeight;
    ctx.fillStyle = idx % 2 === 0 ? "#120c1f" : "#0c0814";
    ctx.fillRect(25, y, width - 50, rowHeight);
    ctx.strokeStyle = "rgba(212, 175, 55, 0.25)";
    ctx.strokeRect(25, y, width - 50, rowHeight);

    ctx.fillStyle = "#ffffff";
    ctx.font = "18px Arial";
    ctx.fillText(item.phone, width * 0.3, y + 30);
    ctx.fillStyle = "#ffd700";
    ctx.font = "bold 19px Arial";
    ctx.fillText(String(item.count), width * 0.75, y + 30);
  });

  ctx.fillStyle = "#d4af37";
  ctx.font = "bold 18px Arial";
  ctx.fillText(`المجموع الكلي للتفاعل: ${totalCount}`, width / 2, height - 22);

  return canvas.toBuffer("image/png");
}

async function startBot() {
  const { state, saveCreds } = await useMultiFileAuthState("./auth_session");
  const { version } = await fetchLatestBaileysVersion();

  const sock = makeWASocket({
    version,
    logger: pino({ level: "silent" }),
    auth: state,
    printQRInTerminal: false
  });

  sock.ev.on("creds.update", saveCreds);

  db.ref("bot/pairRequest").on("value", async (snap) => {
    const req = snap.val();
    if (req && req.phone && !sock.authState.creds.registered) {
      try {
        const cleanPhone = req.phone.replace(/[^0-9]/g, "");
        const code = await sock.requestPairingCode(cleanPhone);
        await db.ref("bot/pairCode").set(code);
        await db.ref("bot/pairRequest").remove();
      } catch (err) {
        await db.ref("bot/pairError").set(err.message);
      }
    }
  });

  sock.ev.on("connection.update", async (update) => {
    const { connection, lastDisconnect } = update;
    if (connection === "open") {
      await db.ref("bot/status").set("connected");
    } else if (connection === "close") {
      await db.ref("bot/status").set("disconnected");
      const shouldReconnect = lastDisconnect?.error?.output?.statusCode !== DisconnectReason.loggedOut;
      if (shouldReconnect) startBot();
    }
  });

  db.ref("bot/otpQueue").on("child_added", async (snap) => {
    const item = snap.val();
    if (!item || !item.phone || !item.code) return;
    try {
      const jid = `${item.phone.replace(/[^0-9]/g, "")}@s.whatsapp.net`;
      await sock.sendMessage(jid, {
        text: `⚜️ *ELITE EMPIRE* ⚜️\n\nرمز التحقق الخاص بك هو: *${item.code}*\nلا تشارك هذا الرمز مع أي شخص.`
      });
      await snap.ref.remove();
    } catch (e) {
      console.error("OTP Send Error:", e);
    }
  });

  sock.ev.on("group-participants.update", async (event) => {
    if (event.action === "add") {
      const perpetuals = await getGithubList("perpetuals.json");
      for (const participant of event.participants) {
        const phone = participant.split("@")[0];
        if (perpetuals.includes(phone)) {
          await sock.groupParticipantsUpdate(event.id, [participant], "remove");
        }
      }
    }
  });

  sock.ev.on("messages.upsert", async ({ messages }) => {
    const msg = messages[0];
    if (!msg.message || msg.key.fromMe) return;

    const chatId = msg.key.remoteJid;
    if (!chatId.endsWith("@g.us")) return;

    const senderJid = msg.key.participant || msg.participant;
    const senderPhone = senderJid.split("@")[0];

    const perpetuals = await getGithubList("perpetuals.json");
    if (perpetuals.includes(senderPhone)) {
      await sock.sendMessage(chatId, { delete: msg.key });
      await sock.groupParticipantsUpdate(chatId, [senderJid], "remove");
      return;
    }

    const hasContact = msg.message.contactMessage || msg.message.contactsArrayMessage;
    if (hasContact) {
      await sock.sendMessage(chatId, { delete: msg.key });
      await sock.groupParticipantsUpdate(chatId, [senderJid], "remove");
      return;
    }

    const cairoNow = new Date(new Date().toLocaleString("en-US", { timeZone: "Africa/Cairo" }));
    const hours = cairoNow.getHours();
    const minutes = cairoNow.getMinutes();
    if (hours < 11 || (hours === 11 && minutes <= 30)) {
      const dateKey = getCairoDateKey();
      const userCountRef = db.ref(`bot/stats/${dateKey}/${chatId}/${senderPhone}`);
      await userCountRef.transaction((curr) => (curr || 0) + 1);
    }
  });

  cron.schedule("30 11 * * *", async () => {
    const configSnap = await db.ref("bot/settings").once("value");
    const settings = configSnap.val() || {};
    const mainGroups = settings.mainGroups || [];
    const publishGroup = settings.publishGroup;
    const customMsgTemplate = settings.tallyMessage || "⚜️ حصيلة تفاعل اليوم: {number} ⚜️";

    if (!publishGroup || mainGroups.length === 0) return;

    const dateKey = getCairoDateKey();
    for (const gId of mainGroups) {
      const statsSnap = await db.ref(`bot/stats/${dateKey}/${gId}`).once("value");
      const stats = statsSnap.val() || {};
      let total = 0;
      const rows = Object.entries(stats).map(([phone, count]) => {
        total += count;
        return { phone, count };
      }).sort((a, b) => b.count - a.count);

      let groupName = gId;
      try {
        const meta = await sock.groupMetadata(gId);
        groupName = meta.subject;
      } catch {}

      const imgBuffer = generateActivityTableImage(groupName, rows, total);
      const caption = customMsgTemplate.replace(/\{number\}/g, String(total));

      await sock.sendMessage(publishGroup, {
        image: imgBuffer,
        caption
      });
    }
  }, { timezone: "Africa/Cairo" });
}

startBot();
