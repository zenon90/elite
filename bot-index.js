const { default: makeWASocket, DisconnectReason, fetchLatestBaileysVersion, BufferJSON } = require('@whiskeysockets/baileys');
const admin = require('firebase-admin');
const cron = require('node-cron');
const { createCanvas } = require('canvas');

const serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT || '{}');
admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
  databaseURL: "https://zenon90-20be5-default-rtdb.firebaseio.com"
});
const db = admin.database();

async function useFirebaseAuthState() {
  const writeData = async (data, id) => {
    await db.ref(`botSession/${id}`).set(JSON.stringify(data, BufferJSON.replacer));
  };
  const readData = async (id) => {
    const snap = await db.ref(`botSession/${id}`).once('value');
    return snap.exists() ? JSON.parse(snap.val(), BufferJSON.reviver) : null;
  };
  const removeData = async (id) => {
    await db.ref(`botSession/${id}`).remove();
  };

  const creds = (await readData('creds')) || require('@whiskeysockets/baileys').initAuthCreds();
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

function generateActivityImage(groupName, statsArray) {
  const rowHeight = 45;
  const headerHeight = 110;
  const height = Math.max(250, headerHeight + (statsArray.length * rowHeight) + 40);
  const width = 700;

  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#090512';
  ctx.fillRect(0, 0, width, height);

  ctx.strokeStyle = '#ffd700';
  ctx.lineWidth = 4;
  ctx.strokeRect(10, 10, width - 20, height - 20);

  ctx.fillStyle = '#ffd700';
  ctx.font = 'bold 28px Arial';
  ctx.textAlign = 'center';
  ctx.fillText(`⚜️ حسبة تفاعل: ${groupName} ⚜️`, width / 2, 55);

  ctx.fillStyle = '#b026ff';
  ctx.fillRect(30, 75, width - 60, 40);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 20px Arial';
  ctx.fillText('رقم الهاتف', 200, 102);
  ctx.fillText('عدد التفاعل اليومي', 500, 102);

  statsArray.forEach((item, index) => {
    const y = headerHeight + 10 + (index * rowHeight);
    ctx.fillStyle = index % 2 === 0 ? '#160d26' : '#10091c';
    ctx.fillRect(30, y, width - 60, rowHeight - 5);

    ctx.fillStyle = '#e08aff';
    ctx.font = '19px Arial';
    ctx.fillText(item.phone, 200, y + 28);

    ctx.fillStyle = '#ffd700';
    ctx.font = 'bold 20px Arial';
    ctx.fillText(item.count.toString(), 500, y + 28);
  });

  return canvas.toBuffer('image/png');
}

async function startEliteBot() {
  const { state, saveCreds } = await useFirebaseAuthState();
  const { version } = await fetchLatestBaileysVersion();

  const sock = makeWASocket({
    version,
    auth: state,
    printQRInTerminal: false,
    browser: ["ELITE EMPIRE", "Chrome", "1.0.0"]
  });

  sock.ev.on('creds.update', saveCreds);

  db.ref('botControl/pairPhone').on('value', async (snap) => {
    const phone = snap.val();
    if (phone && !sock.authState.creds.registered) {
      try {
        const code = await sock.requestPairingCode(phone.replace(/\D/g, ''));
        await db.ref('botControl/pairingCode').set(code);
      } catch (err) {
        console.error('Pairing error:', err);
      }
    }
  });

  db.ref('verificationQueue').on('child_added', async (snap) => {
    const req = snap.val();
    if (req && req.phone && req.code) {
      const jid = `${req.phone.replace(/\D/g, '')}@s.whatsapp.net`;
      await sock.sendMessage(jid, {
        text: `⚜️ *مملكة إيليت - ELITE EMPIRE* ⚜️\n\nرمز التحقق الخاص بك هو:\n*${req.code}*\n\nيرجى عدم مشاركة الرمز مع أي شخص.`
      });
      await snap.ref.remove();
    }
  });

  sock.ev.on('messages.upsert', async ({ messages }) => {
    const msg = messages[0];
    if (!msg.message || msg.key.fromMe) return;

    const chatId = msg.key.remoteJid;
    const sender = msg.key.participant || msg.key.remoteJid;

    if (chatId.endsWith('@g.us')) {
      const isContact = msg.message.contactMessage || msg.message.contactsArrayMessage;
      if (isContact) {
        await sock.sendMessage(chatId, { delete: msg.key });
        await sock.groupParticipantsUpdate(chatId, [sender], 'remove');
        return;
      }

      const cairoTime = new Date(new Date().toLocaleString("en-US", { timeZone: "Africa/Cairo" }));
      const hours = cairoTime.getHours();
      const minutes = cairoTime.getMinutes();

      if (hours < 11 || (hours === 11 && minutes <= 30)) {
        const dateKey = cairoTime.toISOString().split('T')[0];
        const phoneNum = sender.split('@')[0];
        const statRef = db.ref(`dailyStats/${dateKey}/${chatId}/${phoneNum}`);
        const currentSnap = await statRef.once('value');
        await statRef.set((currentSnap.val() || 0) + 1);
      }
    }
  });

  sock.ev.on('group-participants.update', async ({ id, participants, action }) => {
    if (action === 'add') {
      const bansSnap = await db.ref('permaBans').once('value');
      const permaBans = bansSnap.val() || {};
      for (const participant of participants) {
        const phone = participant.split('@')[0];
        if (permaBans[phone]) {
          await sock.groupParticipantsUpdate(id, [participant], 'remove');
        }
      }
    }
  });

  cron.schedule('30 11 * * *', async () => {
    const cairoTime = new Date(new Date().toLocaleString("en-US", { timeZone: "Africa/Cairo" }));
    const dateKey = cairoTime.toISOString().split('T')[0];

    const configSnap = await db.ref('botConfig').once('value');
    const config = configSnap.val() || {};
    const targetPublishGroup = config.statsPublishGroup;
    const mainGroups = config.mainGroups || {};

    if (!targetPublishGroup) return;

    for (const [groupJid, groupData] of Object.entries(mainGroups)) {
      const statsSnap = await db.ref(`dailyStats/${dateKey}/${groupJid}`).once('value');
      const statsObj = statsSnap.val() || {};

      let totalGroupMsgs = 0;
      const statsArray = Object.entries(statsObj)
        .map(([phone, count]) => {
          totalGroupMsgs += count;
          return { phone: `+${phone}`, count };
        })
        .sort((a, b) => b.count - a.count);

      const imageBuffer = generateActivityImage(groupData.name || 'نقابة إيليت', statsArray);
      const captionTemplate = groupData.message || '⚜️ إجمالي تفاعل اليوم: {number}';
      const finalCaption = captionTemplate.replace('{number}', totalGroupMsgs.toString());

      await sock.sendMessage(targetPublishGroup, {
        image: imageBuffer,
        caption: finalCaption
      });
    }
  }, { timezone: "Africa/Cairo" });

  sock.ev.on('connection.update', (update) => {
    const { connection, lastDisconnect } = update;
    if (connection === 'close') {
      const shouldReconnect = lastDisconnect?.error?.output?.statusCode !== DisconnectReason.loggedOut;
      if (shouldReconnect) startEliteBot();
    } else if (connection === 'open') {
      console.log('⚜️ ELITE BOT CONNECTED ⚜️');
    }
  });
}

startEliteBot();
