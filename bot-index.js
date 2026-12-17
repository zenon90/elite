import makeWASocket, {
  useMultiFileAuthState,
  DisconnectReason,
  fetchLatestBaileysVersion,
  makeCacheableSignalKeyStore
} from '@whiskeysockets/baileys';
import pino from 'pino';
import cron from 'node-cron';
import fs from 'fs';
import path from 'path';

const STORAGE_OWNER = 'zenon90';
const STORAGE_REPO = 'elite.storage';
const STORAGE_BRANCH = 'main';
const FIREBASE_DB_URL = 'https://elite-20b16-default-rtdb.firebaseio.com';
const TELEGRAM_BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN || '9068631897:AAFRSKxOZZS29lquSD9ACfzqaG4ZXNklIcc';
const GEMINI_API_KEY = process.env.GEMINI_API_KEY || '';

let cachedGithubToken = process.env.GITHUB_TOKEN || '';
let sock = null;
let isConnecting = false;
let currentPairingPhone = null;
let dailyCounts = {};
let lastCountDate = '';
let telegramOffset = 0;

const logger = pino({ level: 'silent' });

function getCairoNow() {
  const now = new Date();
  const cairoStr = now.toLocaleString('en-US', { timeZone: 'Africa/Cairo' });
  return new Date(cairoStr);
}

function getCairoDateKey() {
  const d = getCairoNow();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function normalizePhone(raw) {
  return String(raw || '').replace(/\D/g, '');
}

async function resolveGithubToken() {
  if (process.env.GITHUB_TOKEN && process.env.GITHUB_TOKEN.trim()) {
    cachedGithubToken = process.env.GITHUB_TOKEN.trim();
    return cachedGithubToken;
  }
  try {
    const res = await fetch(`${FIREBASE_DB_URL}/config/githubToken.json`);
    if (res.ok) {
      const val = await res.json();
      if (val && typeof val === 'string' && val.trim()) {
        cachedGithubToken = val.trim();
        return cachedGithubToken;
      }
    }
  } catch (e) {}
  return cachedGithubToken;
}

async function ghGet(filePath, fallback = null) {
  const token = await resolveGithubToken();
  const url = `https://api.github.com/repos/${STORAGE_OWNER}/${STORAGE_REPO}/contents/${filePath}?ref=${STORAGE_BRANCH}`;
  const headers = {
    'Accept': 'application/vnd.github+json',
    'User-Agent': 'ELITE-Empire-Bot'
  };
  if (token) headers['Authorization'] = `Bearer ${token}`;

  try {
    const res = await fetch(url, { headers });
    if (!res.ok) return fallback;
    const data = await res.json();
    if (!data || !data.content) return fallback;
    const decoded = Buffer.from(data.content, 'base64').toString('utf8');
    return JSON.parse(decoded);
  } catch (e) {
    return fallback;
  }
}

async function ghSet(filePath, jsonData, message = 'Update from ELITE Bot') {
  const token = await resolveGithubToken();
  if (!token) {
    console.error('[ELITE Storage] Missing GITHUB_TOKEN for', filePath);
    return false;
  }

  const url = `https://api.github.com/repos/${STORAGE_OWNER}/${STORAGE_REPO}/contents/${filePath}`;
  const headers = {
    'Accept': 'application/vnd.github+json',
    'Authorization': `Bearer ${token}`,
    'Content-Type': 'application/json',
    'User-Agent': 'ELITE-Empire-Bot'
  };

  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      let sha = undefined;
      const getRes = await fetch(`${url}?ref=${STORAGE_BRANCH}`, { headers });
      if (getRes.ok) {
        const existing = await getRes.json();
        sha = existing.sha;
      }

      const contentBase64 = Buffer.from(JSON.stringify(jsonData, null, 2), 'utf8').toString('base64');
      const body = {
        message,
        content: contentBase64,
        branch: STORAGE_BRANCH
      };
      if (sha) body.sha = sha;

      const putRes = await fetch(url, {
        method: 'PUT',
        headers,
        body: JSON.stringify(body)
      });

      if (putRes.ok) return true;
      if (putRes.status === 409) {
        await new Promise(r => setTimeout(r, 600));
        continue;
      }
      const errTxt = await putRes.text();
      console.error(`[ELITE Storage] Write failed (${putRes.status}):`, errTxt);
      return false;
    } catch (e) {
      await new Promise(r => setTimeout(r, 600));
    }
  }
  return false;
}

