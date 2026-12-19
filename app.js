import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import { getDatabase, ref, set, get, push, update, remove, onValue, onDisconnect } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-database.js";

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

// أيقونات نيونية ذهبية موحدة SVG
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
  permabans: `<svg class="neon-icon" viewBox="0 0 24 24" fill="none" stroke="#ffd700" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M5.6 5.6l12.8 12.8"/></svg>`,
  panel: `<svg class="neon-icon" viewBox="0 0 24 24" fill="none" stroke="#ffd700" stroke-width="2"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>`,
  bot: `<svg class="neon-icon" viewBox="0 0 24 24" fill="none" stroke="#ffd700" stroke-width="2"><rect x="4" y="7" width="16" height="12" rx="3"/><path d="M12 3v4M9 12h.01M15 12h.01M9 16h6"/></svg>`,
  download: `<svg class="neon-icon" viewBox="0 0 24 24" fill="none" stroke="#ffd700" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/></svg>`,
  logout: `<svg class="neon-icon" viewBox="0 0 24 24" fill="none" stroke="#ff4d6d" stroke-width="2"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/></svg>`
};

export const RANK_HIERARCHY = [
  "عضو", "متدرب", "حامل راية", "حامل بيرق", "ملازم", "تشيبوكاي", "عميد",
  "نواب الأدميرال", "الأدميرال", "نواب الدوق", "الدوق", "نواب الملك", "الملك",
  "نواب الچيروسي", "الچيروسي", "نواب المستشار", "المستشار", "المارشال",
  "نواب الماركيز", "الماركيز", "نائب بالاتينا", "بالاتينا", "نواب اللورد",
  "اللورد", "نائب الإمبراطور", "الإمبراطور", "المطور"
];

export function hasRankAtLeast(userRank, minRank) {
  return RANK_HIERARCHY.indexOf(userRank || "عضو") >= RANK_HIERARCHY.indexOf(minRank);
}

export function isDeveloperAccount(user) {
  if (!user) return false;
  const u = (user.username || '').toLowerCase();
  const p = (user.phone || '').replace(/\D/g, '');
  return user.rank === 'المطور' || u === 'zenon90' || p.endsWith('201117092028');
}

// شاشة كرات اللانهاية الذهبية والبنفسجية (∞)
export function getInfinityLoaderHTML(label = '') {
  return `
    <div class="infinity-wrapper">
      <div class="infinity-track">
        <span class="orb orb-gold"></span>
        <span class="orb orb-purple"></span>
      </div>
      ${label ? `<div class="infinity-label">${label}</div>` : ''}
    </div>
  `;
}

export function showGlobalLoader(label = '') {
  let loader = document.getElementById('eliteGlobalLoader');
  if (!loader) {
    loader = document.createElement('div');
    loader.id = 'eliteGlobalLoader';
    loader.className = 'global-loader-overlay';
    document.body.appendChild(loader);
  }
  loader.innerHTML = getInfinityLoaderHTML(label);
  loader.style.display = 'flex';
}

export function hideGlobalLoader() {
  const loader = document.getElementById('eliteGlobalLoader');
  if (loader) loader.style.display = 'none';
}

// ضغط الصور تلقائياً لسرعة الحفظ وتجنب حدود الحجم
export function compressImageFile(file, maxDim = 900, quality = 0.78) {
  return new Promise((resolve, reject) => {
    if (!file || !file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = reject;
      reader.readAsDataURL(file);
      return;
    }
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(url);
      let { width, height } = img;
      if (width > maxDim || height > maxDim) {
        if (width > height) {
          height = Math.round((height * maxDim) / width);
          width = maxDim;
        } else {
          width = Math.round((width * maxDim) / height);
          height = maxDim;
        }
      }
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, width, height);
      resolve(canvas.toDataURL('image/jpeg', quality));
    };
    img.onerror = reject;
    img.src = url;
  });
}

// الحصول على مفتاح GitHub الدائم
async function getStoredGithubToken() {
  let token = localStorage.getItem('elite_github_token');
  if (token) return token;
  const snap = await get(ref(db, 'system/githubToken'));
  if (snap.exists() && snap.val()) {
    token = snap.val();
    localStorage.setItem('elite_github_token', token);
    return token;
  }
  throw new Error("مفتاح GitHub غير مضبوط في لوحة تحكم المطور");
}

