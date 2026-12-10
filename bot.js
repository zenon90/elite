const { default: makeWASocket, useMultiFileAuthState, delay, DisconnectReason } = require('@whiskeysockets/baileys');
const pino = require('pino');
const admin = require('firebase-admin');
const http = require('http');

// خادم ويب مصغر لاستيفاء متطلبات منصات الاستضافة (SnapDeploy / Render / UptimeRobot)
const PORT = process.env.PORT || 3000;
const server = http.createServer((req, res) => {
    res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('ELITE EMPIRE Bot is Online!');
});

server.listen(PORT, '0.0.0.0', () => {
    console.log(`Server is listening on port ${PORT}`);
});

// تهيئة Firebase
admin.initializeApp({
    databaseURL: "https://zenon90-20be5-default-rtdb.firebaseio.com/"
});
const db = admin.database();

async function startEmpireBot() {
    const { state, saveCreds } = await useMultiFileAuthState('auth_session');
    
    const sock = makeWASocket({
        logger: pino({ level: 'silent' }),
        printQRInTerminal: false,
        auth: state,
        browser: ["Ubuntu", "Chrome", "20.0.04"]
    });

    sock.ev.on('creds.update', saveCreds);

    // الاستماع لطلب ربط البوت برقم الهاتف (8 رموز) من الموقع
    db.ref('bot_pairing/request').on('value', async (snap) => {
        if (!snap.exists() || sock.authState.creds.registered) return;
        const { phone } = snap.val();
        if (phone) {
            try {
                await delay(2000);
                const cleanPhone = phone.replace(/[^0-9]/g, '');
                const code = await sock.requestPairingCode(cleanPhone);
                await db.ref('bot_pairing/code').set(code);
                console.log(`رمز الربط المكون من 8 خانات: ${code}`);
            } catch (err) {
                console.error("خطأ في طلب رمز الربط:", err);
            }
        }
    });

    sock.ev.on('connection.update', async (update) => {
        const { connection, lastDisconnect } = update;
        if (connection === 'close') {
            const shouldReconnect = lastDisconnect?.error?.output?.statusCode !== DisconnectReason.loggedOut;
            if (shouldReconnect) {
                startEmpireBot();
            }
        } else if (connection === 'open') {
            console.log('تم اتصال بوت ELITE EMPIRE بنجاح!');
            try {
                const groups = await sock.groupFetchAllParticipating();
                const groupList = {};
                for (let id in groups) {
                    groupList[id] = { name: groups[id].subject };
                }
                await db.ref('bot_groups').set(groupList);
            } catch (e) {
                console.error("خطأ في جلب الجروبات:", e);
            }
        }
    });

    // تسجيل رسائل الجروبات لقسم الحسب
    sock.ev.on('messages.upsert', async ({ messages }) => {
        const msg = messages[0];
        if (!msg.message || msg.key.fromMe) return;

        const remoteJid = msg.key.remoteJid;
        if (remoteJid && remoteJid.endsWith('@g.us')) {
            const sender = msg.pushName || msg.key.participant?.split('@')[0] || "عضو";
            await db.ref(`messages_log/${remoteJid}`).push({
                sender: sender,
                timestamp: Date.now()
            });
        }
    });

    // معالجة طابور المهام (إرسال OTP وفحص المؤبدات)
    db.ref('bot_queue').on('child_added', async (snap) => {
        const task = snap.val();
        if (!task) return;

        try {
            if (task.type === 'send_otp') {
                const cleanPhone = task.phone.replace(/[^0-9]/g, '');
                const jid = `${cleanPhone}@s.whatsapp.net`;
                const text = `👑 *ELITE EMPIRE ☑* 👑\n\nرمز التحقق الخاص بك هو:\n*${task.code}*\n\nقم بنسخ الرمز وإدخاله في الموقع.`;
                await sock.sendMessage(jid, { text });
            } 
            else if (task.type === 'scan_bans') {
                const bansSnap = await db.ref('bans').once('value');
                const bannedNumbers = Object.keys(bansSnap.val() || {});
                const groups = await sock.groupFetchAllParticipating();
                let report = [];

                for (let gId in groups) {
                    const participants = groups[gId].participants.map(p => p.id.split('@')[0]);
                    const found = bannedNumbers.filter(num => participants.includes(num));
                    if (found.length > 0) {
                        report.push(`جروب (${groups[gId].subject}): تم رصد الأرقام المؤبدة: ${found.join(', ')}`);
                    }
                }
                const finalResult = report.length > 0 ? report.join('\n') : "جميع الجروبات نظيفة ولا يوجد بها أرقام مؤبدة.";
                await db.ref('bot_results/last_ban_scan').set(finalResult);
            }
        } catch (err) {
            console.error("خطأ أثناء تنفيذ مهمة:", err);
        }

        await snap.ref.remove();
    });
}

startEmpireBot();
