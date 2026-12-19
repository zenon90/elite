import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import { getDatabase, ref, set, get, push, update, remove, onValue, onDisconnect, runTransaction } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-database.js";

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

// أنيميشن التحميل: كرتان ذهبية وبنفسجية تدوران على مسار علامة اللانهاية ∞
export const InfinityLoader = `
  <div class="infinity-loader-box">
    <svg class="infinity-svg" viewBox="0 0 120 60" xmlns="http://www.w3.org/2000/svg">
      <path id="infTrack" d="M30,30 C30,12 52,12 60,30 C68,48 90,48 90,30 C90,12 68,12 60,30 C52,48 30,48 30,30 Z"
            fill="none" stroke="rgba(255,215,0,0.22)" stroke-width="2" />
      <circle r="6.5" class="orb-gold">
        <animateMotion dur="1.5s" repeatCount="indefinite">
          <mpath href="#infTrack"/>
        </animateMotion>
      </circle>
      <circle r="6.5" class="orb-purple">
        <animateMotion dur="1.5s" begin="-0.75s" repeatCount="indefinite">
          <mpath href="#infTrack"/>
        </animateMotion>
      </circle>
    </svg>
  </div>
`;

export function showGlobalLoader() {
  let div = document.getElementById('globalInfLoader');
  if (!div) {
    div = document.createElement('div');
    div.id = 'globalInfLoader';
    div.style.cssText = 'position:fixed;inset:0;background:rgba(6,4,10,0.78);backdrop-filter:blur(4px);z-index:99999;display:flex;align-items:center;justify-content:center;';
    div.innerHTML = InfinityLoader;
    document.body.appendChild(div);
  }
  div.style.display = 'flex';
}

export function hideGlobalLoader() {
  const el = document.getElementById('globalInfLoader');
  if (el) el.remove();
}

// شاشة الحظر بالنيون الذهبي
export function renderBannedScreen() {
  document.body.innerHTML = `
    <div style="min-height:100vh;background:radial-gradient(circle at center, #1a0b2e 0%, #050308 85%);display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:24px;direction:rtl;">
      <svg width="135" height="135" viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" style="filter:drop-shadow(0 0 18px #ffd700) drop-shadow(0 0 32px rgba(255,215,0,0.65));margin-bottom:24px;">
        <circle cx="50" cy="50" r="42" stroke="#ffd700" stroke-width="7"/>
        <line x1="21" y1="21" x2="79" y2="79" stroke="#ffd700" stroke-width="7" stroke-linecap="round"/>
      </svg>
      <h1 style="color:#ffd700;font-size:1.75rem;font-weight:bold;text-shadow:0 0 14px rgba(255,215,0,0.75);margin-bottom:20px;">
        تم حظر حسابك من المملكة .
      </h1>
      <button onclick="localStorage.removeItem('elite_user');location.href='auth';" style="background:linear-gradient(135deg,#ffd700,#b8860b);color:#000;border:none;padding:12px 26px;border-radius:12px;font-weight:bold;cursor:pointer;box-shadow:0 0 15px rgba(255,215,0,0.6);">
        العودة لتسجيل الدخول
      </button>
    </div>
  `;
}

// تحويل أي File أو Blob إلى Base64 DataURL
function fileToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => resolve(e.target.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

// ضغط الصور تلقائياً (يقبل File أو String DataURL)
export function compressImageFile(fileOrStr, maxWidth = 850, quality = 0.78) {
  return new Promise((resolve, reject) => {
    if (!fileOrStr) return resolve('');
    if (typeof fileOrStr === 'string' && !fileOrStr.startsWith('data:')) return resolve(fileOrStr);

    const processSrc = (src) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let w = img.width;
        let h = img.height;
        if (w > maxWidth) {
          h = Math.round((h * maxWidth) / w);
          w = maxWidth;
        }
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.onerror = reject;
      img.src = src;
    };

    if (typeof fileOrStr === 'string') {
      processSrc(fileOrStr);
    } else {
      fileToDataUrl(fileOrStr).then(processSrc).catch(reject);
    }
  });
}

// جلب مفتاح GitHub من Firebase أو الذاكرة المحلية مع التحديث الدائم
export async function getGithubToken() {
  try {
    const snap = await get(ref(db, 'system/githubToken'));
    if (snap.exists() && snap.val()) {
      const tk = String(snap.val()).trim();
      localStorage.setItem('elite_gh_token', tk);
      return tk;
    }
  } catch (e) {}
  return (localStorage.getItem('elite_gh_token') || '').trim();
}