// رفع ملفات الوسائط إلى مستودع GitHub وإرجاع الرابط المباشر
export async function uploadMediaToGithub(file, pathPrefix = 'media/file') {
  const token = await getStoredGithubToken();
  const repo = "zenon90/elite.storage";
  const ext = (file.name.split('.').pop() || 'bin').toLowerCase();
  const filePath = `${pathPrefix}.${ext}`;

  let base64Content = '';
  if (file.type.startsWith('image/')) {
    const dataUrl = await compressImageFile(file);
    base64Content = dataUrl.split(',')[1];
  } else {
    base64Content = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result.split(',')[1]);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }

  const url = `https://api.github.com/repos/${repo}/contents/${filePath}`;
  const headers = {
    "Authorization": `Bearer ${token}`,
    "Accept": "application/vnd.github.v3+json",
    "Content-Type": "application/json"
  };

  let existingSha = null;
  const checkRes = await fetch(url, { headers });
  if (checkRes.ok) {
    const checkData = await checkRes.json();
    existingSha = checkData.sha;
  }

  const res = await fetch(url, {
    method: "PUT",
    headers,
    body: JSON.stringify({
      message: `Upload ${filePath}`,
      content: base64Content,
      ...(existingSha ? { sha: existingSha } : {})
    })
  });

  if (!res.ok) {
    const errObj = await res.json().catch(() => ({}));
    throw new Error(errObj.message || `خطأ GitHub (${res.status})`);
  }

  return `https://raw.githubusercontent.com/${repo}/main/${filePath}`;
}

// التخزين السحابي المنظم في GitHub API
export async function githubStorage(action, fileName, contentData = null) {
  const token = await getStoredGithubToken();
  const repo = "zenon90/elite.storage";
  const url = `https://api.github.com/repos/${repo}/contents/${fileName}`;
  const headers = {
    "Authorization": `Bearer ${token}`,
    "Accept": "application/vnd.github.v3+json",
    "Content-Type": "application/json"
  };

  if (action === "get") {
    const res = await fetch(url, { headers });
    if (res.status === 404) return null;
    if (!res.ok) throw new Error(`خطأ قراءة GitHub: ${res.status}`);
    const data = await res.json();
    const decoded = decodeURIComponent(escape(atob(data.content.replace(/\n/g, ''))));
    const parsed = JSON.parse(decoded);
    localStorage.setItem(`elite_gh_cache_${fileName}`, JSON.stringify(parsed));
    return { data: parsed, sha: data.sha };
  }

  if (action === "save") {
    const existing = await githubStorage("get", fileName).catch(() => null);
    const encoded = btoa(unescape(encodeURIComponent(JSON.stringify(contentData, null, 2))));
    const body = {
      message: `Update ${fileName} via ELITE`,
      content: encoded,
      ...(existing?.sha ? { sha: existing.sha } : {})
    };
    const res = await fetch(url, { method: "PUT", headers, body: JSON.stringify(body) });
    if (!res.ok) {
      const errJson = await res.json().catch(() => ({}));
      throw new Error(errJson.message || `خطأ حفظ GitHub: ${res.status}`);
    }
    localStorage.setItem(`elite_gh_cache_${fileName}`, JSON.stringify(contentData));
    return await res.json();
  }
}

export function getCachedGithubData(fileName) {
  try {
    return JSON.parse(localStorage.getItem(`elite_gh_cache_${fileName}`) || 'null');
  } catch (e) {
    return null;
  }
}

// شاشة الحظر بالنيون الذهبي 🚫
export function renderBannedScreen() {
  document.body.innerHTML = `
    <div style="min-height:100vh;display:flex;flex-direction:column;align-items:center;justify-content:center;background:#050308;text-align:center;padding:24px;">
      <svg width="130" height="130" viewBox="0 0 100 100" style="filter:drop-shadow(0 0 18px #ffd700);margin-bottom:22px;">
        <circle cx="50" cy="50" r="42" fill="none" stroke="#ffd700" stroke-width="7"/>
        <line x1="21" y1="21" x2="79" y2="79" stroke="#ffd700" stroke-width="7" stroke-linecap="round"/>
      </svg>
      <h1 style="color:#ffd700;font-size:1.6rem;text-shadow:0 0 14px rgba(255,215,0,0.65);margin-bottom:14px;">
        تم حظر حسابك من المملكة .
      </h1>
      <button onclick="localStorage.removeItem('elite_user');location.href='auth';" class="btn-gold" style="margin-top:12px;">
        تسجيل الخروج
      </button>
    </div>
  `;
}

