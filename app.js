import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getDatabase, ref, set, get, push, update, remove, onValue } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js";

const firebaseConfig = {
  apiKey: "AIzaSyAos4Ozh2jgsPLOj7RXp8mmdOdhuSM1wCM",
  authDomain: "elite-20b16.firebaseapp.com",
  projectId: "elite-20b16",
  storageBucket: "elite-20b16.firebasestorage.app",
  messagingSenderId: "977157837636",
  appId: "1:977157837636:web:f153e2b8c7f77f6e547d11",
  measurementId: "G-TYJ92CBJ3K",
  databaseURL: "https://elite-20b16-default-rtdb.firebaseio.com/"
};

const app = initializeApp(firebaseConfig);
export const db = getDatabase(app);
export { ref, set, get, push, update, remove, onValue };

export const DEV_PHONE = "201117092028";
export const DEV_PASS = "zenfar1357924682058";
export const GITHUB_REPO = "zenon90/elite.storage";

export const ADMIN_ALLOWED_RANKS = [
  "الإمبراطور", "نائب الإمبراطور",
  "اللورد", "نواب اللورد", "بالاتينا", "نائب بالاتينا", "الماركيز", "نواب الماركيز", "المارشال", "المستشار", "نواب المستشار",
  "الچيروسي", "نواب الچيروسي", "الملك", "نواب الملك", "الدوق", "نواب الدوق",
  "الأدميرال", "نواب الأدميرال", "عميد", "تشيبوكاي", "ملازم", "حامل بيرق"
];

export const NEON_ICONS = {
  home: `<svg class="neon-icon" viewBox="0 0 24 24"><path d="M3 10.5L12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1v-9.5z"/></svg>`,
  ranks: `<svg class="neon-icon neon-icon-gold" viewBox="0 0 24 24"><path d="M3 18h18M4 15l2-9 6 4 6-4 2 9H4z"/></svg>`,
  guilds: `<svg class="neon-icon" viewBox="0 0 24 24"><path d="M12 2L4 5v6.09c0 5.05 3.41 9.76 8 10.91 4.59-1.15 8-5.86 8-10.91V5l-8-3z"/></svg>`,
  news: `<svg class="neon-icon" viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="16" rx="2"/><line x1="7" y1="8" x2="17" y2="8"/><line x1="7" y1="12" x2="17" y2="12"/><line x1="7" y1="16" x2="12" y2="16"/></svg>`,
  admin: `<svg class="neon-icon neon-icon-gold" viewBox="0 0 24 24"><path d="M14.5 3.5L20.5 9.5M9.5 14.5L3.5 20.5M14.5 9.5L9.5 14.5M18 3l3 3-9 9-3-3 9-9z"/></svg>`,
  chats: `<svg class="neon-icon" viewBox="0 0 24 24"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/></svg>`,
  forms: `<svg class="neon-icon" viewBox="0 0 24 24"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="8" y1="13" x2="16" y2="13"/><line x1="8" y1="17" x2="13" y2="17"/></svg>`,
  rules: `<svg class="neon-icon neon-icon-gold" viewBox="0 0 24 24"><path d="M12 3v18M5 7h14M5 7l-2 5h4l-2-5zm14 0l-2 5h4l-2-5z"/></svg>`,
  bank: `<svg class="neon-icon neon-icon-gold" viewBox="0 0 24 24"><polygon points="12 2 2 7 22 7 12 2"/><line x1="6" y1="10" x2="6" y2="17"/><line x1="10" y1="10" x2="10" y2="17"/><line x1="14" y1="10" x2="14" y2="17"/><line x1="18" y1="10" x2="18" y2="17"/><rect x="2" y="19" width="20" height="3"/></svg>`,
  install: `<svg class="neon-icon" viewBox="0 0 24 24"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>`,
  empirePanel: `<svg class="neon-icon neon-icon-gold" viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>`,
  devPanel: `<svg class="neon-icon" viewBox="0 0 24 24"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg>`,
  botPanel: `<svg class="neon-icon" viewBox="0 0 24 24"><rect x="3" y="8" width="18" height="12" rx="3"/><circle cx="9" cy="14" r="1.5"/><circle cx="15" cy="14" r="1.5"/><line x1="12" y1="2" x2="12" y2="8"/></svg>`,
  logout: `<svg class="neon-icon" style="stroke:#ff2a5f" viewBox="0 0 24 24"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>`,
  menu: `<svg class="neon-icon" viewBox="0 0 24 24"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg>`,
  music: `<svg class="neon-icon neon-icon-gold" viewBox="0 0 24 24"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg>`,
  user: `<svg class="neon-icon" viewBox="0 0 24 24"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>`,
  settings: `<svg class="neon-icon" viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M12 1v4M12 19v4M4.22 4.22l2.83 2.83M16.95 16.95l2.83 2.83M1 12h4M19 12h4M4.22 19.78l2.83-2.83M16.95 7.05l2.83-2.83"/></svg>`,
  clip: `<svg class="neon-icon" viewBox="0 0 24 24"><path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48"/></svg>`,
  send: `<svg class="neon-icon neon-icon-gold" viewBox="0 0 24 24"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>`,
  copy: `<svg class="neon-icon" viewBox="0 0 24 24"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>`,
  qr: `<svg class="neon-icon neon-icon-gold" viewBox="0 0 24 24"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><path d="M14 14h3v3h-3zM18 18h3v3h-3zM14 19h2v2h-2zM19 14h2v2h-2z"/></svg>`
};

