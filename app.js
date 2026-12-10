// تهيئة Firebase
const firebaseConfig = {
    databaseURL: "https://zenon90-20be5-default-rtdb.firebaseio.com/"
};
firebase.initializeApp(firebaseConfig);
const db = firebase.database();

// بيانات المطور الأساسية
const DEV_PHONE = "201117092028";
const DEV_PASS = "zenfar1357924682058";

// ترتيب الرتب من الأعلى للأقل (0 هو الأعلى)
const RANKS_HIERARCHY = [
    "الإمبراطور", "نائب الإمبراطور", "اللورد", "نواب اللورد", "بالاتينا",
    "الماركيز", "نواب الماركيز", "المارشال", "المستشار", "نواب المستشار",
    "الچيروسي", "نواب الچيروسي", "الملك", "نواب الملك", "الدوق", "نواب الدوق",
    "الأدميرال", "نواب الأدميرال", "عميد", "تشيبوكاي", "ملازم",
    "حامل بيرق", "حامل راية", "متدرب"
];

let currentUser = null;
let tempOTP = null;
let tempPhone = null;

// تشغيل/إيقاف الموسيقى
const musicBtn = document.getElementById('music-toggle-btn');
const bgMusic = document.getElementById('bg-music');
if (musicBtn && bgMusic) {
    musicBtn.addEventListener('click', () => {
        if (bgMusic.paused) {
            bgMusic.play().catch(() => alert("تأكد من وجود ملف audio.mp3 في المستودع"));
            musicBtn.classList.add('playing');
        } else {
            bgMusic.pause();
            musicBtn.classList.remove('playing');
        }
    });
}

// التحقق من الجلسة المحفوظة عند فتح الموقع
window.onload = async () => {
    const savedUser = localStorage.getItem('elite_empire_user');
    if (savedUser) {
        try {
            const parsed = JSON.parse(savedUser);
            await loginProcess(parsed.phone, parsed.password, true);
        } catch (e) {
            localStorage.removeItem('elite_empire_user');
        }
    }
};

// التبديل بين شاشات المصادقة
function switchAuth(screen) {
    document.getElementById('login-box').classList.add('hidden');
    document.getElementById('register-box').classList.add('hidden');
    document.getElementById('reset-box').classList.add('hidden');
    document.getElementById(`${screen}-box`).classList.remove('hidden');
}

// إرسال رمز OTP عبر البوت (Firebase Queue)
async function sendOTP(type) {
    const phone = document.getElementById(type === 'register' ? 'reg-phone' : 'reset-phone').value.trim();
    if (!phone) return alert("يرجى إدخال رقم الهاتف");

    const banSnap = await db.ref(`bans/${phone}`).once('value');
    if (banSnap.exists()) return alert("هذا الرقم محظور من دخول الإمبراطورية للأبد!");

    const userSnap = await db.ref(`users/${phone}`).once('value');
    if (type === 'register' && userSnap.exists()) return alert("هذا الرقم مسجل بالفعل!");
    if (type === 'reset' && !userSnap.exists()) return alert("هذا الرقم غير مسجل!");

    tempOTP = Math.floor(100000 + Math.random() * 900000).toString();
    tempPhone = phone;

    await db.ref(`bot_queue/otp_${Date.now()}`).set({
        type: "send_otp",
        phone: phone,
        code: tempOTP,
        timestamp: Date.now()
    });

    alert("تم إرسال رمز التحقق إلى واتساب الخاص بك عبر البوت!");
    document.getElementById(`${type}-step-1`).classList.add('hidden');
    document.getElementById(`${type}-step-2`).classList.remove('hidden');
}

// تأكيد التسجيل
async function verifyAndRegister() {
    const code = document.getElementById('reg-otp').value.trim();
    const pass = document.getElementById('reg-pass').value.trim();
    const name = document.getElementById('reg-name').value.trim() || "عضو جديد";

    if (code !== tempOTP) return alert("رمز التحقق غير صحيح!");
    if (pass.length < 4) return alert("كلمة المرور قصيرة جداً");

    await db.ref(`users/${tempPhone}`).set({
        phone: tempPhone,
        name: name,
        password: pass,
        points: 0,
        banned: false,
        avatar: ""
    });

    alert("تم إنشاء الحساب بنجاح! يمكنك تسجيل الدخول الآن.");
    switchAuth('login');
}

// تأكيد إعادة تعيين كلمة المرور
async function verifyAndReset() {
    const code = document.getElementById('reset-otp').value.trim();
    const newPass = document.getElementById('reset-new-pass').value.trim();

    if (code !== tempOTP) return alert("رمز التحقق غير صحيح!");
    if (newPass.length < 4) return alert("كلمة المرور قصيرة جداً");

    await db.ref(`users/${tempPhone}/password`).set(newPass);
    alert("تم تغيير كلمة المرور بنجاح!");
    switchAuth('login');
}