// حذف المنشورات والرسائل الأقدم من 7 أيام تلقائياً
export async function cleanOldFirebaseData() {
  const sevenDaysMs = 7 * 24 * 60 * 60 * 1000;
  const now = Date.now();
  const paths = ['news', 'adminPosts', 'privateMessages'];

  for (const path of paths) {
    const snap = await get(ref(db, path)).catch(() => null);
    if (snap && snap.exists()) {
      snap.forEach(child => {
        const val = child.val();
        if (val && val.timestamp && (now - val.timestamp) > sevenDaysMs) {
          remove(ref(db, `${path}/${child.key}`)).catch(() => {});
        }
      });
    }
  }
}

// تشغيل الصوت الخلفي المستمر بدون تقطع
function initPersistentAudio() {
  if (document.getElementById('floatingAudioBtn')) return;

  const audio = document.createElement('audio');
  audio.id = 'eliteBgAudio';
  audio.src = 'audio.mp3';
  audio.loop = true;
  audio.preload = 'auto';
  document.body.appendChild(audio);

  const btn = document.createElement('button');
  btn.id = 'floatingAudioBtn';
  btn.className = 'floating-audio-btn';
  btn.title = 'تشغيل / إيقاف الصوت';
  btn.innerHTML = `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#ffd700" stroke-width="2.2"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg>`;
  document.body.appendChild(btn);

  const savedTime = parseFloat(sessionStorage.getItem('elite_audio_time') || '0');
  const wasPlaying = sessionStorage.getItem('elite_audio_playing') === 'true';

  if (savedTime > 0) {
    audio.currentTime = savedTime;
  }

  const updateBtnState = (playing) => {
    if (playing) {
      btn.classList.add('playing');
      btn.innerHTML = `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#ffd700" stroke-width="2.2"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg>`;
    } else {
      btn.classList.remove('playing');
      btn.innerHTML = `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#ffd700" stroke-width="2.2"><polygon points="6 4 20 12 6 20 6 4"/></svg>`;
    }
  };

  if (wasPlaying) {
    audio.play().then(() => updateBtnState(true)).catch(() => updateBtnState(false));
  } else {
    updateBtnState(false);
  }

  setInterval(() => {
    if (!audio.paused) {
      sessionStorage.setItem('elite_audio_time', audio.currentTime.toString());
    }
  }, 400);

  btn.onclick = () => {
    if (audio.paused) {
      audio.play().then(() => {
        sessionStorage.setItem('elite_audio_playing', 'true');
        updateBtnState(true);
      }).catch(() => {
        alert('تأكد من وجود ملف audio.mp3 في المستودع.');
      });
    } else {
      audio.pause();
      sessionStorage.setItem('elite_audio_playing', 'false');
      updateBtnState(false);
    }
  };
}

// التنقل السلس السريع مع عرض كرات اللانهاية واستمرار الصوت
function enableSmoothNavigation() {
  document.addEventListener('click', async (e) => {
    const link = e.target.closest('a[href]');
    if (!link) return;
    const href = link.getAttribute('href');
    if (!href || href.startsWith('#') || href.startsWith('http') || href.startsWith('mailto:') || link.target === '_blank' || link.id === 'downloadApkLink') return;

    e.preventDefault();
    showGlobalLoader();

    const audio = document.getElementById('eliteBgAudio');
    if (audio && !audio.paused) {
      sessionStorage.setItem('elite_audio_time', audio.currentTime.toString());
      sessionStorage.setItem('elite_audio_playing', 'true');
    }

    const targetUrl = href.includes('.') || href.includes('?') ? href : `${href}.html`;
    try {
      const res = await fetch(targetUrl);
      if (!res.ok) {
        location.href = href;
        return;
      }
      const htmlText = await res.text();
      const parser = new DOMParser();
      const doc = parser.parseFromString(htmlText, 'text/html');

      history.pushState({}, '', href);
      document.title = doc.title;

      const newMain = doc.querySelector('main');
      const oldMain = document.querySelector('main');
      if (newMain && oldMain) {
        oldMain.replaceWith(newMain);
      } else {
        location.href = href;
        return;
      }

      document.querySelectorAll('.dynamic-page-script').forEach(s => s.remove());
      for (const oldScript of doc.querySelectorAll('script')) {
        const s = document.createElement('script');
        s.className = 'dynamic-page-script';
        if (oldScript.type) s.type = oldScript.type;
        if (oldScript.src) {
          if (oldScript.src.includes('app.js')) continue;
          s.src = oldScript.src;
        } else {
          s.textContent = oldScript.textContent.replace(/initLayout\([^)]*\);?/g, '');
        }
        document.body.appendChild(s);
      }

      window.scrollTo({ top: 0, behavior: 'instant' });
      setTimeout(hideGlobalLoader, 180);
    } catch (err) {
      location.href = href;
    }
  });
}