async function updateBotStatus(patch) {
  const current = (await ghGet('data/bot_config.json', {})) || {};
  const next = {
    ...current,
    ...patch,
    updatedAt: Date.now()
  };
  await ghSet('data/bot_config.json', next, 'Update bot status');
  return next;
}

function isPerpetualNumber(phone) {
  const clean = normalizePhone(phone);
  if (!clean) return false;
  // Detect virtual/temporary VoIP ranges (+1, +44 virtual, +371, +994, +7 virtual, etc.)
  const suspiciousPrefixes = ['1', '447', '371', '370', '372', '994', '380', '48', '31', '46', '358', '84', '62', '63', '234', '254'];
  // Standard Arab country codes allowed unless explicitly added to perpetual blacklist
  const arabPrefixes = ['20', '966', '971', '965', '974', '973', '968', '962', '961', '963', '964', '970', '212', '213', '216', '218', '249', '967'];
  if (arabPrefixes.some(p => clean.startsWith(p))) return false;
  return suspiciousPrefixes.some(p => clean.startsWith(p));
}

function extractInviteCode(link) {
  if (!link) return null;
  const match = String(link).match(/chat\.whatsapp\.com\/([A-Za-z0-9]+)/);
  return match ? match[1] : null;
}

async function resolveGroupJid(inviteLinkOrJid) {
  if (!sock || !inviteLinkOrJid) return null;
  const str = String(inviteLinkOrJid).trim();
  if (str.endsWith('@g.us')) return str;
  const code = extractInviteCode(str);
  if (!code) return null;
  try {
    const info = await sock.groupGetInviteInfo(code);
    if (info && info.id) {
      try {
        await sock.groupAcceptInvite(code);
      } catch (e) {}
      return info.id;
    }
  } catch (e) {
    try {
      const joined = await sock.groupAcceptInvite(code);
      return joined;
    } catch (err) {}
  }
  return null;
}