// رفع ملف وسائط إلى GitHub (يقبل File أو Blob أو Base64 String)
export async function uploadMediaToGithub(inputData, prefix = 'media') {
  if (!inputData) return '';

  let base64DataUrl = inputData;
  if (inputData instanceof File || inputData instanceof Blob) {
    if (inputData.type && inputData.type.startsWith('image/')) {
      base64DataUrl = await compressImageFile(inputData);
    } else {
      base64DataUrl = await fileToDataUrl(inputData);
    }
  }

  if (typeof base64DataUrl !== 'string' || !base64DataUrl.startsWith('data:')) {
    return typeof base64DataUrl === 'string' ? base64DataUrl : '';
  }

  const token = await getGithubToken();
  if (!token) throw new Error("مفتاح GitHub غير محفوظ! أدخله في لوحة المطور أولاً.");

  const matches = base64DataUrl.match(/^data:([^;]+);base64,(.+)$/);
  if (!matches) return base64DataUrl;

  const mime = matches[1];
  const base64Content = matches[2];
  const ext = mime.includes('video') ? 'mp4' : (mime.includes('png') ? 'png' : 'jpg');
  const filePath = `media/${prefix}_${Date.now()}_${Math.floor(Math.random() * 999)}.${ext}`;

  const repo = "zenon90/elite.storage";
  const url = `https://api.github.com/repos/${repo}/contents/${filePath}`;

  const res = await fetch(url, {
    method: "PUT",
    headers: {
      "Authorization": `Bearer ${token}`,
      "Accept": "application/vnd.github.v3+json",
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      message: `Upload ${filePath}`,
      content: base64Content
    })
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(`فشل رفع الوسائط (${res.status}): ${err.message || 'تحقق من صلاحية المفتاح'}`);
  }

  return `https://raw.githubusercontent.com/${repo}/main/${filePath}`;
}

// التخزين السحابي في GitHub API + نسخة احتياطية فورية في Firebase لضمان الاستدعاء الدائم والسريع
export async function githubStorage(action, fileName, contentData = null) {
  const safeKey = fileName.replace(/[^a-zA-Z0-9_-]/g, '_');
  const token = await getGithubToken();
  const repo = "zenon90/elite.storage";
  const url = `https://api.github.com/repos/${repo}/contents/${fileName}`;

  if (action === "get") {
    // 1. محاولة الجلب المباشر من GitHub API
    if (token) {
      try {
        const res = await fetch(`${url}?t=${Date.now()}`, {
          headers: {
            "Authorization": `Bearer ${token}`,
            "Accept": "application/vnd.github.v3+json"
          }
        });
        if (res.ok) {
          const data = await res.json();
          let parsedData;
          if (!data.content && data.download_url) {
            const rawRes = await fetch(`${data.download_url}?t=${Date.now()}`);
            parsedData = await rawRes.json();
          } else {
            const decoded = decodeURIComponent(escape(atob(data.content.replace(/
/g, ''))));
            parsedData = JSON.parse(decoded);
          }
          try { localStorage.setItem(`gh_cache_${fileName}`, JSON.stringify(parsedData)); } catch (e) {}
          set(ref(db, `storageMirror/${safeKey}`), parsedData).catch(() => {});
          return { data: parsedData, sha: data.sha };
        }
      } catch (e) {}
    }

    // 2. الاستدعاء الاحتياطي من مرآة Firebase السريعة في حال عدم توفر المفتاح أو تأخر GitHub
    try {
      const mirrorSnap = await get(ref(db, `storageMirror/${safeKey}`));
      if (mirrorSnap.exists()) {
        const val = mirrorSnap.val();
        try { localStorage.setItem(`gh_cache_${fileName}`, JSON.stringify(val)); } catch (e) {}
        return { data: val, sha: null };
      }
    } catch (e) {}

    // 3. آخر حل من ذاكرة المتصفح
    const localCached = localStorage.getItem(`gh_cache_${fileName}`);
    if (localCached) {
      return { data: JSON.parse(localCached), sha: null };
    }
    return null;
  }

  if (action === "save") {
    // حفظ فوري في Firebase وذاكرة المتصفح أولاً لضمان عدم ضياع أي بيانات
    try { localStorage.setItem(`gh_cache_${fileName}`, JSON.stringify(contentData)); } catch (e) {}
    await set(ref(db, `storageMirror/${safeKey}`), contentData).catch(() => {});

    if (!token) {
      throw new Error("مفتاح GitHub غير محفوظ! يرجى حفظه في لوحة تحكم المطور أولاً.");
    }

    // جلب أحدث SHA من GitHub قبل الكتابة لتجنب خطأ التعارض (409 Conflict)
    let currentSha = null;
    const checkRes = await fetch(`${url}?t=${Date.now()}`, {
      headers: {
        "Authorization": `Bearer ${token}`,
        "Accept": "application/vnd.github.v3+json"
      }
    });
    if (checkRes.ok) {
      const checkJson = await checkRes.json();
      currentSha = checkJson.sha;
    }

    const encoded = btoa(unescape(encodeURIComponent(JSON.stringify(contentData, null, 2))));
    const body = {
      message: `Update ${fileName} via ELITE System`,
      content: encoded,
      ...(currentSha ? { sha: currentSha } : {})
    };

    const res = await fetch(url, {
      method: "PUT",
      headers: {
        "Authorization": `Bearer ${token}`,
        "Accept": "application/vnd.github.v3+json",
        "Content-Type": "application/json"
      },
      body: JSON.stringify(body)
    });

    if (!res.ok) {
      const errBody = await res.json().catch(() => ({}));
      throw new Error(`فشل الحفظ في GitHub (${res.status}): ${errBody.message || 'تأكد من صلاحية الكتابة للمفتاح'}`);
    }
    return await res.json();
  }
}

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