// عملية تسجيل الدخول
async function handleLogin() {
    const phone = document.getElementById('login-phone').value.trim();
    const pass = document.getElementById('login-pass').value.trim();
    if (!phone || !pass) return alert("يرجى إدخال رقم الهاتف وكلمة المرور");
    await loginProcess(phone, pass, false);
}

async function loginProcess(phone, pass, isAuto) {
    if (phone === DEV_PHONE && pass === DEV_PASS) {
        currentUser = {
            phone: DEV_PHONE,
            name: "المطور الأعلى",
            isDev: true,
            rank: "المطور",
            rankIndex: -1,
            avatar: ""
        };
        completeLogin(phone, pass);
        return;
    }

    const userSnap = await db.ref(`users/${phone}`).once('value');
    if (!userSnap.exists()) {
        if (!isAuto) alert("الحساب غير موجود!");
        return;
    }

    const userData = userSnap.val();
    if (userData.password !== pass) {
        if (!isAuto) alert("كلمة المرور خاطئة!");
        return;
    }

    if (userData.banned) {
        alert("تم حظرك من استخدام الموقع!");
        localStorage.removeItem('elite_empire_user');
        return;
    }

    const ranksSnap = await db.ref('ranks').once('value');
    let userRank = null;
    let rankIndex = 999;

    ranksSnap.forEach(child => {
        const r = child.val();
        if (r.phone === phone) {
            userRank = r;
            rankIndex = RANKS_HIERARCHY.indexOf(r.rankTitle);
        }
    });

    currentUser = {
        ...userData,
        isDev: false,
        rankObj: userRank,
        rank: userRank ? userRank.rankTitle : "عضو",
        rankIndex: rankIndex,
        avatar: userRank && userRank.image ? userRank.image : (userData.avatar || "")
    };

    completeLogin(phone, pass);
}

function completeLogin(phone, pass) {
    localStorage.setItem('elite_empire_user', JSON.stringify({ phone, password: pass }));
    document.getElementById('auth-container').classList.add('hidden');
    document.getElementById('main-app').classList.remove('hidden');
    if (currentUser.avatar) {
        document.getElementById('nav-user-img').src = currentUser.avatar;
    }

    if (currentUser.isDev || currentUser.rankIndex !== 999) {
        document.getElementById('menu-admin-chat').classList.remove('hidden');
    }
    if (currentUser.isDev) {
        document.getElementById('menu-stats').classList.remove('hidden');
        document.getElementById('menu-dev-panel').classList.remove('hidden');
    }
    if (currentUser.isDev || currentUser.rank === "الإمبراطور" || currentUser.rank === "نائب الإمبراطور") {
        document.getElementById('menu-empire-panel').classList.remove('hidden');
    }

    navigate('ranks');
}

function logout() {
    localStorage.removeItem('elite_empire_user');
    location.reload();
}

function toggleSidebar() {
    document.getElementById('sidebar').classList.toggle('active');
}

function openProfileModal() {
    alert(`الاسم: ${currentUser.name}
الرتبة: ${currentUser.rank}
الهاتف: ${currentUser.phone}`);
}

// نظام التنقل بين الأقسام
async function navigate(page, subParam = null) {
    document.getElementById('sidebar').classList.remove('active');
    const area = document.getElementById('content-area');
    area.innerHTML = `<div class="section-header"><h2>جاري التحميل...</h2></div>`;

    if (page === 'ranks') renderRanks(area, subParam);
    else if (page === 'guilds') renderGuilds(area, subParam);
    else if (page === 'rules') renderRules(area);
    else if (page === 'bank') renderBank(area);
    else if (page === 'forms') renderForms(area);
    else if (page === 'bans') renderBans(area);
    else if (page === 'newspaper') renderChatGroup(area, 'newspaper', 'الصحيفة الإمبراطورية');
    else if (page === 'adminchat') renderChatGroup(area, 'adminchat', 'غرفة إشراف الأدمن');
    else if (page === 'stats') renderStats(area);
    else if (page === 'empire-panel') renderEmpirePanel(area);
    else if (page === 'dev-panel') renderDevPanel(area);
}