// بناء الواجهة العامة والصلاحيات اللحظية
export function initLayout(activePage = 'index') {
  let currentUser = JSON.parse(localStorage.getItem('elite_user') || 'null');

  if (currentUser && isDeveloperAccount(currentUser)) {
    currentUser.rank = 'المطور';
    localStorage.setItem('elite_user', JSON.stringify(currentUser));
  }

  if (currentUser?.banned) {
    renderBannedScreen();
    return;
  }

  const userRank = currentUser?.rank || 'عضو';
  const isRanked = userRank !== 'عضو';
  const isFlagBearerPlus = hasRankAtLeast(userRank, 'حامل بيرق');
  const isHighLeader = ['الإمبراطور', 'نائب الإمبراطور', 'المطور'].includes(userRank);
  const isDev = isDeveloperAccount(currentUser);
  const isPermaBanMod = currentUser?.mods?.permabans || isHighLeader || isDev;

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
        <div style="font-size:0.85rem;color:var(--purple-light);margin-top:4px;">${currentUser ? currentUser.name : 'زائر'} (${userRank})</div>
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
        ${isPermaBanMod ? `<a href="permabans" class="nav-item ${activePage === 'permabans' ? 'active' : ''}">${NeonIcons.permabans} المؤبدات</a>` : ''}
        <a href="elite.apk" download="elite.apk" id="downloadApkLink" class="nav-item">${NeonIcons.download} تثبيت التطبيق</a>
        ${isHighLeader ? `<a href="empire-panel" class="nav-item ${activePage === 'empire-panel' ? 'active' : ''}">${NeonIcons.panel} لوحة تحكم الإمبراطورية</a>` : ''}
        ${isDev ? `<a href="dev-panel" class="nav-item ${activePage === 'dev-panel' ? 'active' : ''}">${NeonIcons.panel} لوحة تحكم المطور</a>` : ''}
        ${isDev ? `<a href="bot-panel" class="nav-item ${activePage === 'bot-panel' ? 'active' : ''}">${NeonIcons.bot} لوحة تحكم البوت</a>` : ''}
        ${currentUser ? `<a href="#" id="logoutBtn" class="nav-item" style="color:#ff4d6d;">${NeonIcons.logout} تسجيل الخروج</a>` : `<a href="auth" class="nav-item">${NeonIcons.home} تسجيل الدخول</a>`}
      </nav>
    </aside>
  `;

  const footerHTML = `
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

  // تحميل ملف elite.apk الموجود مباشرة في المستودع
  document.getElementById('downloadApkLink').onclick = async (e) => {
    e.preventDefault();
    showGlobalLoader('جاري التحقق من ملف التطبيق...');
    try {
      const checkRes = await fetch('elite.apk', { method: 'HEAD' });
      hideGlobalLoader();
      if (checkRes.ok) {
        const a = document.createElement('a');
        a.href = 'elite.apk';
        a.download = 'elite.apk';
        document.body.appendChild(a);
        a.click();
        a.remove();
      } else {
        alert('ملف التطبيق elite.apk غير موجود حالياً في المستودع.');
      }
    } catch (err) {
      hideGlobalLoader();
      window.open('elite.apk', '_blank');
    }
  };

  const logoutBtn = document.getElementById('logoutBtn');
  if (logoutBtn) {
    logoutBtn.onclick = (e) => {
      e.preventDefault();
      localStorage.removeItem('elite_user');
      location.href = 'auth';
    };
  }

  // متصل وآخر ظهور لحظياً عبر Firebase (.info/connected + onDisconnect)
  if (currentUser?.username) {
    const userRef = ref(db, `users/${currentUser.username}`);
    const connectedRef = ref(db, '.info/connected');

    onValue(connectedRef, (snap) => {
      if (snap.val() === true) {
        onDisconnect(userRef).update({
          online: false,
          lastSeen: Date.now()
        });
        update(userRef, {
          online: true,
          lastSeen: Date.now()
        }).catch(() => {});
      }
    });

    onValue(userRef, (snap) => {
      if (!snap.exists()) {
        localStorage.removeItem('elite_user');
        location.href = 'auth';
        return;
      }
      const freshData = snap.val();
      if (freshData.banned) {
        renderBannedScreen();
        return;
      }
      if (isDeveloperAccount(freshData)) freshData.rank = 'المطور';
      localStorage.setItem('elite_user', JSON.stringify(freshData));
    });
  }

  initPersistentAudio();
  enableSmoothNavigation();
  cleanOldFirebaseData();
}