// متصل الآن وآخر ظهور لحظياً باستخدام .info/connected و onDisconnect
export function setupRealtimePresence(username) {
  if (!username || window.__presenceBound === username) return;
  window.__presenceBound = username;

  const userStatusRef = ref(db, `users/${username}`);
  const connectedRef = ref(db, '.info/connected');

  onValue(connectedRef, (snap) => {
    if (snap.val() === true) {
      onDisconnect(userStatusRef).update({
        online: false,
        lastSeen: Date.now()
      });
      update(userStatusRef, {
        online: true,
        lastSeen: Date.now()
      }).catch(() => {});
    }
  });
}

// مراقبة حالة حظر المستخدم لحظياً وإظهار شاشة الحظر بالنيون الذهبي
export function watchUserBanStatus(username) {
  if (!username || window.__banWatchBound === username) return;
  window.__banWatchBound = username;

  onValue(ref(db, `users/${username}`), (snap) => {
    if (!snap.exists()) return;
    const data = snap.val();
    if (data.banned && !isDeveloperUser(data)) {
      renderBannedScreen();
    } else {
      localStorage.setItem('elite_user', JSON.stringify(data));
    }
  });
}

export async function cleanOldFirebaseData() {
  try {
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
  } catch (e) {}
}

function setupContinuousAudio() {
  if (!window.__eliteAudio) {
    const audio = new Audio('audio.mp3');
    audio.loop = true;
    audio.preload = 'auto';
    window.__eliteAudio = audio;
  }

  const audio = window.__eliteAudio;
  const savedTime = parseFloat(sessionStorage.getItem('elite_audio_time') || '0');
  const shouldPlay = sessionStorage.getItem('elite_audio_playing') === 'true';

  if (savedTime > 0 && Math.abs(audio.currentTime - savedTime) > 1) {
    audio.currentTime = savedTime;
  }

  if (!audio.__boundSaver) {
    audio.__boundSaver = true;
    setInterval(() => {
      if (!audio.paused) {
        sessionStorage.setItem('elite_audio_time', audio.currentTime.toString());
        sessionStorage.setItem('elite_audio_playing', 'true');
      }
    }, 250);
  }

  const btn = document.getElementById('floatingAudioBtn');
  if (!btn) return;

  if (shouldPlay) {
    audio.play().then(() => {
      btn.innerHTML = NeonIcons.audioOn;
    }).catch(() => {
      btn.innerHTML = NeonIcons.audioOff;
    });
  } else {
    btn.innerHTML = audio.paused ? NeonIcons.audioOff : NeonIcons.audioOn;
  }

  btn.onclick = () => {
    if (!audio.paused) {
      audio.pause();
      sessionStorage.setItem('elite_audio_playing', 'false');
      btn.innerHTML = NeonIcons.audioOff;
    } else {
      audio.play().then(() => {
        sessionStorage.setItem('elite_audio_playing', 'true');
        btn.innerHTML = NeonIcons.audioOn;
      }).catch(() => {
        alert('تأكد من وجود ملف audio.mp3 في المستودع.');
      });
    }
  };
}

