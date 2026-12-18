import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import { getDatabase, ref, set, get, push, update, remove, onValue } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-database.js";

const firebaseConfig = {
  apiKey: "AIzaSyCKMwerVQYpVqNa04ePh8nCw9SCONZNF_E",
  authDomain: "zenon90-20be5.firebaseapp.com",
  databaseURL: "https://zenon90-20be5-default-rtdb.firebaseio.com",
  projectId: "zenon90-20be5",
  storageBucket: "zenon90-20be5.firebasestorage.app",
  messagingSenderId: "452783751857",
  appId: "1:452783751857:web:290e3edb83d4c5b0a65890",
  measurementId: "G-SGXG2NG4KV"
};

const app = initializeApp(firebaseConfig);
export const db = getDatabase(app);

// جميع الأيقونات مرسومة بالنيون الذهبي
export const NeonIcons = {
  menu: `<svg class="neon-icon" viewBox="0 0 24 24" fill="none" stroke="#ffd700" stroke-width="2.2"><path d="M3 6h18M3 12h18M3 18h18" stroke-linecap="round"/></svg>`,
  home: `<svg class="neon-icon" viewBox="0 0 24 24" fill="none" stroke="#ffd700" stroke-width="2"><path d="M3 10.5L12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1v-9.5z"/></svg>`,
  ranks: `<svg class="neon-icon" viewBox="0 0 24 24" fill="none" stroke="#ffd700" stroke-width="2"><path d="M3 17l3-9 6 4 6-4 3 9H3z"/><path d="M3 20h18"/></svg>`,
  guilds: `<svg class="neon-icon" viewBox="0 0 24 24" fill="none" stroke="#ffd700" stroke-width="2"><path d="M12 2L4 5v6.09c0 5.05 3.41 9.76 8 10.91 4.59-1.15 8-5.86 8-10.91V5l-8-3z"/></svg>`,
  news: `<svg class="neon-icon" viewBox="0 0 24 24" fill="none" stroke="#ffd700" stroke-width="2"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 8h10M7 12h6M7 16h8"/></svg>`,
  admin: `<svg class="neon-icon" viewBox="0 0 24 24" fill="none" stroke="#ffd700" stroke-width="2"><path d="M14.5 17.5L3 6V3h3l11.5 11.5M13 19l6-6M16 16l4 4M19 21l2-2"/></svg>`,
  chats: `<svg class="neon-icon" viewBox="0 0 24 24" fill="none" stroke="#ffd700" stroke-width="2"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/></svg>`,
  forms: `<svg class="neon-icon" viewBox="0 0 24 24" fill="none" stroke="#ffd700" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M16 13H8M16 17H8M10 9H8"/></svg>`,
  rules: `<svg class="neon-icon" viewBox="0 0 24 24" fill="none" stroke="#ffd700" stroke-width="2"><path d="M12 3v18M5 8h14M5 8l-2 5h4l-2-5zm14 0l-2 5h4l-2-5z"/></svg>`,
  bank: `<svg class="neon-icon" viewBox="0 0 24 24" fill="none" stroke="#ffd700" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M12 7v10M9.5 9.5a2.5 2.5 0 0 1 5 0c0 2.5-5 2.5-5 5a2.5 2.5 0 0 0 5 0"/></svg>`,
  permabans: `<svg class="neon-icon" viewBox="0 0 24 24" fill="none" stroke="#ffd700" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M4.93 4.93l14.14 14.14"/></svg>`,
  panel: `<svg class="neon-icon" viewBox="0 0 24 24" fill="none" stroke="#ffd700" stroke-width="2"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>`,
  bot: `<svg class="neon-icon" viewBox="0 0 24 24" fill="none" stroke="#ffd700" stroke-width="2"><rect x="4" y="7" width="16" height="12" rx="3"/><path d="M12 3v4M9 12h.01M15 12h.01M9 16h6"/></svg>`,
  download: `<svg class="neon-icon" viewBox="0 0 24 24" fill="none" stroke="#ffd700" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/></svg>`,
  logout: `<svg class="neon-icon" viewBox="0 0 24 24" fill="none" stroke="#ffd700" stroke-width="2"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/></svg>`,
  clip: `<svg class="neon-icon" viewBox="0 0 24 24" fill="none" stroke="#ffd700" stroke-width="2"><path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48"/></svg>`,
  copy: `<svg class="neon-icon" viewBox="0 0 24 24" fill="none" stroke="#ffd700" stroke-width="2"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>`,
  user: `<svg class="neon-icon" viewBox="0 0 24 24" fill="none" stroke="#ffd700" stroke-width="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>`,
  audioOn: `<svg class="neon-icon" viewBox="0 0 24 24" fill="none" stroke="#ffd700" stroke-width="2"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14M15.54 8.46a5 5 0 0 1 0 7.07"/></svg>`,
  audioOff: `<svg class="neon-icon" viewBox="0 0 24 24" fill="none" stroke="#ffd700" stroke-width="2"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/></svg>`
};