export async function getCurrentUser() {
  const uid = localStorage.getItem("elite_uid");
  if (!uid) return null;
  if (uid === DEV_PHONE) {
    const snap = await get(ref(db, `users/${DEV_PHONE}`));
    const data = snap.exists() ? snap.val() : {};
    return {
      phone: DEV_PHONE,
      username: data.username || "zenon90",
      name: data.name || "المطور زينون",
      avatar: data.avatar || "https://ui-avatars.com/api/?name=Z&background=1e0b36&color=ffd700",
      rank: "المطور",
      isDev: true,
      ...data
    };
  }
  const snap = await get(ref(db, `users/${uid}`));
  if (!snap.exists()) return null;
  const user = snap.val();
  if (user.banned) {
    localStorage.removeItem("elite_uid");
    alert("تم حظر حسابك من إمبراطورية إيليت.");
    location.href = "auth.html";
    return null;
  }
  return user;
}

export function hasAdminAccess(user) {
  if (!user) return false;
  if (user.isDev || user.phone === DEV_PHONE) return true;
  if (user.isAdminMod) return true;
  return ADMIN_ALLOWED_RANKS.includes(user.rank);
}

export function isRankedMember(user) {
  if (!user) return false;
  if (user.isDev || user.phone === DEV_PHONE) return true;
  return Boolean(user.rank && user.rank !== "عضو" && user.rank !== "");
}

export function hasEmpireControl(user, emperorData) {
  if (!user) return false;
  if (user.isDev || user.phone === DEV_PHONE) return true;
  if (emperorData?.emperor?.username === user.username) return true;
  if (emperorData?.vice?.username === user.username) return true;
  return false;
}

export async function getGithubToken() {
  const snap = await get(ref(db, "config/githubToken"));
  return snap.exists() ? snap.val() : null;
}

export async function readGithubJson(filePath, defaultValue = []) {
  try {
    const token = await getGithubToken();
    const headers = { "Accept": "application/vnd.github.v3+json" };
    if (token) headers["Authorization"] = `Bearer ${token}`;
    const res = await fetch(`https://api.github.com/repos/${GITHUB_REPO}/contents/${filePath}?t=${Date.now()}`, { headers });
    if (!res.ok) return defaultValue;
    const data = await res.json();
    const decoded = decodeURIComponent(escape(atob(data.content.replace(/\n/g, ""))));
    return JSON.parse(decoded);
  } catch (e) {
    console.error("GitHub Read Error:", e);
    return defaultValue;
  }
}

export async function writeGithubJson(filePath, jsonData, commitMsg = "Update ELITE storage") {
  const token = await getGithubToken();
  if (!token) throw new Error("يرجى تعيين مفتاح GitHub من لوحة تحكم المطور أولاً.");

  const url = `https://api.github.com/repos/${GITHUB_REPO}/contents/${filePath}`;
  let sha = null;
  const check = await fetch(url, {
    headers: { "Authorization": `Bearer ${token}`, "Accept": "application/vnd.github.v3+json" }
  });
  if (check.ok) {
    const existing = await check.json();
    sha = existing.sha;
  }

  const contentBase64 = btoa(unescape(encodeURIComponent(JSON.stringify(jsonData, null, 2))));
  const body = { message: commitMsg, content: contentBase64 };
  if (sha) body.sha = sha;

  const res = await fetch(url, {
    method: "PUT",
    headers: {
      "Authorization": `Bearer ${token}`,
      "Accept": "application/vnd.github.v3+json",
      "Content-Type": "application/json"
    },
    body: JSON.stringify(body)
  });
  if (!res.ok) throw new Error("فشل الحفظ في مستودع GitHub. تأكد من صلاحيات المفتاح.");
  return true;
}