async function generateTallyTableImage(guildName, rows, totalCount) {
  // Build clean dark & gold royalty table via QuickChart / SVG fallback URL
  const sorted = [...rows].sort((a, b) => b.count - a.count).slice(0, 25);
  const lines = sorted.map((r, idx) => `${idx + 1}. ${r.name} : ${r.count}`);
  const titleText = `⚜️ حسبة ${guildName} | المجموع: ${totalCount} ⚜️`;

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="${180 + sorted.length * 42}">
    <defs>
      <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#07050d"/>
        <stop offset="100%" stop-color="#140c24"/>
      </linearGradient>
      <linearGradient id="gold" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stop-color="#bf953f"/>
        <stop offset="50%" stop-color="#fcf6ba"/>
        <stop offset="100%" stop-color="#aa771c"/>
      </linearGradient>
    </defs>
    <rect width="100%" height="100%" rx="24" fill="url(#bg)" stroke="#d4af37" stroke-width="4"/>
    <text x="400" y="65" fill="url(#gold)" font-family="Arial, sans-serif" font-size="30" font-weight="bold" text-anchor="middle">${titleText}</text>
    <line x1="50" y1="90" x2="750" y2="90" stroke="#9d4edd" stroke-width="2"/>
    ${sorted.map((r, i) => {
      const y = 135 + i * 42;
      return `<rect x="45" y="${y - 28}" width="710" height="34" rx="8" fill="#1a122b" stroke="#3c1e5c" stroke-width="1"/>
        <text x="730" y="${y - 5}" fill="#f5d061" font-family="Arial, sans-serif" font-size="20" font-weight="bold" text-anchor="end">#${i + 1}  ${String(r.name).replace(/[<>&]/g, '')}</text>
        <text x="70" y="${y - 5}" fill="#c77dff" font-family="Arial, sans-serif" font-size="20" font-weight="bold" text-anchor="start">${r.count} رسالة</text>`;
    }).join('')}
  </svg>`;

  return Buffer.from(svg, 'utf8');
}

async function publishDailyTallies() {
  if (!sock) return;
  console.log('[ELITE Cron] Running 11:30 Cairo daily tally broadcast...');
  const cfg = (await ghGet('data/bot_config.json', {})) || {};
  const mainGroups = Array.isArray(cfg.mainGroups) ? cfg.mainGroups : [];
  const tallyGroupLink = cfg.tallyGroupLink || '';
  const hiddenMentionMsg = cfg.hiddenMentionMessage || '';

  if (!tallyGroupLink || mainGroups.length === 0) return;

  const targetJid = await resolveGroupJid(tallyGroupLink);
  if (!targetJid) return;

  // Send hidden group mention message first if configured
  if (hiddenMentionMsg && hiddenMentionMsg.trim()) {
    try {
      const meta = await sock.groupMetadata(targetJid);
      const mentions = (meta.participants || []).map(p => p.id);
      await sock.sendMessage(targetJid, {
        text: hiddenMentionMsg.trim(),
        mentions
      });
    } catch (e) {
      await sock.sendMessage(targetJid, { text: hiddenMentionMsg.trim() });
    }
  }

  for (const grp of mainGroups) {
    try {
      const gJid = await resolveGroupJid(grp.link || grp.jid);
      const groupStats = (gJid && dailyCounts[gJid]) ? dailyCounts[gJid] : {};
      const rows = Object.values(groupStats);
      const total = rows.reduce((acc, item) => acc + (item.count || 0), 0);
      const template = grp.message || `تفاعل نقابة ${grp.name || 'ELITE'} اليوم: {number} رسالة ⚜️`;
      const caption = template.replace(/\{number\}/g, String(total));

      const imgBuffer = await generateTallyTableImage(grp.name || 'ELITE', rows, total);
      // Send via QuickChart rasterizer URL so WhatsApp renders crisp PNG image on all phones
      const chartConfig = {
        type: 'bar',
        data: {
          labels: rows.slice(0, 15).map(r => r.name.slice(0, 14)),
          datasets: [{
            label: `${grp.name || 'ELITE'} (${total})`,
            data: rows.slice(0, 15).map(r => r.count),
            backgroundColor: '#d4af37'
          }]
        },
        options: {
          plugins: {
            title: { display: true, text: `ELITE EMPIRE - ${grp.name || ''} (${total})`, color: '#f5d061' }
          }
        }
      };
      const imageUrl = `https://quickchart.io/chart?backgroundColor=%23090612&width=800&height=450&c=${encodeURIComponent(JSON.stringify(chartConfig))}`;

      await sock.sendMessage(targetJid, {
        image: { url: imageUrl },
        caption
      });
    } catch (e) {
      console.error('[ELITE Cron] Group tally failed:', e.message);
    }
  }

  // Reset daily counts after 11:30 publication
  dailyCounts = {};
}

async function processOtpQueue() {
  if (!sock) return;
  const queue = (await ghGet('data/otp_queue.json', [])) || [];
  if (!Array.isArray(queue) || queue.length === 0) return;

  const remaining = [];
  let changed = false;

  for (const item of queue) {
    if (item.sent) continue;
    const phone = normalizePhone(item.phone);
    if (!phone) continue;

    if (item.channel === 'whatsapp' || !item.channel) {
      try {
        const jid = `${phone}@s.whatsapp.net`;
        const text = `⚜️ *مملكة إيليت | ELITE EMPIRE* ⚜️\n\nرمز التحقق الخاص بك هو: *${item.code}*\nصالح لمدة 10 دقائق. لا تشاركه مع أحد.`;
        await sock.sendMessage(jid, { text });
        changed = true;
        console.log(`[ELITE OTP] Sent WhatsApp code to ${phone}`);
      } catch (e) {
        remaining.push(item);
      }
    } else {
      remaining.push(item);
    }
  }

  if (changed) {
    await ghSet('data/otp_queue.json', remaining, 'Process WhatsApp OTP queue');
  }
}