// ==================== 1. قسم الرتب ====================
async function renderRanks(area, subCategory) {
    const snap = await db.ref('ranks').once('value');
    const allRanks = [];
    snap.forEach(c => allRanks.push({ id: c.key, ...c.val() }));

    if (!subCategory) {
        const leaders = allRanks.filter(r => r.rankTitle === "الإمبراطور" || r.rankTitle === "نائب الإمبراطور");
        let html = `<div class="section-header"><h2>القيادة العليا للإمبراطورية</h2></div><div class="cards-grid">`;
        
        leaders.forEach(r => html += buildRankCard(r));
        html += `</div>
        <div class="section-header"><h2>تصنيفات الرتب</h2></div>
        <div class="cards-grid">
            <div class="empire-card category-card" onclick="navigate('ranks', 'high')"><h3>الرتب العليا</h3><p>اللورد، بالاتينا، الماركيز، المارشال، المستشار</p></div>
            <div class="empire-card category-card" onclick="navigate('ranks', 'gorosei')"><h3>الرتب الچيروسية</h3><p>الچيروسي ونوابهم</p></div>
            <div class="empire-card category-card" onclick="navigate('ranks', 'royal')"><h3>الرتب الملكية</h3><p>الملوك ونوابهم</p></div>
            <div class="empire-card category-card" onclick="navigate('ranks', 'duchy')"><h3>الرتب الدوقية</h3><p>الدوقات ونوابهم</p></div>
        </div>`;

        if (currentUser.isDev || currentUser.rank === "الإمبراطور" || currentUser.rank === "نائب الإمبراطور") {
            html += `<button class="btn-gold full-width" onclick="navigate('empire-panel')">+ إضافة رتبة جديدة</button>`;
        }
        area.innerHTML = html;
    } else {
        const mapTitles = {
            high: ["اللورد", "نواب اللورد", "بالاتينا", "الماركيز", "نواب الماركيز", "المارشال", "المستشار", "نواب المستشار"],
            gorosei: ["الچيروسي", "نواب الچيروسي"],
            royal: ["الملك", "نواب الملك"],
            duchy: ["الدوق", "نواب الدوق"]
        };

        const names = { high: "الرتب العليا", gorosei: "الرتب الچيروسية", royal: "الرتب الملكية", duchy: "الرتب الدوقية" };
        const filtered = allRanks.filter(r => mapTitles[subCategory].includes(r.rankTitle));

        let html = `<button class="btn-neon" onclick="navigate('ranks')">← العودة للرتب</button>
        <div class="section-header"><h2>${names[subCategory]}</h2></div><div class="cards-grid">`;
        filtered.forEach(r => html += buildRankCard(r));
        html += `</div>`;
        area.innerHTML = html;
    }
}

function buildRankCard(r) {
    const fullRankDisplay = r.affiliation ? `${r.rankTitle} ${r.affiliation}` : r.rankTitle;
    const delBtn = currentUser.isDev ? `<button class="btn-danger" style="margin-top:10px;" onclick="event.stopPropagation(); deleteItem('ranks/${r.id}', 'ranks')">حذف</button>` : '';
    const safeObj = encodeURIComponent(JSON.stringify(r));

    return `
    <div class="empire-card card-gold" onclick="openCharModal('${safeObj}')">
        <img src="${r.image || ''}" class="rank-avatar" alt="${r.nickname}">
        <h3>${r.nickname}</h3>
        <span class="rank-title-badge">${fullRankDisplay}</span>
        <p class="rank-bio">${r.bio || ''}</p>
        ${delBtn}
    </div>`;
}

function openCharModal(encodedObj) {
    const r = JSON.parse(decodeURIComponent(encodedObj));
    const fullRankDisplay = r.affiliation ? `${r.rankTitle} ${r.affiliation}` : r.rankTitle;
    document.getElementById('modal-char-img').src = r.image || '';
    document.getElementById('modal-char-name').innerText = r.nickname;
    document.getElementById('modal-char-rank').innerText = fullRankDisplay;
    document.getElementById('modal-char-bio').innerText = r.bio || '';
    document.getElementById('char-modal').classList.remove('hidden');
}

function closeCharModal(e) {
    if (e.target.id === 'char-modal') document.getElementById('char-modal').classList.add('hidden');
}

// ==================== 2. قسم النقابات ====================
async function renderGuilds(area, guildId) {
    if (!guildId) {
        const snap = await db.ref('guilds').once('value');
        let html = `<div class="section-header"><h2>نقابات الإمبراطورية</h2></div><div class="cards-grid">`;
        snap.forEach(c => {
            const g = c.val();
            const delBtn = currentUser.isDev ? `<button class="btn-danger" style="margin-top:10px;" onclick="event.stopPropagation(); deleteItem('guilds/${c.key}', 'guilds')">حذف النقابة</button>` : '';
            html += `
            <div class="empire-card category-card" onclick="navigate('guilds', '${c.key}')">
                <h3>نقابة ${g.name}</h3>
                <p>اضغط لعرض رتب الأدميرالية</p>
                ${delBtn}
            </div>`;
        });
        html += `</div>`;
        if (currentUser.isDev || currentUser.rank === "الإمبراطور" || currentUser.rank === "نائب الإمبراطور") {
            html += `<button class="btn-gold full-width" onclick="navigate('empire-panel')">+ إضافة نقابة جديدة</button>`;
        }
        area.innerHTML = html;
    } else {
        const gSnap = await db.ref(`guilds/${guildId}`).once('value');
        const g = gSnap.val();
        const rSnap = await db.ref('ranks').once('value');
        const guildRanks = [];
        rSnap.forEach(c => {
            const r = c.val();
            if (r.affiliation === g.name) guildRanks.push({ id: c.key, ...r });
        });

        let html = `<button class="btn-neon" onclick="navigate('guilds')">← العودة للنقابات</button>
        <div class="section-header">
            <h2>نقابة ${g.name}</h2>
            <p class="gold-text" style="margin-top:8px;">الچيروسية: ${g.gorosei || 'غير محدد'} | المملكة: ${g.kingdom || 'غير محدد'} | الدوقية: ${g.duchy || 'غير محدد'}</p>
        </div>
        <div class="cards-grid">`;
        guildRanks.forEach(r => html += buildRankCard(r));
        html += `</div>`;
        area.innerHTML = html;
    }
}