export const RANK_HIERARCHY = [
  "عضو", "متدرب", "حامل راية", "حامل بيرق", "ملازم", "تشيبوكاي", "عميد",
  "نواب الأدميرال", "الأدميرال", "نواب الدوق", "الدوق", "نواب الملك", "الملك",
  "نواب الچيروسي", "الچيروسي", "نواب المستشار", "المستشار", "المارشال",
  "نواب الماركيز", "الماركيز", "نائب بالاتينا", "بالاتينا", "نواب اللورد",
  "اللورد", "نائب الإمبراطور", "الإمبراطور", "المطور"
];

export function isDeveloperUser(user) {
  if (!user) return false;
  return user.rank === 'المطور' || user.username === 'zenon90' || user.phone === '201117092028';
}

export function hasRankAtLeast(userRank, minRank) {
  return RANK_HIERARCHY.indexOf(userRank || "عضو") >= RANK_HIERARCHY.indexOf(minRank);
}

export async function githubStorage(action, fileName, contentData = null) {
  const tokenSnap = await get(ref(db, 'system/githubToken'));
  const token = tokenSnap.val();
  if (!token) return null;

  const repo = "zenon90/elite.storage";
  const url = `https://api.github.com/repos/${repo}/contents/${fileName}`;
  const headers = {
    "Authorization": `token ${token}`,
    "Accept": "application/vnd.github.v3+json",
    "Content-Type": "application/json"
  };

  if (action === "get") {
    const res = await fetch(url, { headers });
    if (!res.ok) return null;
    const data = await res.json();
    const decoded = decodeURIComponent(escape(atob(data.content.replace(/\n/g, ''))));
    return { data: JSON.parse(decoded), sha: data.sha };
  }

  if (action === "save") {
    const existing = await githubStorage("get", fileName);
    const encoded = btoa(unescape(encodeURIComponent(JSON.stringify(contentData, null, 2))));
    const body = {
      message: `Update ${fileName} via ELITE System`,
      content: encoded,
      ...(existing?.sha ? { sha: existing.sha } : {})
    };
    const res = await fetch(url, { method: "PUT", headers, body: JSON.stringify(body) });
    return await res.json();
  }
}

export async function cleanOldFirebaseData() {
  const sevenDaysMs = 7 * 24 * 60 * 60 * 1000;
  const now = Date.now();
  const paths = ['news', 'adminPosts', 'privateMessages'];

  for (const path of paths) {
    const snap = await get(ref(db, path));
    if (snap.exists()) {
      snap.forEach(child => {
        const val = child.val();
        if (val.timestamp && (now - val.timestamp) > sevenDaysMs) {
          remove(ref(db, `${path}/${child.key}`));
        }
      });
    }
  }
}