async function pollTelegramBot() {
  if (!TELEGRAM_BOT_TOKEN) return;
  try {
    const res = await fetch(`https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/getUpdates?offset=${telegramOffset}&timeout=5`);
    if (!res.ok) return;
    const data = await res.json();
    if (!data.ok || !Array.isArray(data.result)) return;

    for (const upd of data.result) {
      telegramOffset = upd.update_id + 1;
      const msg = upd.message;
      if (!msg || !msg.chat) continue;
      const chatId = msg.chat.id;
      const text = (msg.text || '').trim();
      const contactPhone = msg.contact ? normalizePhone(msg.contact.phone_number) : '';

      if (text === '/start') {
        await fetch(`https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendMessage`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            chat_id: chatId,
            text: '⚜️ مرحباً بك في بوت مملكة إيليت (ELITE EMPIRE) ⚜️\n\nأرسل رقم هاتفك مع رمز الدولة (مثال: 2010xxxxxxxx) لربط حسابك واستلام رموز التحقق فوراً.'
          })
        });
      } else {
        const phone = contactPhone || normalizePhone(text);
        if (phone && phone.length >= 8) {
          const tgLinks = (await ghGet('data/telegram_links.json', {})) || {};
          tgLinks[phone] = chatId;
          await ghSet('data/telegram_links.json', tgLinks, `Link Telegram chat for ${phone}`);

          // Check pending OTPs for this phone
          const queue = (await ghGet('data/otp_queue.json', [])) || [];
          const pending = queue.find(q => normalizePhone(q.phone) === phone && q.channel === 'telegram');

          const replyText = pending
            ? `⚜️ تم ربط رقمك بنجاح!\nرمز التحقق الخاص بك في مملكة إيليت هو: *${pending.code}*`
            : `⚜️ تم ربط رقم هاتفك (${phone}) ببوت مملكة إيليت بنجاح! ستصلك رموز التحقق هنا تلقائياً.`;

          await fetch(`https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendMessage`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              chat_id: chatId,
              text: replyText,
              parse_mode: 'Markdown'
            })
          });
        }
      }
    }
  } catch (e) {}
}

