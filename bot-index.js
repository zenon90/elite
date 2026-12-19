const { default: makeWASocket, DisconnectReason, fetchLatestBaileysVersion, BufferJSON, initAuthCreds, Browsers, makeCacheableSignalKeyStore } = require('@whiskeysockets/baileys');
const pino = require('pino');
const cron = require('node-cron');
const { Jimp, loadFont } = require('jimp');
const { SANS_32_WHITE, SANS_16_WHITE } = require('jimp/fonts');

process.on('uncaughtException', (err) => {
  console.error('⚠️ Uncaught Exception:', err?.message || err);
});
process.on('unhandledRejection', (reason) => {
  console.error('⚠️ Unhandled Rejection:', reason?.message || reason);
});

const DB_URL = "https://zenon90-20be5-default-rtdb.firebaseio.com";
const silentLogger = pino({ level: 'silent' });

async function dbGet(path) {
  try {
    const res = await fetch(`${DB_URL}/${path}.json`);
    if (!res.ok) return null;
    return await res.json();
  } catch (e) {
    return null;
  }
}

async function dbSet(path, data) {
  try {
    await fetch(`${DB_URL}/${path}.json`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
  } catch (e) {}
}

async function dbDelete(path) {
  try {
    await fetch(`${DB_URL}/${path}.json`, { method: 'DELETE' });
  } catch (e) {}
}

// ذاكرة مؤقتة فائقة السرعة للإعدادات والمؤبدات
let cachedPermaBans = {};
let cachedBotConfig = {};
let cachedMainGroupJids = new Set();

async function refreshMemoryCache() {
  const [bans, cfg] = await Promise.all([
    dbGet('permaBans'),
    dbGet('botConfig')
  ]);
  if (bans && typeof bans === 'object') cachedPermaBans = bans;
  if (cfg && typeof cfg === 'object') {
    cachedBotConfig = cfg;
    const newSet = new Set();
    if (cfg.mainGroups) {
      Object.entries(cfg.mainGroups).forEach(([k, g]) => {
        const gJid = (g.jid || k.replace('_g_us', '@g.us')).trim();
        if (gJid) newSet.add(gJid);
      });
    }
    cachedMainGroupJids = newSet;
  }
}
refreshMemoryCache();
setInterval(refreshMemoryCache, 8000);

// تخزين الجلسة ومفاتيح Signal في الذاكرة + Firebase لمنع تلف عداد الرسائل (MessageCounterError)
async function useFirebaseAuthState() {
  const memoryStore = new Map();
  const existingSession = (await dbGet('botSession')) || {};
  for (const [k, v] of Object.entries(existingSession)) {
    if (v) memoryStore.set(k, v);
  }

  let writeTimer = null;
  const pendingWrites = new Map();
  const pendingDeletes = new Set();

  const flushToFirebase = async () => {
    const writes = Array.from(pendingWrites.entries());
    const deletes = Array.from(pendingDeletes.values());
    pendingWrites.clear();
    pendingDeletes.clear();

    for (const [safeId, jsonStr] of writes) {
      await dbSet(`botSession/${safeId}`, jsonStr);
    }
    for (const safeId of deletes) {
      await dbDelete(`botSession/${safeId}`);
    }
  };

  const scheduleFlush = () => {
    if (writeTimer) clearTimeout(writeTimer);
    writeTimer = setTimeout(flushToFirebase, 600);
  };

  const toSafeId = (id) => id.replace(/[.#$\[\]/]/g, '_');

  const writeData = (data, id) => {
    const safeId = toSafeId(id);
    const serialized = JSON.stringify(data, BufferJSON.replacer);
    memoryStore.set(safeId, serialized);
    pendingDeletes.delete(safeId);
    pendingWrites.set(safeId, serialized);
    scheduleFlush();
  };

  const readData = (id) => {
    const safeId = toSafeId(id);
    const raw = memoryStore.get(safeId);
    return raw ? JSON.parse(raw, BufferJSON.reviver) : null;
  };

  const removeData = (id) => {
    const safeId = toSafeId(id);
    memoryStore.delete(safeId);
    pendingWrites.delete(safeId);
    pendingDeletes.add(safeId);
    scheduleFlush();
  };

  const creds = readData('creds') || initAuthCreds();
  return {
    state: {
      creds,
      keys: makeCacheableSignalKeyStore({
        get: async (type, ids) => {
          const data = {};
          for (const id of ids) {
            const value = readData(`${type}-${id}`);
            if (value) data[id] = value;
          }
          return data;
        },
        set: async (data) => {
          for (const category in data) {
            for (const id in data[category]) {
              const value = data[category][id];
              const key = `${category}-${id}`;
              value ? writeData(value, key) : removeData(key);
            }
          }
        }
      }, silentLogger)
    },
    saveCreds: () => writeData(creds, 'creds')
  };
}

async function generateActivityImage(groupName, statsArray) {
  const rowHeight = 46;
  const headerHeight = 120;
  const width = 760;
  const height = Math.max(240, headerHeight + (statsArray.length * rowHeight) + 50);

  const image = new Jimp({ width, height, color: 0x090512ff });
  const fontTitle = await loadFont(SANS_32_WHITE);
  const fontRow = await loadFont(SANS_16_WHITE);

  for (let x = 15; x < width - 15; x++) {
    for (let t = 0; t < 4; t++) {
      image.setPixelColor(0xffd700ff, x, 15 + t);
      image.setPixelColor(0xffd700ff, x, height - 19 + t);
    }
  }

  for (let y = 72; y < 112; y++) {
    for (let x = 25; x < width - 25; x++) {
      image.setPixelColor(0x6a0dadff, x, y);
    }
  }

  image.print({ font: fontTitle, x: 30, y: 26, text: `ELITE STATS - ${groupName}` });
  image.print({ font: fontRow, x: 60, y: 83, text: 'PHONE / JID' });
  image.print({ font: fontRow, x: 520, y: 83, text: 'DAILY MESSAGES' });

  if (!statsArray.length) {
    image.print({ font: fontRow, x: 250, y: 145, text: 'No activity recorded today.' });
  } else {
    statsArray.forEach((item, index) => {
      const y = headerHeight + (index * rowHeight);
      const rowBg = index % 2 === 0 ? 0x160d26ff : 0x10091cff;
      for (let ry = y; ry < y + rowHeight - 4; ry++) {
        for (let rx = 25; rx < width - 25; rx++) {
          image.setPixelColor(rowBg, rx, ry);
        }
      }
      image.print({ font: fontRow, x: 60, y: y + 12, text: item.phone });
      image.print({ font: fontRow, x: 550, y: y + 12, text: String(item.count) });
    });
  }

  return await image.getBuffer("image/png");
}

function unwrapMessage(msgContent) {
  if (!msgContent) return null;
  if (msgContent.ephemeralMessage) return unwrapMessage(msgContent.ephemeralMessage.message);
  if (msgContent.viewOnceMessage) return unwrapMessage(msgContent.viewOnceMessage.message);
  if (msgContent.viewOnceMessageV2) return unwrapMessage(msgContent.viewOnceMessageV2.message);
  if (msgContent.viewOnceMessageV2Extension) return unwrapMessage(msgContent.viewOnceMessageV2Extension.message);
  if (msgContent.documentWithCaptionMessage) return unwrapMessage(msgContent.documentWithCaptionMessage.message);
  return msgContent;
}

function containsContactCard(rawMsg) {
  const m = unwrapMessage(rawMsg);
  if (!m) return false;
  if (m.contactMessage || m.contactsArrayMessage) return true;
  const rawStr = JSON.stringify(m);
  if (rawStr.includes('"contactMessage"') || rawStr.includes('"contactsArrayMessage"') || rawStr.includes('BEGIN:VCARD')) {
    return true;
  }
  return false;
}

function isParticipantPermaBanned(participantJid) {
  if (!cachedPermaBans || !participantJid) return false;
  const cleanPhone = participantJid.split('@')[0].split(':')[0];
  for (const [key, val] of Object.entries(cachedPermaBans)) {
    const target = typeof val === 'object' ? (val.target || key) : key;
    const cleanTarget = target.split('@')[0].split(':')[0];
    if (
      target === participantJid ||
      cleanTarget === cleanPhone ||
      key.replace(/_/g, '.') === participantJid
    ) {
      return true;
    }
  }
  return false;
}

let currentSock = null;
let isSocketOpen = false;
let lastPairTimestamp = 0;

setInterval(() => {
  if (isSocketOpen && currentSock?.user) {
    dbSet('botControl/heartbeat', Date.now());
  }
}, 15000);

// إرسال رموز التحقق عبر واتساب (عبر جروب مشترك أو إرسال مباشر محمي)
const processingOtps = new Set();
setInterval(async () => {
  if (!isSocketOpen || !currentSock?.user) return;
  const queue = await dbGet('verificationQueue');
  if (!queue || typeof queue !== 'object') return;

  for (const [id, req] of Object.entries(queue)) {
    if (!req || !req.phone || !req.code || processingOtps.has(id)) continue;

    if (req.timestamp && (Date.now() - req.timestamp) > 5 * 60 * 1000) {
      await dbDelete(`verificationQueue/${id}`);
      continue;
    }

    processingOtps.add(id);
    try {
      let cleanPhone = String(req.phone).replace(/\D/g, '');
      if (cleanPhone.startsWith('00')) cleanPhone = cleanPhone.slice(2);
      if (cleanPhone.startsWith('01') && cleanPhone.length === 11) cleanPhone = '2' + cleanPhone;

      const otpText = `⚜️ *مملكة إيليت - ELITE EMPIRE* ⚜️\n\nرمز التحقق الخاص بك هو:\n*${req.code}*\n\nيرجى عدم مشاركة الرمز مع أي شخص.`;

      // البحث عن JID أو LID الخاص بالرقم في الجروبات المشتركة مع البوت لتجاوز قيود usync bad-request
      let targetJid = `${cleanPhone}@s.whatsapp.net`;
      try {
        const groups = await currentSock.groupFetchAllParticipating();
        for (const meta of Object.values(groups)) {
          const match = meta.participants.find(p =>
            p.id.startsWith(cleanPhone) || (p.phoneNumber && p.phoneNumber.includes(cleanPhone))
          );
          if (match) {
            targetJid = match.id;
            break;
          }
        }
      } catch (e) {}

      await currentSock.sendMessage(targetJid, { text: otpText });
      console.log(`✅ OTP ${req.code} sent to ${targetJid}`);
      await dbDelete(`verificationQueue/${id}`);
    } catch (err) {
      console.error(`❌ OTP send failed for ${req.phone}:`, err?.message || err);
      await dbDelete(`verificationQueue/${id}`);
    } finally {
      processingOtps.delete(id);
    }
  }
}, 2000);

// فحص دوري للمؤبدات
setInterval(async () => {
  if (!isSocketOpen || !currentSock?.user) return;
  try {
    const groups = await currentSock.groupFetchAllParticipating();
    for (const [groupJid, meta] of Object.entries(groups)) {
      for (const p of meta.participants) {
        if (isParticipantPermaBanned(p.id)) {
          await currentSock.groupParticipantsUpdate(groupJid, [p.id], 'remove').catch(() => {});
        }
      }
    }
  } catch (e) {}
}, 20000);

// جدولة نشر الحسب اليومي الساعة 11:30 صباحاً بتوقيت مصر
cron.schedule('30 11 * * *', async () => {
  if (!isSocketOpen || !currentSock?.user) return;
  const cairoTime = new Date(new Date().toLocaleString("en-US", { timeZone: "Africa/Cairo" }));
  const dateKey = cairoTime.toISOString().split('T')[0];

  const config = await dbGet('botConfig');
  if (!config || !config.statsPublishGroup || !config.mainGroups) return;

  const targetPublishGroup = config.statsPublishGroup.trim();

  for (const [safeKey, groupData] of Object.entries(config.mainGroups)) {
    const groupJid = (groupData.jid || safeKey.replace('_g_us', '@g.us')).trim();
    const dbGroupKey = groupJid.replace(/[.@]/g, '_');
    const statsObj = (await dbGet(`dailyStats/${dateKey}/${dbGroupKey}`)) || {};

    let totalGroupMsgs = 0;
    const statsArray = Object.entries(statsObj)
      .map(([phone, count]) => {
        totalGroupMsgs += count;
        return { phone: `+${phone}`, count };
      })
      .sort((a, b) => b.count - a.count);

    const imageBuffer = await generateActivityImage(groupData.name || 'ELITE GROUP', statsArray);
    const captionTemplate = groupData.message || '⚜️ إجمالي تفاعل اليوم: {number}';
    const finalCaption = captionTemplate.replace('{number}', totalGroupMsgs.toString());

    await currentSock.sendMessage(targetPublishGroup, {
      image: imageBuffer,
      caption: finalCaption
    }).catch(() => {});
  }
}, { timezone: "Africa/Cairo" });

async function startEliteBot() {
  try {
    await dbSet('botControl/status', 'جاري تهيئة الاتصال...');
    const { state, saveCreds } = await useFirebaseAuthState();
    const { version } = await fetchLatestBaileysVersion();

    const sock = makeWASocket({
      version,
      logger: silentLogger,
      auth: state,
      printQRInTerminal: false,
      browser: Browsers.ubuntu('Chrome'),
      connectTimeoutMs: 60000,
      defaultQueryTimeoutMs: 60000,
      keepAliveIntervalMs: 15000,
      syncFullHistory: false,
      markOnlineOnConnect: true,
      getMessage: async () => undefined
    });

    currentSock = sock;
    sock.ev.on('creds.update', saveCreds);

    const pairChecker = setInterval(async () => {
      if (currentSock !== sock) {
        clearInterval(pairChecker);
        return;
      }
      try {
        const req = await dbGet('botControl/pairRequest');
        if (req && req.phone && req.requestedAt && req.requestedAt > lastPairTimestamp) {
          if (!sock.authState.creds.registered) {
            lastPairTimestamp = req.requestedAt;
            const cleanNum = req.phone.replace(/\D/g, '');
            await dbSet('botControl/status', `جاري طلب كود الربط للرقم ${cleanNum}...`);
            const code = await sock.requestPairingCode(cleanNum);
            const formattedCode = code?.match(/.{1,4}/g)?.join('-') || code;
            await dbSet('botControl/pairingCode', formattedCode);
            await dbSet('botControl/status', 'تم إصدار كود الربط ✓ أدخله في واتساب');
          } else {
            lastPairTimestamp = req.requestedAt;
            await dbSet('botControl/status', 'البوت متصل ومسجل بالفعل!');
          }
        }
      } catch (err) {
        await dbSet('botControl/status', `خطأ في طلب الكود: ${err.message}`);
      }
    }, 2500);

    const handledMessageIds = new Set();

    sock.ev.on('messages.upsert', ({ messages }) => {
      for (const msg of messages) {
        const msgId = msg.key?.id;
        if (msgId) {
          if (handledMessageIds.has(msgId)) continue;
          handledMessageIds.add(msgId);
          if (handledMessageIds.size > 1000) {
            const first = handledMessageIds.values().next().value;
            handledMessageIds.delete(first);
          }
        }
        handleIncomingMessage(sock, msg).catch(() => {});
      }
    });

    async function handleIncomingMessage(sock, msg) {
      if (!msg.message) return;

      const chatId = msg.key.remoteJid;
      if (!chatId || chatId === 'status@broadcast') return;

      const isGroup = chatId.endsWith('@g.us');
      const sender = isGroup ? (msg.key.participant || msg.participant || chatId) : chatId;
      const unwrapped = unwrapMessage(msg.message);
      const textBody = (
        unwrapped?.conversation ||
        unwrapped?.extendedTextMessage?.text ||
        unwrapped?.imageMessage?.caption ||
        unwrapped?.videoMessage?.caption ||
        ''
      ).trim();

      // 1. أمر ".بوت"
      if (textBody === '.بوت') {
        await sock.sendMessage(chatId, { text: 'زنيتسو عمكم' }, { quoted: msg }).catch(() => {});
        return;
      }

      // 2. أمر "هلو" في الخاص
      if (!isGroup && /^هلو$/i.test(textBody)) {
        const peerJid = msg.key.remoteJidAlt || chatId;
        await sock.sendMessage(chatId, {
          text: `⚜️ *JID المستخدم:*\n\n${peerJid}`
        }, { quoted: msg }).catch(() => {});
        return;
      }

      if (!isGroup) return;

      // 3. الحماية الفورية لجهات الاتصال: حذف + إغلاق الجروب -> طرد -> فتح الجروب
      if (!msg.key.fromMe && containsContactCard(msg.message)) {
        await Promise.all([
          sock.sendMessage(chatId, { delete: msg.key }).catch(() => {}),
          sock.groupSettingUpdate(chatId, 'announcement').catch(() => {})
        ]);
        await sock.groupParticipantsUpdate(chatId, [sender], 'remove').catch(() => {});
        await sock.groupSettingUpdate(chatId, 'not_announcement').catch(() => {});
        return;
      }

      // 4. أمر "هلو جروب"
      if (/^هلو\s+جروب$/i.test(textBody)) {
        await sock.sendMessage(chatId, {
          text: `⚜️ *JID الجروب الحالي:*\n\n${chatId}`
        }, { quoted: msg }).catch(() => {});
        return;
      }

      // 5. أمر "هلو" في الجروب
      if (/^هلو(?:\s+|$)/i.test(textBody)) {
        const query = textBody.replace(/^هلو\s*/i, '').trim();
        const contextInfo = unwrapped?.extendedTextMessage?.contextInfo || {};
        const mentioned = contextInfo.mentionedJid || [];
        const quotedParticipant = contextInfo.participant;

        if (mentioned.length > 0) {
          await sock.sendMessage(chatId, { text: `⚜️ *JID المستخدم:*\n${mentioned[0]}` }, { quoted: msg }).catch(() => {});
          return;
        }
        if (quotedParticipant) {
          await sock.sendMessage(chatId, { text: `⚜️ *JID المستخدم:*\n${quotedParticipant}` }, { quoted: msg }).catch(() => {});
          return;
        }
        const digits = query.replace(/\D/g, '');
        if (digits.length >= 7) {
          let cleanDigits = digits;
          if (cleanDigits.startsWith('01') && cleanDigits.length === 11) cleanDigits = '2' + cleanDigits;
          await sock.sendMessage(chatId, { text: `⚜️ *JID المستخدم:*\n${cleanDigits}@s.whatsapp.net` }, { quoted: msg }).catch(() => {});
          return;
        }
        if (query.length > 0) {
          const meta = await sock.groupMetadata(chatId).catch(() => null);
          if (meta) {
            const cleanQuery = query.replace('@', '').toLowerCase();
            const found = meta.participants.find(p =>
              p.id.toLowerCase().includes(cleanQuery) ||
              (p.notify && p.notify.toLowerCase().includes(cleanQuery)) ||
              (p.name && p.name.toLowerCase().includes(cleanQuery))
            );
            if (found) {
              await sock.sendMessage(chatId, { text: `⚜️ *JID العضو:*\n${found.id}` }, { quoted: msg }).catch(() => {});
              return;
            }
          }
          await sock.sendMessage(chatId, { text: `اكتب *هلو* مع منشن @العضو أو رقمه لإحضار الـ JID.` }, { quoted: msg }).catch(() => {});
          return;
        }
      }

      if (msg.key.fromMe) return;

      // 6. فحص المؤبدات
      if (isParticipantPermaBanned(sender)) {
        await sock.groupParticipantsUpdate(chatId, [sender], 'remove').catch(() => {});
        return;
      }

      // 7. تسجيل التفاعل اليومي
      if (cachedMainGroupJids.has(chatId)) {
        const cairoTime = new Date(new Date().toLocaleString("en-US", { timeZone: "Africa/Cairo" }));
        const hours = cairoTime.getHours();
        const minutes = cairoTime.getMinutes();

        if (hours < 11 || (hours === 11 && minutes <= 30)) {
          const dateKey = cairoTime.toISOString().split('T')[0];
          const safeGroupKey = chatId.replace(/[.@]/g, '_');
          const senderId = sender.split('@')[0].split(':')[0];
          const currentCount = (await dbGet(`dailyStats/${dateKey}/${safeGroupKey}/${senderId}`)) || 0;
          await dbSet(`dailyStats/${dateKey}/${safeGroupKey}/${senderId}`, currentCount + 1);
        }
      }
    }

    sock.ev.on('group-participants.update', async ({ id, participants, action }) => {
      if (action === 'add') {
        for (const participant of participants) {
          if (isParticipantPermaBanned(participant)) {
            await sock.groupParticipantsUpdate(id, [participant], 'remove').catch(() => {});
          }
        }
      }
    });

    sock.ev.on('connection.update', async (update) => {
      const { connection, lastDisconnect } = update;
      if (connection === 'open') {
        isSocketOpen = true;
        console.log('⚜️ ELITE BOT CONNECTED ⚜️');
        await dbSet('botControl/status', 'متصل بالواتساب ويعمل بنجاح ✓');
        await dbDelete('botControl/pairingCode');
      } else if (connection === 'close') {
        isSocketOpen = false;
        clearInterval(pairChecker);
        const statusCode = lastDisconnect?.error?.output?.statusCode;
        const shouldReconnect = statusCode !== DisconnectReason.loggedOut;
        await dbSet('botControl/status', shouldReconnect ? 'انقطع الاتصال، جاري إعادة المحاولة تلقائياً...' : 'تم تسجيل الخروج من واتساب');
        if (shouldReconnect) {
          setTimeout(startEliteBot, 2500);
        }
      }
    });
  } catch (err) {
    console.error('Restarting bot after error:', err?.message || err);
    setTimeout(startEliteBot, 3000);
  }
}

startEliteBot();
