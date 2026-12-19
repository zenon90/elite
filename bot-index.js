const { default: makeWASocket, DisconnectReason, fetchLatestBaileysVersion, BufferJSON, initAuthCreds, Browsers } = require('@whiskeysockets/baileys');
const pino = require('pino');
const cron = require('node-cron');
const { Jimp, loadFont } = require('jimp');
const { SANS_32_WHITE, SANS_16_WHITE } = require('jimp/fonts');

const DB_URL = "https://zenon90-20be5-default-rtdb.firebaseio.com";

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

async function useFirebaseAuthState() {
  const writeData = async (data, id) => {
    const safeId = id.replace(/[.#$\[\]/]/g, '_');
    await dbSet(`botSession/${safeId}`, JSON.stringify(data, BufferJSON.replacer));
  };
  const readData = async (id) => {
    const safeId = id.replace(/[.#$\[\]/]/g, '_');
    const raw = await dbGet(`botSession/${safeId}`);
    return raw ? JSON.parse(raw, BufferJSON.reviver) : null;
  };
  const removeData = async (id) => {
    const safeId = id.replace(/[.#$\[\]/]/g, '_');
    await dbDelete(`botSession/${safeId}`);
  };

  const creds = (await readData('creds')) || initAuthCreds();
  return {
    state: {
      creds,
      keys: {
        get: async (type, ids) => {
          const data = {};
          for (const id of ids) {
            const value = await readData(`${type}-${id}`);
            if (value) data[id] = value;
          }
          return data;
        },
        set: async (data) => {
          for (const category in data) {
            for (const id in data[category]) {
              const value = data[category][id];
              const key = `${category}-${id}`;
              value ? await writeData(value, key) : await removeData(key);
            }
          }
        }
      }
    },
    saveCreds: () => writeData(creds, 'creds')
  };
}

// توليد صورة جدول الحسب اليومي باستخدام Jimp v1 المتوافقة مع Baileys
async function generateActivityImage(groupName, statsArray) {
  const rowHeight = 46;
  const headerHeight = 120;
  const width = 760;
  const height = Math.max(240, headerHeight + (statsArray.length * rowHeight) + 50);

  const image = new Jimp({ width, height, color: 0x090512ff });
  const fontTitle = await loadFont(SANS_32_WHITE);
  const fontRow = await loadFont(SANS_16_WHITE);

  // إطار ذهبي علوي وسفلي
  for (let x = 15; x < width - 15; x++) {
    for (let t = 0; t < 4; t++) {
      image.setPixelColor(0xffd700ff, x, 15 + t);
      image.setPixelColor(0xffd700ff, x, height - 19 + t);
    }
  }

  // شريط رأس الجدول البنفسجي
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

function isParticipantPermaBanned(participantJid, permaBansObj) {
  if (!permaBansObj || !participantJid) return false;
  const cleanPhone = participantJid.split('@')[0].split(':')[0];
  const entries = Object.entries(permaBansObj);

  for (const [key, val] of entries) {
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

let lastPairTimestamp = 0;

async function startEliteBot() {
  await dbSet('botControl/status', 'جاري تهيئة الاتصال...');
  const { state, saveCreds } = await useFirebaseAuthState();
  const { version } = await fetchLatestBaileysVersion();

  const sock = makeWASocket({
    version,
    logger: pino({ level: 'silent' }),
    auth: state,
    printQRInTerminal: false,
    browser: Browsers.ubuntu('Chrome'),
    connectTimeoutMs: 60000,
    defaultQueryTimeoutMs: 60000,
    keepAliveIntervalMs: 25000,
    syncFullHistory: false
  });

  sock.ev.on('creds.update', saveCreds);

  setInterval(async () => {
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
          await dbSet('botControl/status', 'البوت متصل ومسجل بالفعل! اضغط إعادة ضبط الجلسة لتغيير الرقم.');
        }
      }
    } catch (err) {
      await dbSet('botControl/status', `خطأ في طلب الكود: ${err.message}`);
    }
  }, 3000);

  setInterval(async () => {
    if (!sock.authState.creds.registered) return;
    const queue = await dbGet('verificationQueue');
    if (!queue) return;
    for (const [id, req] of Object.entries(queue)) {
      if (req && req.phone && req.code) {
        try {
          const jid = `${req.phone.replace(/\D/g, '')}@s.whatsapp.net`;
          await sock.sendMessage(jid, {
            text: `⚜️ *مملكة إيليت - ELITE EMPIRE* ⚜️\n\nرمز التحقق الخاص بك هو:\n*${req.code}*\n\nيرجى عدم مشاركة الرمز مع أي شخص.`
          });
          await dbDelete(`verificationQueue/${id}`);
        } catch (e) {}
      }
    }
  }, 3500);

  setInterval(async () => {
    if (!sock.authState.creds.registered) return;
    try {
      const permaBans = await dbGet('permaBans');
      if (!permaBans) return;
      const groups = await sock.groupFetchAllParticipating();
      for (const [groupJid, meta] of Object.entries(groups)) {
        for (const p of meta.participants) {
          if (isParticipantPermaBanned(p.id, permaBans)) {
            await sock.groupParticipantsUpdate(groupJid, [p.id], 'remove').catch(() => {});
          }
        }
      }
    } catch (e) {}
  }, 30000);

  sock.ev.on('messages.upsert', async ({ messages }) => {
    const msg = messages[0];
    if (!msg.message) return;

    const chatId = msg.key.remoteJid;
    const sender = msg.key.participant || msg.key.remoteJid;
    const textBody = (
      msg.message.conversation ||
      msg.message.extendedTextMessage?.text ||
      msg.message.imageMessage?.caption ||
      msg.message.videoMessage?.caption ||
      ''
    ).trim();

    if (chatId.endsWith('@g.us')) {
      if (textBody === 'هلو جروب') {
        await sock.sendMessage(chatId, {
          text: `⚜️ *JID الجروب الحالي:*\n\n\`${chatId}\``
        }, { quoted: msg });
        return;
      }

      if (textBody.startsWith('هلو ')) {
        const query = textBody.slice(4).trim();
        const mentioned = msg.message.extendedTextMessage?.contextInfo?.mentionedJid || [];
        const quotedParticipant = msg.message.extendedTextMessage?.contextInfo?.participant;

        if (mentioned.length > 0) {
          await sock.sendMessage(chatId, {
            text: `⚜️ *JID المستخدم:*\n\`${mentioned[0]}\``
          }, { quoted: msg });
          return;
        }

        if (quotedParticipant) {
          await sock.sendMessage(chatId, {
            text: `⚜️ *JID المستخدم:*\n\`${quotedParticipant}\``
          }, { quoted: msg });
          return;
        }

        const digits = query.replace(/\D/g, '');
        if (digits.length >= 8) {
          const targetJid = `${digits}@s.whatsapp.net`;
          await sock.sendMessage(chatId, {
            text: `⚜️ *JID الرقم:*\n\`${targetJid}\``
          }, { quoted: msg });
          return;
        }

        try {
          const meta = await sock.groupMetadata(chatId);
          const found = meta.participants.find(p =>
            p.id.toLowerCase().includes(query.toLowerCase()) ||
            (p.notify && p.notify.toLowerCase().includes(query.toLowerCase()))
          );
          if (found) {
            await sock.sendMessage(chatId, {
              text: `⚜️ *JID العضو:*\n\`${found.id}\``
            }, { quoted: msg });
          } else {
            await sock.sendMessage(chatId, {
              text: `لم يتم العثور على عضو مطابق داخل الجروب، جرب عمل منشن له مع كلمة *هلو*.`
            }, { quoted: msg });
          }
        } catch (e) {}
        return;
      }

      if (msg.key.fromMe) return;

      const isContact = msg.message.contactMessage || msg.message.contactsArrayMessage;
      if (isContact) {
        await sock.sendMessage(chatId, { delete: msg.key }).catch(() => {});
        await sock.groupParticipantsUpdate(chatId, [sender], 'remove').catch(() => {});
        return;
      }

      const permaBans = await dbGet('permaBans');
      if (isParticipantPermaBanned(sender, permaBans)) {
        await sock.groupParticipantsUpdate(chatId, [sender], 'remove').catch(() => {});
        return;
      }

      const cairoTime = new Date(new Date().toLocaleString("en-US", { timeZone: "Africa/Cairo" }));
      const hours = cairoTime.getHours();
      const minutes = cairoTime.getMinutes();

      if (hours < 11 || (hours === 11 && minutes <= 30)) {
        const dateKey = cairoTime.toISOString().split('T')[0];
        const safeGroupKey = chatId.replace(/[.@]/g, '_');
        const phoneNum = sender.split('@')[0].split(':')[0];
        const currentCount = (await dbGet(`dailyStats/${dateKey}/${safeGroupKey}/${phoneNum}`)) || 0;
        await dbSet(`dailyStats/${dateKey}/${safeGroupKey}/${phoneNum}`, currentCount + 1);
      }
    }
  });

  sock.ev.on('group-participants.update', async ({ id, participants, action }) => {
    if (action === 'add') {
      const permaBans = await dbGet('permaBans');
      for (const participant of participants) {
        if (isParticipantPermaBanned(participant, permaBans)) {
          await sock.groupParticipantsUpdate(id, [participant], 'remove').catch(() => {});
        }
      }
    }
  });

  cron.schedule('30 11 * * *', async () => {
    const cairoTime = new Date(new Date().toLocaleString("en-US", { timeZone: "Africa/Cairo" }));
    const dateKey = cairoTime.toISOString().split('T')[0];

    const config = await dbGet('botConfig');
    if (!config || !config.statsPublishGroup || !config.mainGroups) return;

    const targetPublishGroup = config.statsPublishGroup;

    for (const [safeKey, groupData] of Object.entries(config.mainGroups)) {
      const groupJid = groupData.jid || safeKey.replace('_g_us', '@g.us');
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

      await sock.sendMessage(targetPublishGroup, {
        image: imageBuffer,
        caption: finalCaption
      });
    }
  }, { timezone: "Africa/Cairo" });

  sock.ev.on('connection.update', async (update) => {
    const { connection, lastDisconnect } = update;
    if (connection === 'open') {
      console.log('⚜️ ELITE BOT CONNECTED ⚜️');
      await dbSet('botControl/status', 'متصل بالواتساب ويعمل بنجاح ✓');
      await dbDelete('botControl/pairingCode');
    } else if (connection === 'close') {
      const statusCode = lastDisconnect?.error?.output?.statusCode;
      const shouldReconnect = statusCode !== DisconnectReason.loggedOut;
      await dbSet('botControl/status', shouldReconnect ? 'انقطع الاتصال، جاري إعادة المحاولة...' : 'تم تسجيل الخروج من واتساب');
      if (shouldReconnect) {
        setTimeout(startEliteBot, 3000);
      }
    }
  });
}

startEliteBot().catch(async (err) => {
  console.error(err);
  await dbSet('botControl/status', `خطأ تشغيل: ${err.message}`);
});