function enableSeamlessNavigation() {
  if (window.__seamlessNavBound) return;
  window.__seamlessNavBound = true;

  document.addEventListener('click', async (e) => {
    const anchor = e.target.closest('a');
    if (!anchor) return;
    const href = anchor.getAttribute('href');
    if (!href || href.startsWith('#') || href.startsWith('http') || href.startsWith('mailto:') || anchor.target === '_blank') return;

    e.preventDefault();
    const targetUrl = href.includes('.') || href.includes('?') ? href : `${href}.html`;

    showGlobalLoader();
    try {
      const res = await fetch(targetUrl);
      if (!res.ok) {
        location.href = href;
        return;
      }
      const htmlText = await res.text();
      const parser = new DOMParser();
      const doc = parser.parseFromString(htmlText, 'text/html');

      const sidebar = document.getElementById('eliteSidebar');
      const overlay = document.getElementById('sidebarOverlay');
      if (sidebar) sidebar.classList.remove('active');
      if (overlay) overlay.style.display = 'none';

      const oldMain = document.querySelector('main.container');
      const newMain = doc.querySelector('main.container');
      if (oldMain && newMain) {
        document.querySelectorAll('body > div[id$="Modal"]').forEach(m => m.remove());
        oldMain.replaceWith(newMain);
        doc.querySelectorAll('body > div[id$="Modal"]').forEach(m => {
          document.body.insertBefore(m, document.getElementById('floatingAudioBtn'));
        });

        document.title = doc.title;
        history.pushState({}, '', href);

        const scripts = doc.querySelectorAll('script[type="module"]');
        for (const oldScript of scripts) {
          const newScript = document.createElement('script');
          newScript.type = 'module';
          newScript.textContent = oldScript.textContent.replace(/await initLayout\([^)]*\);?/g, '');
          document.body.appendChild(newScript);
        }
      } else {
        location.href = href;
      }
    } catch {
      location.href = href;
    } finally {
      hideGlobalLoader();
    }
  });
}

const APK_DOWNLOAD_URL = 'https://github.com/zenon90/elite/releases/download/v1.0/app-debug.apk';

export async function initLayout(activePage = 'index') {
  const currentUser = JSON.parse(localStorage.getItem('elite_user') || 'null');
  const isDev = isDeveloperUser(currentUser);
  if (currentUser && isDev && currentUser.rank !== 'المطور') {
    currentUser.rank = 'المطور';
    localStorage.setItem('elite_user', JSON.stringify(currentUser));
  }

  if (currentUser?.banned && !isDev) {
    renderBannedScreen();
    return { isPermaSup: false };
  }

  const userRank = currentUser?.rank || 'عضو';
  const isRanked = userRank !== 'عضو';
  const isFlagBearerPlus = hasRankAtLeast(userRank, 'حامل بيرق') || isDev;
  const isHighLeader = ['الإمبراطور', 'نائب الإمبراطور', 'المطور'].includes(userRank) || isDev;

  let isPermaSup = isHighLeader;
  if (currentUser && !isPermaSup) {
    try {
      const supSnap = await get(ref(db, `supervisors/permabans/${currentUser.username}`));
      if (supSnap.exists()) isPermaSup = true;
    } catch (e) {}
  }

  if (!document.querySelector('header.top-bar')) {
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
          <a href="${APK_DOWNLOAD_URL}" id="downloadApkLink" class="nav-item">${NeonIcons.download} تثبيت التطبيق</a>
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

    document.getElementById('downloadApkLink').onclick = (e) => {
      e.preventDefault();
      window.location.href = APK_DOWNLOAD_URL;
    };

    const logoutBtn = document.getElementById('logoutBtn');
    if (logoutBtn) {
      logoutBtn.onclick = (e) => {
        e.preventDefault();
        if (currentUser?.username) {
          update(ref(db, `users/${currentUser.username}`), { online: false, lastSeen: Date.now() }).catch(() => {});
        }
        localStorage.removeItem('elite_user');
        location.href = 'auth';
      };
    }
  }

  setupContinuousAudio();
  enableSeamlessNavigation();

  if (currentUser?.username) {
    setupRealtimePresence(currentUser.username);
    watchUserBanStatus(currentUser.username);
  }

  hideGlobalLoader();
  cleanOldFirebaseData();
  return { isPermaSup };
}