async function startWhatsAppBot() {
  if (isConnecting) return;
  isConnecting = true;

  try {
    const authDir = path.join(process.cwd(), 'auth_session');
    if (!fs.existsSync(authDir)) fs.mkdirSync(authDir, { recursive: true });

    const { state, saveCreds } = await useMultiFileAuthState(authDir);
    const { version } = await fetchLatestBaileysVersion();

    sock = makeWASocket({
      version,
      logger,
      printQRInTerminal: false,
      auth: {
        creds: state.creds,
        keys: makeCacheableSignalKeyStore(state.keys, logger)
      },
      browser: ['Ubuntu', 'Chrome', '20.0.04'],
      syncFullHistory: false
    });

    sock.ev.on('creds.update', saveCreds);

    sock.ev.on('connection.update', async (update) => {
      const { connection, lastDisconnect } = update;

      if (connection === 'open') {
        isConnecting = false;
        currentPairingPhone = null;
        console.log('[ELITE WhatsApp] Connected successfully!');
        await updateBotStatus({
          status: 'connected',
          pairingCode: '',
          pairingRequestPhone: ''
        });
      }

      if (connection === 'close') {
        isConnecting = false;
        const statusCode = lastDisconnect?.error?.output?.statusCode;
        const loggedOut = statusCode === DisconnectReason.loggedOut;
        console.log('[ELITE WhatsApp] Connection closed. Code:', statusCode);

        await updateBotStatus({
          status: 'disconnected'
        });

        if (loggedOut) {
          fs.rmSync(authDir, { recursive: true, force: true });
        }
        setTimeout(() => startWhatsAppBot(), 4000);
      }
    });

    // Anti-perpetual numbers on group join
    sock.ev.on('group-participants.update', async (ev) => {
      if (ev.action !== 'add') return;
      const cfg = (await ghGet('data/bot_config.json', {})) || {};
      const customPerpetuals = Array.isArray(cfg.perpetualNumbers) ? cfg.perpetualNumbers.map(normalizePhone) : [];

      for (const participant of ev.participants) {
        const phone = normalizePhone(participant.split('@')[0]);
        if (customPerpetuals.includes(phone) || isPerpetualNumber(phone)) {
          try {
            await sock.groupParticipantsUpdate(ev.id, [participant], 'remove');
            console.log(`[ELITE Shield] Kicked perpetual/banned number ${phone} from ${ev.id}`);
          } catch (e) {}
        }
      }
    });

    // Anti-contact card + Daily engagement tracker (00:00 -> 11:30 Cairo)
    sock.ev.on('messages.upsert', async ({ messages, type }) => {
      if (type !== 'notify') return;

      const cairoNow = getCairoNow();
      const dateKey = getCairoDateKey();
      if (lastCountDate !== dateKey) {
        dailyCounts = {};
        lastCountDate = dateKey;
      }

      for (const msg of messages) {
        if (!msg.message || msg.key.fromMe) continue;
        const remoteJid = msg.key.remoteJid || '';
        if (!remoteJid.endsWith('@g.us')) continue;

        const senderJid = msg.key.participant || msg.participant || '';
        const senderPhone = normalizePhone(senderJid.split('@')[0]);
        const pushName = msg.pushName || senderPhone || 'عضو';

        // 1. Detect Contact / ContactsArray message -> Delete & Kick immediately
        const m = msg.message;
        const hasContact = Boolean(
          m.contactMessage ||
          m.contactsArrayMessage ||
          m.extendedTextMessage?.contextInfo?.quotedMessage?.contactMessage
        );

        if (hasContact) {
          try {
            await sock.sendMessage(remoteJid, { delete: msg.key });
          } catch (e) {}
          if (senderJid) {
            try {
              await sock.groupParticipantsUpdate(remoteJid, [senderJid], 'remove');
              console.log(`[ELITE Shield] Deleted contact & kicked ${senderPhone} in ${remoteJid}`);
            } catch (e) {}
          }
          continue;
        }

        // 2. Count interaction between 00:00 and 11:30 Cairo time
        const mins = cairoNow.getHours() * 60 + cairoNow.getMinutes();
        if (mins >= 0 && mins < 11 * 60 + 30) {
          if (!dailyCounts[remoteJid]) dailyCounts[remoteJid] = {};
          if (!dailyCounts[remoteJid][senderPhone]) {
            dailyCounts[remoteJid][senderPhone] = {
              phone: senderPhone,
              name: pushName,
              count: 0
            };
          }
          dailyCounts[remoteJid][senderPhone].name = pushName;
          dailyCounts[remoteJid][senderPhone].count += 1;
        }
      }
    });
  } catch (err) {
    isConnecting = false;
    console.error('[ELITE WhatsApp] Startup error:', err.message);
    setTimeout(() => startWhatsAppBot(), 5000);
  }
}

async function checkPairingRequests() {
  try {
    const cfg = (await ghGet('data/bot_config.json', {})) || {};
    const reqPhone = normalizePhone(cfg.pairingRequestPhone);
    if (!reqPhone || !sock) return;

    if (sock.authState?.creds?.registered) {
      await updateBotStatus({
        status: 'connected',
        pairingRequestPhone: '',
        pairingCode: ''
      });
      return;
    }

    if (currentPairingPhone === reqPhone && cfg.pairingCode) return;

    currentPairingPhone = reqPhone;
    console.log(`[ELITE Pairing] Requesting 8-digit pairing code for ${reqPhone}...`);
    const code = await sock.requestPairingCode(reqPhone);
    const formattedCode = code?.match(/.{1,4}/g)?.join('-') || code;

    await updateBotStatus({
      status: 'pairing',
      pairingCode: formattedCode,
      pairingRequestPhone: ''
    });
    console.log(`[ELITE Pairing] Code generated: ${formattedCode}`);
  } catch (e) {
    console.error('[ELITE Pairing] Error:', e.message);
  }
}

// Schedule daily tally at 11:30 AM Africa/Cairo
cron.schedule('30 11 * * *', () => {
  publishDailyTallies().catch(console.error);
}, {
  timezone: 'Africa/Cairo'
});

console.log('Starting ELITE Bot Server (Storage: zenon90/elite.storage)...');
startWhatsAppBot();
setInterval(checkPairingRequests, 5000);
setInterval(processOtpQueue, 5000);
setInterval(pollTelegramBot, 3500);