// ==================== 3. القوانين ====================
async function renderRules(area) {
    const snap = await db.ref('settings/rules').once('value');
    const rulesText = snap.val() || "لم يتم إضافة القوانين بعد من قبل المطور.";
    area.innerHTML = `
    <div class="section-header"><h2>قوانين ELITE EMPIRE ☑</h2></div>
    <div class="empire-card card-gold" style="text-align:right; white-space: pre-line; line-height:1.9;">
        ${rulesText}
    </div>`;
}

// ==================== 4. البنك ====================
async function renderBank(area) {
    const userSnap = await db.ref(`users/${currentUser.phone}/points`).once('value');
    const points = userSnap.val() || 0;
    const managerSnap = await db.ref(`bank_managers/${currentUser.phone}`).once('value');
    const isManager = currentUser.isDev || managerSnap.exists();

    let html = `
    <div class="section-header"><h2>البنك الإمبراطوري</h2></div>
    <div class="empire-card card-gold" style="max-width:400px; margin:0 auto 25px;">
        <h3>رصيدك الحالي</h3>
        <h1 class="gold-text" style="font-size:42px; margin:10px 0;">${points} <span style="font-size:18px;">نقطة</span></h1>
    </div>`;

    if (isManager) {
        html += `
        <div class="empire-card" style="max-width:500px; margin:0 auto;">
            <h3 class="neon-text">إدارة نقاط الأعضاء (لوحة مسؤول البنك)</h3>
            <div class="input-group"><label>رقم هاتف العضو</label><input type="text" id="bank-target-phone" placeholder="2010..."></div>
            <div class="input-group"><label>عدد النقاط</label><input type="number" id="bank-amount" placeholder="100"></div>
            <div style="display:flex; gap:10px;">
                <button class="btn-gold full-width" onclick="modifyPoints(1)">+ إضافة نقاط</button>
                <button class="btn-danger full-width" style="padding:12px;" onclick="modifyPoints(-1)">- خصم نقاط</button>
            </div>
        </div>`;
    }
    area.innerHTML = html;
}

async function modifyPoints(multiplier) {
    const phone = document.getElementById('bank-target-phone').value.trim();
    const amount = parseInt(document.getElementById('bank-amount').value);
    if (!phone || isNaN(amount)) return alert("أدخل البيانات بشكل صحيح");

    const ref = db.ref(`users/${phone}/points`);
    const snap = await ref.once('value');
    const current = snap.val() || 0;
    const updated = Math.max(0, current + (amount * multiplier));
    await ref.set(updated);
    alert(`تم تحديث الرصيد بنجاح! الرصيد الجديد: ${updated}`);
}

// ==================== 5. الاستمارات ====================
async function renderForms(area) {
    const snap = await db.ref('forms').once('value');
    const canManage = currentUser.isDev || currentUser.rankIndex <= 5;

    let html = `<div class="section-header"><h2>استمارات الإمبراطورية</h2></div><div class="cards-grid">`;
    snap.forEach(c => {
        const f = c.val();
        const safeDesc = f.desc ? encodeURIComponent(f.desc) : '';
        const descBtn = f.desc ? `<button class="btn-neon" onclick="alert(decodeURIComponent('${safeDesc}'))">عرض الشرح</button>` : '';
        const delBtn = canManage ? `<button class="btn-danger" onclick="deleteItem('forms/${c.key}', 'forms')">حذف</button>` : '';

        html += `
        <div class="empire-card">
            <h3 class="gold-text">${f.title}</h3>
            <textarea id="form-text-${c.key}" class="hidden">${f.content}</textarea>
            <div style="display:flex; gap:8px; justify-content:center; margin-top:15px; flex-wrap:wrap;">
                <button class="btn-gold" onclick="copyForm('form-text-${c.key}')"><i class="fas fa-copy"></i> نسخ</button>
                ${descBtn}
                ${delBtn}
            </div>
        </div>`;
    });
    html += `</div>`;
    area.innerHTML = html;
}

function copyForm(elementId) {
    const text = document.getElementById(elementId).value;
    navigator.clipboard.writeText(text);
    alert("تم نسخ الاستمارة بنجاح!");
}

