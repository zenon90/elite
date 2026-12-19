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

// ضغط الصور تلقائياً
export function compressImageFile(file, maxWidth = 850, quality = 0.78) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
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
      img.src = e.target.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

// أدوات الترميز الآمن لـ UTF-8 إلى Base64 والعكس
function utf8ToBase64(str) {
  const bytes = new TextEncoder().encode(str);
  let binString = "";
  for (let i = 0; i < bytes.length; i++) {
    binString += String.fromCharCode(bytes[i]);
  }
  return btoa(binString);
}

function base64ToUtf8(b64) {
  const binString = atob(b64.replace(/\s/g, ''));
  const bytes = new Uint8Array(binString.length);
  for (let i = 0; i < binString.length; i++) {
    bytes[i] = binString.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

function sanitizeFirebaseKey(fileName) {
  return fileName.replace(/[.#$\[\]\/]/g, '_');
}

function sanitizeForFirebase(data) {
  return JSON.parse(JSON.stringify(data === undefined ? null : data));
}

// جلب مفتاح GitHub من الذاكرة المحلية أو Firebase ومزامنته
let __cachedGhToken = null;
export async function getGithubToken(forceRefresh = false) {
  if (!forceRefresh && __cachedGhToken) return __cachedGhToken;
  const localTk = (localStorage.getItem('elite_gh_token') || '').trim();
  if (!forceRefresh && localTk) {
    __cachedGhToken = localTk;
    get(ref(db, 'system/githubToken')).then(snap => {
      if (snap.exists() && snap.val()) {
        const remoteTk = String(snap.val()).trim();
        if (remoteTk && remoteTk !== __cachedGhToken) {
          __cachedGhToken = remoteTk;
          localStorage.setItem('elite_gh_token', remoteTk);
        }
      }
    }).catch(() => {});
    return localTk;
  }
  try {
    const snap = await get(ref(db, 'system/githubToken'));
    if (snap.exists() && snap.val()) {
      const tk = String(snap.val()).trim();
      __cachedGhToken = tk;
      localStorage.setItem('elite_gh_token', tk);
      return tk;
    }
  } catch (e) {}
  return localTk || '';
}

// رفع ملف وسائط إلى GitHub وتسجيل مرجع سريع في Firebase
export async function uploadMediaToGithub(base64DataUrl, prefix = 'media') {
  if (!base64DataUrl || !base64DataUrl.startsWith('data:')) return base64DataUrl;
  const token = await getGithubToken();
  if (!token) throw new Error("مفتاح GitHub غير محفوظ! أدخله في لوحة المطور أولاً.");

  const matches = base64DataUrl.match(/^data:([^;]+);base64,(.+)$/);
  if (!matches) return base64DataUrl;

  const mime = matches[1];
  const base64Content = matches[2];
  const ext = mime.includes('video') ? 'mp4' : (mime.includes('audio') ? 'webm' : (mime.includes('png') ? 'png' : 'jpg'));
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

  const rawUrl = `https://raw.githubusercontent.com/${repo}/main/${filePath}`;
  push(ref(db, 'gh_media_index'), {
    path: filePath,
    url: rawUrl,
    prefix,
    timestamp: Date.now()
  }).catch(() => {});

  return rawUrl;
}

// مخازن الذاكرة السريعة وطابور الكتابة المتسلسل لمنع تضارب SHA في GitHub
const __memoryStore = new Map();
const __shaCache = new Map();
const __saveQueues = new Map();

async function fetchFromGithubRaw(fileName, token) {
  const repo = "zenon90/elite.storage";
  const url = `https://api.github.com/repos/${repo}/contents/${fileName}`;
  const headers = {
    "Authorization": `Bearer ${token}`,
    "Accept": "application/vnd.github.v3+json",
    "Content-Type": "application/json"
  };

  const res = await fetch(`${url}?t=${Date.now()}`, { headers, cache: "no-store" });
  if (res.status === 404) return null;
  if (!res.ok) {
    const errBody = await res.json().catch(() => ({}));
    throw new Error(`خطأ قراءة GitHub (${res.status}): ${errBody.message || 'تأكد من المفتاح والمستودع'}`);
  }

  const data = await res.json();
  if (data.sha) __shaCache.set(fileName, data.sha);

  let parsedData;
  if (!data.content && data.download_url) {
    const rawRes = await fetch(`${data.download_url}?t=${Date.now()}`, { cache: "no-store" });
    parsedData = await rawRes.json();
  } else {
    const decoded = base64ToUtf8(data.content);
    parsedData = JSON.parse(decoded);
  }
  return { data: parsedData, sha: data.sha };
}

async function commitToGithubWithRetry(fileName, contentData, token, retries = 2) {
  const repo = "zenon90/elite.storage";
  const url = `https://api.github.com/repos/${repo}/contents/${fileName}`;
  const headers = {
    "Authorization": `Bearer ${token}`,
    "Accept": "application/vnd.github.v3+json",
    "Content-Type": "application/json"
  };

  let sha = __shaCache.get(fileName);
  if (!sha) {
    const existing = await fetchFromGithubRaw(fileName, token).catch(() => null);
    sha = existing?.sha;
  }

  const encoded = utf8ToBase64(JSON.stringify(contentData, null, 2));
  const body = {
    message: `Update ${fileName} via ELITE System`,
    content: encoded,
    ...(sha ? { sha } : {})
  };

  const res = await fetch(url, { method: "PUT", headers, body: JSON.stringify(body) });

  if ((res.status === 409 || res.status === 422) && retries > 0) {
    __shaCache.delete(fileName);
    const latest = await fetchFromGithubRaw(fileName, token).catch(() => null);
    if (latest?.sha) __shaCache.set(fileName, latest.sha);
    return commitToGithubWithRetry(fileName, contentData, token, retries - 1);
  }

  if (!res.ok) {
    const errBody = await res.json().catch(() => ({}));
    throw new Error(`فشل الحفظ في GitHub (${res.status}): ${errBody.message || 'تأكد من صلاحية الكتابة للمفتاح'}`);
  }

  const result = await res.json();
  if (result?.content?.sha) {
    __shaCache.set(fileName, result.content.sha);
  }
  return result;
}

// التخزين الهجين فائق السرعة: RAM -> LocalStorage -> Firebase Cache -> GitHub Permanent Storage
export async function githubStorage(action, fileName, contentData = null, options = {}) {
  const fbKey = sanitizeFirebaseKey(fileName);
  const fbCacheRef = ref(db, `gh_mirror/${fbKey}`);

  if (action === "get") {
    if (options.forceGithub) {
      const token = await getGithubToken();
      if (!token) throw new Error("مفتاح GitHub غير محفوظ!");
      const ghRes = await fetchFromGithubRaw(fileName, token);
      if (ghRes) {
        __memoryStore.set(fileName, ghRes.data);
        try { localStorage.setItem(`gh_cache_${fileName}`, JSON.stringify(ghRes.data)); } catch (e) {}
        set(fbCacheRef, { data: sanitizeForFirebase(ghRes.data), updatedAt: Date.now() }).catch(() => {});
      }
      return ghRes;
    }

    // القراءة الفورية من Firebase (ذاكرة سحابية مؤقتة سريعة ومشتركة)
    try {
      const fbSnap = await get(fbCacheRef);
      if (fbSnap.exists() && fbSnap.val()?.data !== undefined) {
        const fbData = fbSnap.val().data;
        __memoryStore.set(fileName, fbData);
        try { localStorage.setItem(`gh_cache_${fileName}`, JSON.stringify(fbData)); } catch (e) {}

        // تحديث صامت في الخلفية من GitHub إذا مر أكثر من 60 ثانية
        const lastSync = fbSnap.val().updatedAt || 0;
        if (Date.now() - lastSync > 60000) {
          getGithubToken().then(token => {
            if (!token) return;
            fetchFromGithubRaw(fileName, token).then(ghRes => {
              if (ghRes?.data !== undefined) {
                __memoryStore.set(fileName, ghRes.data);
                try { localStorage.setItem(`gh_cache_${fileName}`, JSON.stringify(ghRes.data)); } catch (e) {}
                set(fbCacheRef, { data: sanitizeForFirebase(ghRes.data), updatedAt: Date.now() }).catch(() => {});
              }
            }).catch(() => {});
          });
        }
        return { data: fbData, sha: __shaCache.get(fileName) || null, source: 'firebase' };
      }
    } catch (e) {}

    // جلب من GitHub وتخزين نسخة فورية في Firebase للمرات القادمة
    const token = await getGithubToken();
    if (!token) {
      const localRaw = localStorage.getItem(`gh_cache_${fileName}`);
      if (localRaw) return { data: JSON.parse(localRaw), sha: null, source: 'local' };
      throw new Error("مفتاح GitHub غير محفوظ! يرجى حفظه في لوحة تحكم المطور أولاً.");
    }

    const ghRes = await fetchFromGithubRaw(fileName, token);
    if (ghRes) {
      __memoryStore.set(fileName, ghRes.data);
      try { localStorage.setItem(`gh_cache_${fileName}`, JSON.stringify(ghRes.data)); } catch (e) {}
      set(fbCacheRef, { data: sanitizeForFirebase(ghRes.data), updatedAt: Date.now() }).catch(() => {});
    }
    return ghRes;
  }

  if (action === "save") {
    const cleanPayload = sanitizeForFirebase(contentData);

    // 1. تحديث فوري في الرام و LocalStorage
    __memoryStore.set(fileName, cleanPayload);
    try { localStorage.setItem(`gh_cache_${fileName}`, JSON.stringify(cleanPayload)); } catch (e) {}

    // 2. حفظ فوري في Firebase كذاكرة مؤقتة سحابية ليراها الجميع لحظياً
    await set(fbCacheRef, {
      data: cleanPayload,
      updatedAt: Date.now()
    });

    const token = await getGithubToken();
    if (!token) {
      throw new Error("مفتاح GitHub غير محفوظ! تم الحفظ مؤقتاً في Firebase فقط.");
    }

    // 3. حفظ دائم في GitHub عبر طابور متسلسل لمنع التضارب
    const prevTask = __saveQueues.get(fileName) || Promise.resolve();
    const nextTask = prevTask
      .catch(() => {})
      .then(() => commitToGithubWithRetry(fileName, cleanPayload, token));

    __saveQueues.set(fileName, nextTask);
    return await nextTask;
  }
}

export function getCachedGithubData(fileName) {
  if (__memoryStore.has(fileName)) return __memoryStore.get(fileName);
  try {
    const raw = localStorage.getItem(`gh_cache_${fileName}`);
    if (raw) {
      const parsed = JSON.parse(raw);
      __memoryStore.set(fileName, parsed);
      return parsed;
    }
  } catch (e) {}
  return null;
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

// تنظيف البيانات القديمة في Firebase مرة كل 12 ساعة فقط لتفادي إبطاء الصفحات
export async function cleanOldFirebaseData() {
  try {
    const lastClean = parseInt(localStorage.getItem('elite_last_cleanup') || '0', 10);
    const twelveHoursMs = 12 * 60 * 60 * 1000;
    if (Date.now() - lastClean < twelveHoursMs) return;
    localStorage.setItem('elite_last_cleanup', Date.now().toString());

    const sevenDaysMs = 7 * 24 * 60 * 60 * 1000;
    const now = Date.now();
    const paths = ['news', 'adminPosts', 'privateMessages'];

    for (const path of paths) {
      const snap = await get(ref(db, path));
      if (snap.exists()) {
        const updates = {};
        snap.forEach(child => {
          const val = child.val();
          if (val?.timestamp && (now - val.timestamp) > sevenDaysMs) {
            updates[child.key] = null;
          }
        });
        if (Object.keys(updates).length > 0) {
          await update(ref(db, path), updates);
        }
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
    }, 500);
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

async function navigateToPage(href, pushHistory = true) {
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
      if (pushHistory) history.pushState({ href }, '', href);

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
}

function enableSeamlessNavigation() {
  if (window.__seamlessNavBound) return;
  window.__seamlessNavBound = true;

  window.addEventListener('popstate', () => {
    navigateToPage(location.pathname.split('/').pop() || 'index.html', false);
  });

  document.addEventListener('click', (e) => {
    const anchor = e.target.closest('a');
    if (!anchor) return;
    const href = anchor.getAttribute('href');
    if (!href || href.startsWith('#') || href.startsWith('http') || href.startsWith('mailto:') || anchor.target === '_blank' || anchor.id === 'downloadApkLink') return;

    e.preventDefault();
    navigateToPage(href, true);
  });
}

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

  const cachedPermaSup = sessionStorage.getItem(`perma_sup_${currentUser?.username}`) === 'true';
  let isPermaSup = isHighLeader || cachedPermaSup;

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
        <nav id="sidebarNavList">
          <a href="index.html" class="nav-item ${activePage === 'index' ? 'active' : ''}">${NeonIcons.home} الشاشة الرئيسية</a>
          <a href="ranks" class="nav-item ${activePage === 'ranks' ? 'active' : ''}">${NeonIcons.ranks} الرتب</a>
          <a href="guilds" class="nav-item ${activePage === 'guilds' ? 'active' : ''}">${NeonIcons.guilds} النقابات</a>
          <a href="news" class="nav-item ${activePage === 'news' ? 'active' : ''}">${NeonIcons.news} الصحيفة</a>
          ${isFlagBearerPlus ? `<a href="admin" class="nav-item ${activePage === 'admin' ? 'active' : ''}">${NeonIcons.admin} الأدمن</a>` : ''}
          <a href="chats" class="nav-item ${activePage === 'chats' ? 'active' : ''}">${NeonIcons.chats} المحادثات</a>
          ${isRanked ? `<a href="forms" class="nav-item ${activePage === 'forms' ? 'active' : ''}">${NeonIcons.forms} الإستمارات</a>` : ''}
          <a href="rules" class="nav-item ${activePage === 'rules' ? 'active' : ''}">${NeonIcons.rules} القوانين</a>
          <a href="bank" class="nav-item ${activePage === 'bank' ? 'active' : ''}">${NeonIcons.bank} البنك</a>
          ${isPermaSup ? `<a href="permabans" id="permaBansNavLink" class="nav-item ${activePage === 'permabans' ? 'active' : ''}">${NeonIcons.permabans} المؤبدات</a>` : ''}
          <a href="https://github.com/zenon90/elite/releases/latest/download/elite.apk" id="downloadApkLink" class="nav-item">${NeonIcons.download} تثبيت التطبيق</a>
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
      window.location.href = 'https://github.com/zenon90/elite/releases/latest/download/elite.apk';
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

  // التحقق من صلاحية مشرف المؤبدات في الخلفية دون إبطاء إقلاع الصفحة
  if (currentUser && !isHighLeader) {
    get(ref(db, `supervisors/permabans/${currentUser.username}`)).then(supSnap => {
      const exists = supSnap.exists();
      sessionStorage.setItem(`perma_sup_${currentUser.username}`, exists ? 'true' : 'false');
      if (exists && !document.getElementById('permaBansNavLink')) {
        const bankLink = document.querySelector('#sidebarNavList a[href="bank"]');
        if (bankLink) {
          bankLink.insertAdjacentHTML('afterend', `<a href="permabans" id="permaBansNavLink" class="nav-item ${activePage === 'permabans' ? 'active' : ''}">${NeonIcons.permabans} المؤبدات</a>`);
        }
      }
    }).catch(() => {});
  }

  getGithubToken().catch(() => {});
  setupContinuousAudio();
  enableSeamlessNavigation();

  if (currentUser?.username) {
    setupRealtimePresence(currentUser.username);
    watchUserBanStatus(currentUser.username);
  }

  hideGlobalLoader();
  setTimeout(() => cleanOldFirebaseData(), 3000);
  return { isPermaSup };
}
