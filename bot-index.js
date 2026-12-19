const {
  default: makeWASocket,
  DisconnectReason,
  fetchLatestBaileysVersion,
  useMultiFileAuthState,
  makeCacheableSignalKeyStore
} = require('@whiskeysockets/baileys');
const pino = require('pino');
const cron = require('node-cron');
const fs = require('fs');
const path = require('path');

const DB_URL = "https://zenon90-20be5-default-rtdb.firebaseio.com";
const AUTH_DIR = path.join(__dirname, 'elite_auth_session');
const logger = pino({ level: 'silent' });

let sock = null;
let isStarting = false;
let pairingRequested = false;

// ذاكرة سريعة للحماية والقوائم
let cachedPermaBans = {};
let cachedMainGroups = {};
let cachedPublishGroup = '';

// دوال التعامل المباشر والسريع مع Firebase
async function fbGet(node) {
  try {
    const res = await fetch(`${DB_URL}/${node}.json?t=${Date.now()}`);
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

async function fbSet(node, data) {
  try {
    await fetch(`${DB_URL}/${node}.json`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
  } catch {}
}

async function fbDelete(node) {
  try {
    await fetch(`${DB_URL}/${node}.json`, { method: 'DELETE' });
  } catch {}
}

function getCairoTime() {
  return new Date(new Date().toLocaleString("en-US", { timeZone: "Africa/Cairo" }));
}

function formatDateKey(dateObj) {
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, '0');
  const d = String(dateObj.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function unwrapMessage(m) {
  if (!m) return null;
  if (m.ephemeralMessage) return unwrapMessage(m.ephemeralMessage.message);
  if (m.viewOnceMessage) return unwrapMessage(m.viewOnceMessage.message);
  if (m.viewOnceMessageV2) return unwrapMessage(m.viewOnceMessageV2.message);
  if (m.viewOnceMessageV2Extension) return unwrapMessage(m.viewOnceMessageV2Extension.message);
  if (m.documentWithCaptionMessage) return unwrapMessage(m.documentWithCaptionMessage.message);
  return m;
}

function extractText(m) {
  if (!m) return '';
  return (
    m.conversation ||
    m.extendedTextMessage?.text ||
    m.imageMessage?.caption ||
    m.videoMessage?.caption ||
    m.documentMessage?.caption ||
    ''
  ).trim();
}

function hasContactPayload(m) {
  if (!m) return false;
  if (m.contactMessage || m.contactsArrayMessage) return true;
  if (m.documentMessage) {
    const mime = (m.documentMessage.mimetype || '').toLowerCase();
    const fname = (m.documentMessage.fileName || '').toLowerCase();
    if (mime.includes('vcard') || fname.endsWith('.vcf')) return true;
  }
  const txt = extractText(m);
  if (txt.includes('BEGIN:VCARD') && txt.includes('END:VCARD')) return true;
  return false;
}

function normalizePhone(raw) {
  let digits = String(raw || '').replace(/\D/g, '');
  if (digits.startsWith('00')) digits = digits.slice(2);
  if (digits.startsWith('01') && digits.length === 11) digits = '2' + digits;
  return digits;
}

// توليد صورة جدول الحسب اليومي
async function generateStatsImage(groupName, rows) {
  const { Jimp } = require('jimp');
  const width = 760;
  const rowH = 44;
  const headerH = 120;
  const height = Math.max(260, headerH + (rows.length * rowH) + 40);
  const img = new Jimp({ width, height, color: 0x090512ff });

  // إطار ذهبي خارجي
  for (let x = 10; x < width - 10; x++) {
    for (let t = 0; t < 4; t++) {
      img.setPixelColor(0xffd700ff, x, 10 + t);
      img.setPixelColor(0xffd700ff, x, height - 14 + t);
    }
  }
  for (let y = 10; y < height - 10; y++) {
    for (let t = 0; t < 4; t++) {
      img.setPixelColor(0xffd700ff, 10 + t, y);
      img.setPixelColor(0xffd700ff, width - 14 + t, y);
    }
  }

  // شريط رأس الجدول
  for (let y = 72; y < 112; y++) {
    for (let x = 28; x < width - 28; x++) {
      img.setPixelColor(0x3a0ca3ff, x, y);
    }
  }

  try {
    const jimpMod = require('jimp');
    const fontLoader = jimpMod.loadFont || Jimp.loadFont;
    const fontPath = jimpMod.FONT_SANS_32_WHITE || path.join(path.dirname(require.resolve('jimp')), '../fonts/open-sans/open-sans-32-white/open-sans-32-white.fnt');
    if (fontLoader && fs.existsSync(fontPath)) {
      const font = await fontLoader(fontPath);
      img.print({ font, x: 40, y: 24, text: `ELITE STATS - ${groupName}` });
      img.print({ font, x: 45, y: 76, text: `PHONE / JID` });
      img.print({ font, x: 520, y: 76, text: `COUNT` });
      rows.forEach((r, idx) => {
        const yPos = headerH + 8 + (idx * rowH);
        img.print({ font, x: 45, y: yPos, text: String(r.id) });
        img.print({ font, x: 540, y: yPos, text: String(r.count) });
      });
    }
  } catch {}

  return await img.getBuffer('image/png');
}

// تحديث الذاكرة المؤقتة لقائمة المؤبدات والجروبات كل 8 ثوانٍ
setInterval(async () => {
  const bans = await fbGet('permaBans');
  if (bans && typeof bans === 'object') cachedPermaBans = bans;

  const cfg = await fbGet('botConfig');
  if (cfg && typeof cfg === 'object') {
    cachedMainGroups = cfg.mainGroups || {};
    cachedPublishGroup = cfg.statsPublishGroup || '';
  }
}, 8000);

// نبض استمرارية الاتصال وإعادة التشغيل التلقائي
setInterval(async () => {
  await fbSet('botControl/lastHeartbeat', Date.now());
  if (!sock && !isStarting) {
    startEliteBot();
  }
}, 20000);

// مراقبة طلبات كود الربط (8 رموز) وإعادة الضبط وطابور رموز التحقق (OTP)
setInterval(async () => {
  if (!sock) return;

  // 1. التحقق من طلب إعادة ضبط الجلسة
  const resetReq = await fbGet('botControl/resetSession');
  if (resetReq) {
    await fbDelete('botControl/resetSession');
    await fbDelete('botControl/pairingCode');
    await fbDelete('botControl/pairPhone');
    try { fs.rmSync(AUTH_DIR, { recursive: true, force: true }); } catch {}
    pairingRequested = false;
    try { sock.end(); } catch {}
    sock = null;
    setTimeout(startEliteBot, 1500);
    return;
  }

  // 2. طلب كود ربط مكون من 8 رموز
  const pairPhone = await fbGet('botControl/pairPhone');
  if (pairPhone && !sock.authState.creds.registered && !pairingRequested) {
    pairingRequested = true;
    try {
      const cleanPhone = normalizePhone(pairPhone);
      const code = await sock.requestPairingCode(cleanPhone);
      await fbSet('botControl/pairingCode', code);
    } catch (err) {
      await fbSet('botControl/error', String(err?.message || err));
      pairingRequested = false;
    }
  }

  // 3. إرسال رموز التحقق (OTP) عبر واتساب
  if (sock.user) {
    const queue = await fbGet('verificationQueue');
    if (queue && typeof queue === 'object') {
      for (const [key, item] of Object.entries(queue)) {
        if (!item || !item.phone || !item.code) {
          await fbDelete(`verificationQueue/${key}`);
          continue;
        }
        const phoneDigits = normalizePhone(item.phone);
        const otpText = `⚜️ *مملكة إيليت - ELITE EMPIRE* ⚜️\n\nرمز التحقق الخاص بك هو:\n*${item.code}*\n\nيرجى عدم مشاركة الرمز مع أي شخص.`;
        let sent = false;

        // المحاولة الأولى: الفحص عبر onWhatsApp للحصول على الـ JID المعتمد
        try {
          const check = await sock.onWhatsApp(phoneDigits);
          if (Array.isArray(check) && check[0]?.exists && check[0]?.jid) {
            await sock.sendMessage(check[0].jid, { text: otpText });
            sent = true;
          }
        } catch {}

        // المحاولة الثانية: الإرسال المباشر بصيغة @s.whatsapp.net
        if (!sent) {
          try {
            await sock.sendMessage(`${phoneDigits}@s.whatsapp.net`, { text: otpText });
            sent = true;
          } catch (err) {
            await fbSet('botControl/lastOtpError', String(err?.message || err));
          }
        }

        // حذف الطلب من الطابور بعد الإرسال أو إذا مر عليه أكثر من 3 دقائق
        if (sent || (item.timestamp && Date.now() - item.timestamp > 180000)) {
          await fbDelete(`verificationQueue/${key}`);
        }
      }
    }
  }
}, 2500);

// جدولة نشر الحسب اليومي الساعة 11:30 صباحاً بتوقيت مصر (يجمع من 00:00 إلى 11:30)
cron.schedule('30 11 * * *', async () => {
  if (!sock || !sock.user) return;
  const cairoNow = getCairoTime();
  const dateKey = formatDateKey(cairoNow);

  const cfg = await fbGet('botConfig');
  const publishJid = cfg?.statsPublishGroup || cachedPublishGroup;
  const mainGroups = cfg?.mainGroups || cachedMainGroups || {};
  if (!publishJid) return;

  for (const [groupJid, gInfo] of Object.entries(mainGroups)) {
    const dayData = (await fbGet(`dailyStats/${dateKey}/${groupJid.replace(/[^a-zA-Z0-9_-]/g, '_')}`)) || {};
    let totalCount = 0;
    const rows = Object.entries(dayData)
      .map(([id, count]) => {
        const c = Number(count) || 0;
        totalCount += c;
        return { id, count: c };
      })
      .sort((a, b) => b.count - a.count);

    const imgBuf = await generateStatsImage(gInfo.name || groupJid, rows);
    const msgTemplate = gInfo.message || '⚜️ حسبة تفاعل اليوم: {number}';
    const caption = msgTemplate.replace(/\{number\}/g, String(totalCount));

    try {
      await sock.sendMessage(publishJid, { image: imgBuf, caption });
    } catch {}
  }
}, { timezone: "Africa/Cairo" });

async function startEliteBot() {
  if (isStarting) return;
  isStarting = true;
  console.log('🚀 Starting ELITE BOT...');

  try {
    const { state, saveCreds } = await useMultiFileAuthState(AUTH_DIR);
    const { version } = await fetchLatestBaileysVersion();

    sock = makeWASocket({
      version,
      logger,
      auth: {
        creds: state.creds,
        keys: makeCacheableSignalKeyStore(state.keys, logger)
      },
      browser: ["Ubuntu", "Chrome", "20.0.04"],
      printQRInTerminal: false,
      markOnlineOnConnect: true,
      syncFullHistory: false,
      connectTimeoutMs: 60000,
      defaultQueryTimeoutMs: 60000,
      keepAliveIntervalMs: 25000
    });

    sock.ev.on('creds.update', saveCreds);

    sock.ev.on('connection.update', async (update) => {
      const { connection, lastDisconnect } = update;
      if (connection === 'open') {
        pairingRequested = false;
        console.log('⚜️ ELITE BOT CONNECTED ⚜️');
        await fbSet('botControl/connected', true);
        await fbDelete('botControl/pairingCode');
        await fbDelete('botControl/error');
      } else if (connection === 'close') {
        await fbSet('botControl/connected', false);
        const statusCode = lastDisconnect?.error?.output?.statusCode;
        sock = null;
        isStarting = false;
        if (statusCode !== DisconnectReason.loggedOut) {
          setTimeout(startEliteBot, 3000);
        } else {
          try { fs.rmSync(AUTH_DIR, { recursive: true, force: true }); } catch {}
          setTimeout(startEliteBot, 3000);
        }
      }
    });

    // كشف وطرد المؤبدات فور دخولهم الجروب
    sock.ev.on('group-participants.update', async ({ id, participants, action }) => {
      if (action === 'add' && Array.isArray(participants)) {
        for (const p of participants) {
          const rawId = typeof p === 'string' ? p : (p?.id || '');
          const phoneOnly = rawId.split('@')[0];
          const safeKey = rawId.replace(/[^a-zA-Z0-9_-]/g, '_');
          if (cachedPermaBans[rawId] || cachedPermaBans[phoneOnly] || cachedPermaBans[safeKey]) {
            try {
              await sock.groupParticipantsUpdate(id, [rawId], 'remove');
            } catch {}
          }
        }
      }
    });

    // استقبال الرسائل في الجروبات والخاص
    sock.ev.on('messages.upsert', async ({ messages }) => {
      for (const rawMsg of messages) {
        try {
          if (!rawMsg.message) continue;
          const chatId = rawMsg.key.remoteJid;
          if (!chatId || chatId === 'status@broadcast') continue;

          const msg = unwrapMessage(rawMsg.message);
          if (!msg) continue;

          const isGroup = chatId.endsWith('@g.us');
          const senderJid = isGroup ? (rawMsg.key.participant || rawMsg.key.remoteJid) : chatId;
          const text = extractText(msg);

          // 1. حماية الجروبات من جهات الاتصال في أقل من ثانية (حذف + قفل + طرد + فتح)
          if (isGroup && !rawMsg.key.fromMe && hasContactPayload(msg)) {
            await Promise.allSettled([
              sock.sendMessage(chatId, { delete: rawMsg.key }),
              sock.groupSettingUpdate(chatId, 'announcement')
            ]);
            await sock.groupParticipantsUpdate(chatId, [senderJid], 'remove').catch(() => {});
            await sock.groupSettingUpdate(chatId, 'not_announcement').catch(() => {});
            continue;
          }

          // 2. أمر .بوت للتأكد من أن البوت يعمل
          if (text === '.بوت') {
            await sock.sendMessage(chatId, { text: 'زنيتسو عمكم' }, { quoted: rawMsg });
            continue;
          }

          // 3. أمر هلو في الخاص لإحضار JID المستخدم الذي تتحدث معه
          if (!isGroup && (text === 'هلو' || text.startsWith('هلو '))) {
            const targetUserJid = rawMsg.key.remoteJidAlt || chatId;
            await sock.sendMessage(chatId, { text: `⚜️ JID المستخدم:
${targetUserJid}` }, { quoted: rawMsg });
            continue;
          }

          // 4. أوامر هلو في الجروبات
          if (isGroup) {
            if (text === 'هلو جروب') {
              await sock.sendMessage(chatId, { text: `⚜️ JID الجروب:
${chatId}` }, { quoted: rawMsg });
              continue;
            }

            if (text === 'هلو' || text.startsWith('هلو ')) {
              const ctxInfo = msg.extendedTextMessage?.contextInfo;
              const mentioned = ctxInfo?.mentionedJid?.[0];
              const quotedParticipant = ctxInfo?.participant;
              const query = text.replace(/^هلو\s*/, '').trim();

              let foundJid = mentioned || quotedParticipant || '';

              if (!foundJid && query) {
                const meta = await sock.groupMetadata(chatId).catch(() => null);
                const participants = meta?.participants || [];
                const cleanQ = normalizePhone(query);
                const lowerQ = query.toLowerCase();

                const matched = participants.find(p => {
                  const pId = p.id || '';
                  const pPhone = pId.split('@')[0];
                  const pName = (p.notify || p.name || '').toLowerCase();
                  return (cleanQ && pPhone.includes(cleanQ)) || (lowerQ && pName.includes(lowerQ));
                });

                if (matched) foundJid = matched.id;
                else if (cleanQ.length >= 8) foundJid = `${cleanQ}@s.whatsapp.net`;
              }

              if (foundJid) {
                await sock.sendMessage(chatId, { text: `⚜️ JID العضو:
${foundJid}` }, { quoted: rawMsg });
              }
              continue;
            }

            // 5. تسجيل التفاعل اليومي للجروبات الأساسية من الساعة 00:00 حتى 11:30 بتوقيت مصر
            if (!rawMsg.key.fromMe && cachedMainGroups[chatId]) {
              const cairoNow = getCairoTime();
              const h = cairoNow.getHours();
              const m = cairoNow.getMinutes();
              if (h < 11 || (h === 11 && m <= 30)) {
                const dateKey = formatDateKey(cairoNow);
                const safeGroup = chatId.replace(/[^a-zA-Z0-9_-]/g, '_');
                const senderClean = senderJid.split('@')[0];
                const cur = (await fbGet(`dailyStats/${dateKey}/${safeGroup}/${senderClean}`)) || 0;
                await fbSet(`dailyStats/${dateKey}/${safeGroup}/${senderClean}`, Number(cur) + 1);
              }
            }
          }
        } catch {}
      }
    });
  } catch (err) {
    console.error('Start error:', err);
  } finally {
    isStarting = false;
  }
}

process.on('uncaughtException', (err) => console.error('Uncaught:', err?.message || err));
process.on('unhandledRejection', (err) => console.error('Unhandled:', err?.message || err));

startEliteBot();