// ==================== 6. المؤبدات ====================
async function renderBans(area) {
    const canBan = currentUser.isDev || currentUser.rankIndex <= 18;
    const snap = await db.ref('bans').once('value');

    let html = `<div class="section-header"><h2>سجل المؤبدات (الحظر الأبدي)</h2></div>`;

    if (canBan) {
        html += `
        <div class="empire-card" style="max-width:500px; margin:0 auto 20px;">
            <h3>إضافة رقم للمؤبدات</h3>
            <div class="input-group"><label>رقم الهاتف</label><input type="text" id="ban-phone-input" placeholder="2010..."></div>
            <div class="input-group"><label>السبب</label><input type="text" id="ban-reason-input" placeholder="سبب الطرد الأبدي"></div>
            <button class="btn-danger full-width" style="padding:12px;" onclick="addBan()">تأبيد الرقم</button>
        </div>`;
    }

    if (currentUser.isDev) {
        html += `
        <div class="empire-card card-gold" style="max-width:500px; margin:0 auto 20px;">
            <h3>كاشف المؤبدات في الجروبات (خاص بالمطور)</h3>
            <button class="btn-neon full-width" onclick="scanBansInGroups()">فحص الجروبات الآن عبر البوت</button>
            <div id="ban-scan-results" style="margin-top:10px; text-align:right; white-space:pre-line;"></div>
        </div>`;
    }

    html += `<div class="cards-grid">`;
    snap.forEach(c => {
        const b = c.val();
        const remBtn = canBan ? `<button class="btn-gold" style="margin-top:10px;" onclick="deleteItem('bans/${c.key}', 'bans')">إزالة المؤبد</button>` : '';
        html += `
        <div class="empire-card">
            <h3 class="danger-text">${c.key}</h3>
            <p class="rank-bio">${b.reason || 'مخالف لقوانين الإمبراطورية'}</p>
            ${remBtn}
        </div>`;
    });
    html += `</div>`;
    area.innerHTML = html;
}

async function addBan() {
    const phone = document.getElementById('ban-phone-input').value.trim();
    const reason = document.getElementById('ban-reason-input').value.trim();
    if (!phone) return alert("أدخل الرقم");
    await db.ref(`bans/${phone}`).set({ reason, addedBy: currentUser.phone, date: Date.now() });
    navigate('bans');
}

async function scanBansInGroups() {
    document.getElementById('ban-scan-results').innerHTML = "جاري إرسال أمر الفحص للبوت...";
    await db.ref(`bot_queue/scan_${Date.now()}`).set({ type: "scan_bans", timestamp: Date.now() });
    setTimeout(async () => {
        const resSnap = await db.ref('bot_results/last_ban_scan').once('value');
        document.getElementById('ban-scan-results').innerText = resSnap.val() || "تم إرسال الطلب، انتظر استجابة البوت.";
    }, 3000);
}

// ==================== 7 & 8. الصحيفة والأدمن ====================
let selectedMedia = [];
let isViewOnce = false;
let postButtons = [];

async function renderChatGroup(area, dbNode, title) {
    selectedMedia = []; isViewOnce = false; postButtons = [];
    const modSnap = await db.ref(`${dbNode}_mods/${currentUser.phone}`).once('value');
    const canPost = currentUser.isDev || currentUser.rank === "الإمبراطور" || currentUser.rank === "نائب الإمبراطور" || modSnap.exists();

    let html = `<div class="section-header"><h2>${title}</h2></div><div class="chat-box">`;

    if (canPost) {
        html += `
        <div class="empire-card" style="text-align:right;">
            <textarea id="post-text" rows="3" placeholder="اكتب منشورك هنا..."></textarea>
            <div id="media-preview" style="display:flex; gap:10px; margin-top:10px; flex-wrap:wrap;"></div>
            <div id="buttons-preview" style="margin-top:10px;"></div>
            <div style="display:flex; gap:8px; flex-wrap:wrap; margin-top:12px;">
                <label class="btn-neon" style="margin:0; cursor:pointer;">
                    <i class="fas fa-photo-video"></i> وسائط
                    <input type="file" id="media-input" multiple accept="image/*,video/*" class="hidden" onchange="handleMediaSelect(event)">
                </label>
                <button type="button" id="view-once-btn" class="btn-neon" style="margin:0;" onclick="toggleViewOnce()">①</button>
                <button type="button" class="btn-neon" style="margin:0;" onclick="addPostButtonPrompt()">+ إرفاق زر</button>
                <button type="button" class="btn-gold" style="margin:0; margin-right:auto;" onclick="publishPost('${dbNode}')">نشر</button>
            </div>
        </div>`;
    }

    html += `<div id="posts-feed" style="display:flex; flex-direction:column; gap:15px;"></div></div>`;
    area.innerHTML = html;

    db.ref(dbNode).limitToLast(30).on('value', snap => {
        const feed = document.getElementById('posts-feed');
        if (!feed) return;
        feed.innerHTML = "";
        const posts = [];
        snap.forEach(c => posts.unshift({ id: c.key, ...c.val() }));

        posts.forEach(p => {
            let mediaHtml = '';
            if (p.media && p.media.length > 0) {
                if (p.viewOnce) {
                    const viewed = localStorage.getItem(`viewed_${p.id}`);
                    if (viewed) {
                        mediaHtml = `<div class="view-once-box" style="opacity:0.5;">تمت مشاهدة الوسائط ①</div>`;
                    } else {
                        mediaHtml = `<div class="view-once-box" onclick="openViewOnce('${p.id}', '${encodeURIComponent(JSON.stringify(p.media))}', '${dbNode}')">اضغط للمشاهدة مرة واحدة ①</div>`;
                    }
                } else {
                    mediaHtml = `<div class="post-media-grid">`;
                    p.media.forEach(m => {
                        if (m.type === 'video') mediaHtml += `<video src="${m.data}" controls></video>`;
                        else mediaHtml += `<img src="${m.data}">`;
                    });
                    mediaHtml += `</div>`;
                }
            }

            let btnsHtml = '';
            if (p.buttons) {
                p.buttons.forEach(b => {
                    btnsHtml += `<a href="${b.url}" target="_blank" class="post-link-btn">${b.label}</a>`;
                });
            }

            const delBtn = currentUser.isDev ? `<button class="btn-danger" style="float:left;" onclick="deleteItem('${dbNode}/${p.id}', '${dbNode}')">حذف</button>` : '';

            feed.innerHTML += `
            <div class="post-card">
                ${delBtn}
                <div style="margin-bottom:8px;"><strong class="gold-text">${p.author}</strong> <span class="rank-title-badge">${p.authorRank}</span></div>
                <p style="white-space: pre-line;">${p.text || ''}</p>
                ${mediaHtml}
                ${btnsHtml}
            </div>`;
        });
    });
}