export async function initLayout(activePage = 'index') {
  const currentUser = JSON.parse(localStorage.getItem('elite_user') || 'null');
  const isDev = isDeveloperUser(currentUser);
  if (currentUser && isDev && currentUser.rank !== 'المطور') {
    currentUser.rank = 'المطور';
    localStorage.setItem('elite_user', JSON.stringify(currentUser));
  }

  const userRank = currentUser?.rank || 'عضو';
  const isRanked = userRank !== 'عضو';
  const isFlagBearerPlus = hasRankAtLeast(userRank, 'حامل بيرق') || isDev;
  const isHighLeader = ['الإمبراطور', 'نائب الإمبراطور', 'المطور'].includes(userRank) || isDev;

  let isPermaSup = isHighLeader;
  if (currentUser && !isPermaSup) {
    const supSnap = await get(ref(db, `supervisors/permabans/${currentUser.username}`));
    if (supSnap.exists()) isPermaSup = true;
  }

  const headerHTML = `
    <header class="top-bar">
      <button class="menu-btn" id="openSidebarBtn" aria-label="القائمة">${NeonIcons.menu}</button>
      <div class="brand-title">⚜️ ELITE ⚜️</div>
      <img src="${currentUser?.avatar || 'https://ui-avatars.com/api/?name=ELITE&background=1a0b2e&color=ffd700'}" 
           alt="الملف الشخصي" class="top-avatar" onclick="location.href='${currentUser ? 'profile' : 'auth'}'">
    </header>
    <div class="sidebar-overlay" id="sidebarOverlay"></div>
    <aside class="sidebar" id="eliteSidebar">
      <div class="sidebar-header">
        <div style="font-size:2rem;color:var(--gold-primary);">⚜️</div>
        <div style="font-weight:bold;color:var(--gold-primary);">ELITE EMPIRE</div>
        <div style="font-size:0.85rem;color:var(--purple-light);">${currentUser ? currentUser.name : 'زائر'} (${userRank})</div>
      </div>
      <nav>
        <a href="index.html" class="nav-item ${activePage === 'index' ? 'active' : ''}">${NeonIcons.home} الشاشة الرئيسية</a>
        <a href="ranks" class="nav-item ${activePage === 'ranks' ? 'active' : ''}">${NeonIcons.ranks} الرتب</a>
        <a href="guilds" class="nav-item ${activePage === 'guilds' ? 'active' : ''}">${NeonIcons.guilds} النقابات</a>
        <a href="news" class="nav-item ${activePage === 'news' ? 'active' : ''}">${NeonIcons.news} الصحيفة</a>
        ${isFlagBearerPlus ? `<a href="admin" class="nav-item ${activePage === 'admin' ? 'active' : ''}">${NeonIcons.admin} الأدمن</a>` : ''}
        <a href="chats" class="nav-item ${activePage === 'chats' ? 'active' : ''}">${NeonIcons.chats} المحادثات</a>
        ${isRanked ? `<a href="forms" class="nav-item ${activePage === 'forms' ? 'active' : ''}">${NeonIcons.forms} الإستمارات</a>` : ''}
        <a href="rules" class="nav-item ${activePage === 'rules' ? 'active' : ''}">${NeonIcons.rules} القوانين</a>
        <a href="bank" class="nav-item ${activePage === 'bank' ? 'active' : ''}">${NeonIcons.bank} البنك</a>
        ${isPermaSup ? `<a href="permabans" class="nav-item ${activePage === 'permabans' ? 'active' : ''}">${NeonIcons.permabans} المؤبدات</a>` : ''}
        <a href="#" id="downloadApkLink" class="nav-item">${NeonIcons.download} تثبيت التطبيق</a>
        ${isHighLeader ? `<a href="empire-panel" class="nav-item ${activePage === 'empire-panel' ? 'active' : ''}">${NeonIcons.panel} لوحة تحكم الإمبراطورية</a>` : ''}
        ${isDev ? `<a href="dev-panel" class="nav-item ${activePage === 'dev-panel' ? 'active' : ''}">${NeonIcons.panel} لوحة تحكم المطور</a>` : ''}
        ${isDev ? `<a href="bot-panel" class="nav-item ${activePage === 'bot-panel' ? 'active' : ''}">${NeonIcons.bot} لوحة تحكم البوت</a>` : ''}
        ${currentUser ? `<a href="#" id="logoutBtn" class="nav-item" style="color:#ff4d6d;">${NeonIcons.logout} تسجيل الخروج</a>` : `<a href="auth" class="nav-item">${NeonIcons.user} تسجيل الدخول</a>`}
      </nav>
    </aside>
  `;

  const footerHTML = `
    <button class="floating-audio-btn" id="floatingAudioBtn" title="تشغيل/إيقاف الموسيقى">
      ${NeonIcons.audioOff}
    </button>
    <audio id="bgEmpireAudio" loop preload="none">
      <source src="audio.mp3" type="audio/mpeg">
    </audio>
    <footer class="glass-footer">
        <a href="https://wa.me/201117092028" target="_blank" class="blackhole-section">
            <svg class="blackhole-svg" viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">
                <ellipse cx="100" cy="100" rx="85" ry="26" fill="none" stroke="#e08aff" stroke-width="3" transform="rotate(-20 100 100)" />
                <ellipse cx="100" cy="100" rx="70" ry="20" fill="none" stroke="#b026ff" stroke-width="2" transform="rotate(-20 100 100)" />
                <circle cx="100" cy="100" r="36" fill="#000000" stroke="#d46bff" stroke-width="2.5" />
            </svg>
            <span class="dev-link-text">التواصل مع المطور للشكاوى و الإقتراحات</span>
        </a>
        <div class="copyright-text">جميع الحقوق محفوظة ELITE EMPIRE ☑</div>
    </footer>
  `;

  document.body.insertAdjacentHTML('afterbegin', headerHTML);
  document.body.insertAdjacentHTML('beforeend', footerHTML);

  // زر الموسيقى الطافي
  const audioEl = document.getElementById('bgEmpireAudio');
  const audioBtn = document.getElementById('floatingAudioBtn');
  let isPlaying = false;

  audioBtn.onclick = () => {
    if (isPlaying) {
      audioEl.pause();
      audioBtn.innerHTML = NeonIcons.audioOff;
      isPlaying = false;
    } else {
      audioEl.play().then(() => {
        audioBtn.innerHTML = NeonIcons.audioOn;
        isPlaying = true;
      }).catch(() => {
        alert('تأكد من رفع ملف audio.mp3 في المجلد الرئيسي للموقع.');
      });
    }
  };

  // القائمة الجانبية
  const sidebar = document.getElementById('eliteSidebar');
  const overlay = document.getElementById('sidebarOverlay');
  document.getElementById('openSidebarBtn').onclick = () => {
    sidebar.classList.add('active');
    overlay.style.display = 'block';
  };
  overlay.onclick = () => {
    sidebar.classList.remove('active');
    overlay.style.display = 'none';
  };

  // تحميل APK
  document.getElementById('downloadApkLink').onclick = async (e) => {
    e.preventDefault();
    const apkSnap = await get(ref(db, 'system/apkUrl'));
    if (apkSnap.exists() && apkSnap.val()) {
      window.open(apkSnap.val(), '_blank');
    } else {
      alert('لم يتم رفع ملف التطبيق بعد من قبل المطور.');
    }
  };

  // تسجيل الخروج
  const logoutBtn = document.getElementById('logoutBtn');
  if (logoutBtn) {
    logoutBtn.onclick = (e) => {
      e.preventDefault();
      localStorage.removeItem('elite_user');
      location.href = 'auth';
    };
  }

  if (currentUser?.username) {
    update(ref(db, `users/${currentUser.username}`), { online: true, lastSeen: Date.now() });
    window.addEventListener('beforeunload', () => {
      update(ref(db, `users/${currentUser.username}`), { online: false, lastSeen: Date.now() });
    });
  }

  cleanOldFirebaseData();
  return { isPermaSup };
}