export async function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export async function cleanOldFirebaseMessages() {
  const sevenDaysMs = 7 * 24 * 60 * 60 * 1000;
  const now = Date.now();
  const paths = ["posts", "adminPosts", "privateChats"];
  for (const p of paths) {
    const snap = await get(ref(db, p));
    if (!snap.exists()) continue;
    snap.forEach(child => {
      const val = child.val();
      if (val.timestamp && now - val.timestamp > sevenDaysMs) {
        remove(ref(db, `${p}/${child.key}`));
      }
    });
  }
}

export function triggerNotification(title, body) {
  if ("Notification" in window && Notification.permission === "granted") {
    new Notification(title, { body, icon: "https://ui-avatars.com/api/?name=E&background=1e0b36&color=ffd700" });
  }
}

export async function initLayout(activePage = "home") {
  const user = await getCurrentUser();
  if (!user && !location.pathname.endsWith("auth.html")) {
    location.href = "auth.html";
    return null;
  }
  if (!user) return null;

  update(ref(db, `users/${user.phone}`), { online: true, lastSeen: Date.now() });
  window.addEventListener("beforeunload", () => {
    update(ref(db, `users/${user.phone}`), { online: false, lastSeen: Date.now() });
  });

  if ("Notification" in window && Notification.permission === "default") {
    Notification.requestPermission();
  }

  const emperorData = await readGithubJson("emperor.json", {});
  const isDev = user.isDev || user.phone === DEV_PHONE;
  const isEmpireAdmin = hasEmpireControl(user, emperorData);
  const canSeeAdmin = hasAdminAccess(user);
  const canSeeForms = isRankedMember(user);

  const topbarHTML = `
    <header class="topbar">
      <button class="menu-btn" id="openSidebarBtn" aria-label="القائمة">${NEON_ICONS.menu}</button>
      <div class="topbar-title">⚜️ ELITE ⚜️</div>
      <img src="${user.avatar || 'https://ui-avatars.com/api/?name=' + encodeURIComponent(user.name || 'E') + '&background=1e0b36&color=ffd700'}" class="topbar-avatar" onclick="location.href='profile.html?u=${encodeURIComponent(user.username)}'" alt="الملف الشخصي">
    </header>
    <div class="sidebar-overlay" id="sidebarOverlay"></div>
    <aside class="sidebar" id="sidebarMenu">
      <div class="sidebar-header">
        <div style="color:var(--gold-bright);font-weight:900;font-size:1.2rem;">⚜️ ELITE EMPIRE ⚜️</div>
        <div style="color:var(--neon-pink);font-size:0.85rem;margin-top:4px;">${user.name} (@${user.username})</div>
      </div>
      <a href="index.html" class="nav-item ${activePage === 'home' ? 'active' : ''}">${NEON_ICONS.home}<span>الشاشة الرئيسية</span></a>
      <a href="ranks.html" class="nav-item ${activePage === 'ranks' ? 'active' : ''}">${NEON_ICONS.ranks}<span>الرتب</span></a>
      <a href="guilds.html" class="nav-item ${activePage === 'guilds' ? 'active' : ''}">${NEON_ICONS.guilds}<span>النقابات</span></a>
      <a href="news.html" class="nav-item ${activePage === 'news' ? 'active' : ''}">${NEON_ICONS.news}<span>الصحيفة</span></a>
      ${canSeeAdmin ? `<a href="admin.html" class="nav-item ${activePage === 'admin' ? 'active' : ''}">${NEON_ICONS.admin}<span>الأدمن</span></a>` : ''}
      <a href="chats.html" class="nav-item ${activePage === 'chats' ? 'active' : ''}">${NEON_ICONS.chats}<span>المحادثات</span></a>
      ${canSeeForms ? `<a href="forms.html" class="nav-item ${activePage === 'forms' ? 'active' : ''}">${NEON_ICONS.forms}<span>الإستمارات</span></a>` : ''}
      <a href="rules.html" class="nav-item ${activePage === 'rules' ? 'active' : ''}">${NEON_ICONS.rules}<span>القوانين</span></a>
      <a href="bank.html" class="nav-item ${activePage === 'bank' ? 'active' : ''}">${NEON_ICONS.bank}<span>البنك</span></a>
      <a href="#" id="installApkLink" class="nav-item">${NEON_ICONS.install}<span>تثبيت التطبيق</span></a>
      ${isEmpireAdmin ? `<a href="empire-panel.html" class="nav-item ${activePage === 'empire-panel' ? 'active' : ''}">${NEON_ICONS.empirePanel}<span>لوحة تحكم الإمبراطورية</span></a>` : ''}
      ${isDev ? `<a href="dev-panel.html" class="nav-item ${activePage === 'dev-panel' ? 'active' : ''}">${NEON_ICONS.devPanel}<span>لوحة تحكم المطور</span></a>` : ''}
      ${isDev ? `<a href="bot-panel.html" class="nav-item ${activePage === 'bot-panel' ? 'active' : ''}">${NEON_ICONS.botPanel}<span>لوحة تحكم البوت</span></a>` : ''}
      <div id="logoutBtn" class="nav-item">${NEON_ICONS.logout}<span style="color:#ff8aa8;">تسجيل الخروج</span></div>
    </aside>
  `;

  const footerHTML = `
    <button class="floating-audio-btn" id="audioToggleBtn" title="تشغيل/إيقاف الموسيقى">${NEON_ICONS.music}</button>
    <audio id="bgMusic" src="audio.mp3" loop preload="auto"></audio>
    <footer class="glass-footer">
        <a href="https://wa.me/201117092028" target="_blank" class="blackhole-section">
            <svg class="blackhole-svg" viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">
                <ellipse cx="100" cy="100" rx="85" ry="26" fill="none" stroke="#e08aff" stroke-width="3" transform="rotate(-20 100 100)" />
                <ellipse cx="100" cy="100" rx="70" ry="20" fill="none" stroke="#b026ff" stroke-width="2" transform="rotate(-20 100 100)" />
                <circle cx="100" cy="100" r="36" fill="#000000" stroke="#d46bff" stroke-width="2.5" />
            </svg>
            <span class="dev-link-text">التواصل مع المطور للشكاوى و الإقتراحات</span>
        </a>
        <div class="footer-rights">جميع الحقوق محفوظة ELITE EMPIRE ☑</div>
    </footer>
  `;

  document.body.insertAdjacentHTML("afterbegin", topbarHTML);
  document.body.insertAdjacentHTML("beforeend", footerHTML);

  const sidebar = document.getElementById("sidebarMenu");
  const overlay = document.getElementById("sidebarOverlay");
  document.getElementById("openSidebarBtn").onclick = () => {
    sidebar.classList.add("active");
    overlay.classList.add("active");
  };
  overlay.onclick = () => {
    sidebar.classList.remove("active");
    overlay.classList.remove("active");
  };

  document.getElementById("installApkLink").onclick = async (e) => {
    e.preventDefault();
    const apkSnap = await get(ref(db, "config/apkData"));
    if (apkSnap.exists() && apkSnap.val()?.url) {
      const a = document.createElement("a");
      a.href = apkSnap.val().url;
      a.download = apkSnap.val().name || "ELITE.apk";
      a.click();
    } else {
      alert("لم يتم رفع ملف التطبيق APK بعد من لوحة تحكم المطور.");
    }
  };

  document.getElementById("logoutBtn").onclick = () => {
    localStorage.removeItem("elite_uid");
    location.href = "auth.html";
  };

  const audio = document.getElementById("bgMusic");
  const audioBtn = document.getElementById("audioToggleBtn");
  const isPausedByUser = localStorage.getItem("elite_audio_paused") === "true";

  if (!isPausedByUser) {
    audio.play().then(() => audioBtn.classList.add("playing")).catch(() => {
      document.body.addEventListener("click", () => {
        if (localStorage.getItem("elite_audio_paused") !== "true" && audio.paused) {
          audio.play().then(() => audioBtn.classList.add("playing")).catch(() => {});
        }
      }, { once: true });
    });
  }

  audioBtn.onclick = () => {
    if (audio.paused) {
      audio.play();
      audioBtn.classList.add("playing");
      localStorage.setItem("elite_audio_paused", "false");
    } else {
      audio.pause();
      audioBtn.classList.remove("playing");
      localStorage.setItem("elite_audio_paused", "true");
    }
  };

  cleanOldFirebaseMessages();
  return { user, emperorData, isDev, isEmpireAdmin, canSeeAdmin, canSeeForms };
}