function handleMediaSelect(e) {
    const files = Array.from(e.target.files);
    if (!files.length) return;

    if (files[0].type.startsWith('video/')) {
        if (files.length > 1) return alert("يمكن إرفاق فيديو واحد فقط!");
        const reader = new FileReader();
        reader.onload = ev => {
            selectedMedia = [{ type: 'video', data: ev.target.result }];
            renderMediaPreview();
        };
        reader.readAsDataURL(files[0]);
    } else {
        if (files.length > 4) return alert("الحد الأقصى 4 صور فقط!");
        selectedMedia = [];
        files.forEach(f => {
            const reader = new FileReader();
            reader.onload = ev => {
                selectedMedia.push({ type: 'image', data: ev.target.result });
                renderMediaPreview();
            };
            reader.readAsDataURL(f);
        });
    }
}

function renderMediaPreview() {
    const prev = document.getElementById('media-preview');
    prev.innerHTML = selectedMedia.map(m => m.type === 'video'
        ? `<video src="${m.data}" style="width:100px; height:70px;"></video>`
        : `<img src="${m.data}" style="width:70px; height:70px; object-fit:cover; border-radius:6px;">`
    ).join('');
}

function toggleViewOnce() {
    isViewOnce = !isViewOnce;
    const btn = document.getElementById('view-once-btn');
    btn.style.background = isViewOnce ? "var(--gold-primary)" : "";
    btn.style.color = isViewOnce ? "#000" : "";
}

function addPostButtonPrompt() {
    if (postButtons.length >= 3) return alert("الحد الأقصى 3 أزرار فقط!");
    const label = prompt("أدخل اسم الزر:");
    if (!label) return;
    const url = prompt("أدخل الرابط الذي يفتحه الزر (مع https://):");
    if (!url) return;
    postButtons.push({ label, url });
    document.getElementById('buttons-preview').innerHTML = postButtons.map(b => `<span class="rank-title-badge">${b.label}</span>`).join(' ');
}

async function publishPost(dbNode) {
    const text = document.getElementById('post-text').value.trim();
    if (!text && selectedMedia.length === 0) return alert("اكتب نصاً أو أرفق وسائط!");

    await db.ref(dbNode).push({
        author: currentUser.name,
        authorRank: currentUser.rank,
        text,
        media: selectedMedia,
        viewOnce: isViewOnce,
        buttons: postButtons,
        timestamp: Date.now()
    });

    document.getElementById('post-text').value = "";
    selectedMedia = []; isViewOnce = false; postButtons = [];
    document.getElementById('media-preview').innerHTML = "";
    document.getElementById('buttons-preview').innerHTML = "";
}

function openViewOnce(postId, encodedMedia, dbNode) {
    localStorage.setItem(`viewed_${postId}`, 'true');
    const media = JSON.parse(decodeURIComponent(encodedMedia));
    if (media[0].type === 'video') {
        alert("سيتم تشغيل الفيديو لمرة واحدة");
        window.open(media[0].data);
    } else {
        document.getElementById('modal-char-img').src = media[0].data;
        document.getElementById('modal-char-name').innerText = "وسائط للعرض لمرة واحدة ①";
        document.getElementById('modal-char-rank').innerText = "";
        document.getElementById('modal-char-bio').innerText = "";
        document.getElementById('char-modal').classList.remove('hidden');
    }
    navigate(dbNode);
}

// ==================== 9. الحسب (مراقبة الرسائل عبر البوت) ====================
async function renderStats(area) {
    const groupsSnap = await db.ref('bot_groups').once('value');
    let options = '';
    groupsSnap.forEach(c => options += `<option value="${c.key}">${c.val().name}</option>`);

    area.innerHTML = `
    <div class="section-header"><h2>قسم الحسب (إحصائيات التفاعل)</h2></div>
    <div class="empire-card" style="max-width:550px; margin:0 auto;">
        <div class="input-group"><label>اختر المجموعة</label><select id="stats-group">${options || '<option>لا توجد مجموعات متصلة</option>'}</select></div>
        <div class="input-group"><label>تاريخ ووقت البدء</label><input type="datetime-local" id="stats-start"></div>
        <button class="btn-gold full-width" onclick="calculateStats()">حساب الرسائل</button>
        <div id="stats-output" style="margin-top:20px; text-align:right;"></div>
    </div>`;
}

async function calculateStats() {
    const groupId = document.getElementById('stats-group').value;
    const startVal = document.getElementById('stats-start').value;
    if (!startVal) return alert("حدد وقت البدء");

    const startTime = new Date(startVal).getTime();
    const msgsSnap = await db.ref(`messages_log/${groupId}`).once('value');

    let total = 0;
    const counts = {};
    msgsSnap.forEach(c => {
        const m = c.val();
        if (m.timestamp >= startTime) {
            total++;
            counts[m.sender] = (counts[m.sender] || 0) + 1;
        }
    });

    const sorted = Object.entries(counts).sort((a, b) => b[1] - a[1]);
    let resHtml = `<h3 class="gold-text">المجموع الكلي للرسائل: ${total}</h3><hr class="neon-divider">`;
    sorted.forEach(([sender, count], idx) => {
        resHtml += `<p style="padding:5px 0;">${idx + 1}. <strong>${sender}</strong> : <span class="neon-text">${count} رسالة</span></p>`;
    });
    document.getElementById('stats-output').innerHTML = resHtml;
}

// ==================== لوحة تحكم الإمبراطورية ====================
async function renderEmpirePanel(area) {
    const rankOptions = RANKS_HIERARCHY.map(r => `<option value="${r}">${r}</option>`).join('');

    area.innerHTML = `
    <div class="section-header"><h2>لوحة تحكم الإمبراطورية</h2></div>
    <div class="cards-grid">
        <div class="empire-card">
            <h3 class="gold-text">إضافة رتبة جديدة</h3>
            <div class="input-group"><label>رقم الهاتف</label><input type="text" id="new-rank-phone" placeholder="2010..."></div>
            <div class="input-group"><label>الرتبة</label><select id="new-rank-title">${rankOptions}</select></div>
            <div class="input-group"><label>التبعية (چيروسية/مملكة/دوقية/نقابة)</label><input type="text" id="new-rank-aff" placeholder="مثال: ألفا"></div>
            <div class="input-group"><label>اللقب</label><input type="text" id="new-rank-nick" placeholder="اسم الشخصية"></div>
            <div class="input-group"><label>النبذة</label><input type="text" id="new-rank-bio" placeholder="نبذة مختصرة"></div>
            <div class="input-group"><label>رابط صورة الشخصية</label><input type="text" id="new-rank-img" placeholder="https://..."></div>
            <button class="btn-gold full-width" onclick="addNewRank()">حفظ الرتبة</button>
        </div>

        <div class="empire-card">
            <h3 class="gold-text">إضافة نقابة جديدة</h3>
            <div class="input-group"><label>اسم النقابة</label><input type="text" id="g-name"></div>
            <div class="input-group"><label>الچيروسية التابعة لها</label><input type="text" id="g-gorosei"></div>
            <div class="input-group"><label>المملكة التابعة لها</label><input type="text" id="g-kingdom"></div>
            <div class="input-group"><label>الدوقية التابعة لها</label><input type="text" id="g-duchy"></div>
            <button class="btn-gold full-width" onclick="addNewGuild()">إضافة النقابة</button>
        </div>

        <div class="empire-card">
            <h3 class="gold-text">إضافة استمارة جديدة</h3>
            <div class="input-group"><label>اسم الاستمارة</label><input type="text" id="f-title"></div>
            <div class="input-group"><label>نص الاستمارة</label><textarea id="f-content" rows="3"></textarea></div>
            <div class="input-group"><label>شرح الاستخدام (اختياري)</label><input type="text" id="f-desc"></div>
            <button class="btn-gold full-width" onclick="addNewForm()">حفظ الاستمارة</button>
        </div>

        <div class="empire-card">
            <h3 class="gold-text">تعيين / عزل الصلاحيات</h3>
            <div class="input-group"><label>رقم الهاتف</label><input type="text" id="role-phone"></div>
            <div class="input-group">
                <label>المنصب</label>
                <select id="role-type">
                    <option value="bank_managers">مسؤول بنك</option>
                    <option value="newspaper_mods">مشرف صحيفة</option>
                    <option value="adminchat_mods">مشرف أدمن</option>
                </select>
            </div>
            <div style="display:flex; gap:10px;">
                <button class="btn-gold full-width" onclick="manageRole(true)">تعيين</button>
                <button class="btn-danger full-width" onclick="manageRole(false)">عزل</button>
            </div>
            <hr class="neon-divider">
            <h4 class="danger-text">حظر / فك حظر من الموقع</h4>
            <div class="input-group"><input type="text" id="site-ban-phone" placeholder="رقم الهاتف"></div>
            <div style="display:flex; gap:10px;">
                <button class="btn-danger full-width" onclick="toggleSiteBan(true)">حظر</button>
                <button class="btn-neon full-width" onclick="toggleSiteBan(false)">فك الحظر</button>
            </div>
        </div>
    </div>`;
}

async function addNewRank() {
    const phone = document.getElementById('new-rank-phone').value.trim();
    const rankTitle = document.getElementById('new-rank-title').value;
    const affiliation = document.getElementById('new-rank-aff').value.trim();
    const nickname = document.getElementById('new-rank-nick').value.trim();
    const bio = document.getElementById('new-rank-bio').value.trim();
    const image = document.getElementById('new-rank-img').value.trim();

    if (!phone || !nickname) return alert("أدخل الرقم واللقب على الأقل");
    await db.ref('ranks').push({ phone, rankTitle, affiliation, nickname, bio, image });
    alert("تمت إضافة الرتبة بنجاح!");
}

async function addNewGuild() {
    const name = document.getElementById('g-name').value.trim();
    if (!name) return alert("أدخل اسم النقابة");
    await db.ref('guilds').push({
        name,
        gorosei: document.getElementById('g-gorosei').value.trim(),
        kingdom: document.getElementById('g-kingdom').value.trim(),
        duchy: document.getElementById('g-duchy').value.trim()
    });
    alert("تمت إضافة النقابة!");
}

async function addNewForm() {
    const title = document.getElementById('f-title').value.trim();
    const content = document.getElementById('f-content').value.trim();
    if (!title || !content) return alert("أدخل الاسم والنص");
    await db.ref('forms').push({ title, content, desc: document.getElementById('f-desc').value.trim() });
    alert("تمت إضافة الاستمارة!");
}

async function manageRole(assign) {
    const phone = document.getElementById('role-phone').value.trim();
    const type = document.getElementById('role-type').value;
    if (!phone) return alert("أدخل الرقم");
    if (assign) await db.ref(`${type}/${phone}`).set(true);
    else await db.ref(`${type}/${phone}`).remove();
    alert(assign ? "تم التعيين بنجاح!" : "تم العزل بنجاح!");
}

async function toggleSiteBan(ban) {
    const phone = document.getElementById('site-ban-phone').value.trim();
    if (!phone) return alert("أدخل الرقم");
    await db.ref(`users/${phone}/banned`).set(ban);
    alert(ban ? "تم حظر المستخدم من الموقع!" : "تم فك الحظر!");
}

// ==================== لوحة تحكم المطور ====================
async function renderDevPanel(area) {
    const rulesSnap = await db.ref('settings/rules').once('value');
    const currentRules = rulesSnap.val() || "";

    area.innerHTML = `
    <div class="section-header"><h2>لوحة تحكم المطور الأعلى</h2></div>
    <div class="cards-grid">
        <div class="empire-card card-gold">
            <h3>ربط بوت الواتساب (Pairing Code)</h3>
            <p class="rank-bio">أدخل رقم البوت للحصول على رمز الربط المكون من 8 رموز</p>
            <div class="input-group"><label>رقم البوت (مع رمز الدولة)</label><input type="text" id="bot-pair-phone" placeholder="2010..."></div>
            <button class="btn-neon full-width" onclick="requestBotPairing()">طلب رمز الربط</button>
            <h2 id="pairing-code-display" class="gold-text" style="margin-top:15px; letter-spacing:3px;"></h2>
        </div>

        <div class="empire-card">
            <h3>تعديل قوانين الإمبراطورية</h3>
            <textarea id="dev-rules-text" rows="6">${currentRules}</textarea>
            <button class="btn-gold full-width" onclick="saveRules()">حفظ القوانين</button>
        </div>
    </div>`;
}

async function requestBotPairing() {
    const phone = document.getElementById('bot-pair-phone').value.trim();
    if (!phone) return alert("أدخل رقم البوت");
    document.getElementById('pairing-code-display').innerText = "جاري توليد الرمز...";

    await db.ref('bot_pairing/request').set({ phone, timestamp: Date.now() });

    db.ref('bot_pairing/code').on('value', snap => {
        if (snap.exists()) {
            document.getElementById('pairing-code-display').innerText = snap.val();
        }
    });
}

async function saveRules() {
    const text = document.getElementById('dev-rules-text').value;
    await db.ref('settings/rules').set(text);
    alert("تم حفظ القوانين بنجاح!");
}

async function deleteItem(path, redirectPage) {
    if (!confirm("هل أنت متأكد من الحذف؟")) return;
    await db.ref(path).remove();
    navigate(redirectPage);
}
