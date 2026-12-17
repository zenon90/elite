import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getDatabase, ref, set, get, remove } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js";
import { getAuth, RecaptchaVerifier, signInWithPhoneNumber } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";

const firebaseConfig = {
  apiKey: "AIzaSyAos4Ozh2jgsPLOj7RXp8mmdOdhuSM1wCM",
  authDomain: "elite-20b16.firebaseapp.com",
  databaseURL: "https://elite-20b16-default-rtdb.firebaseio.com",
  projectId: "elite-20b16",
  storageBucket: "elite-20b16.firebasestorage.app",
  messagingSenderId: "977157837636",
  appId: "1:977157837636:web:f153e2b8c7f77f6e547d11",
  measurementId: "G-TYJ92CBJ3K"
};

let fbApp = null;
let fbDb = null;
let fbAuth = null;

try {
  fbApp = initializeApp(firebaseConfig);
  fbDb = getDatabase(fbApp);
  fbAuth = getAuth(fbApp);
} catch (e) {
  console.warn("Firebase init notice:", e);
}

export const auth = fbAuth;
export { RecaptchaVerifier, signInWithPhoneNumber };

export const DEV_PHONE = "201117092028";
export const DEV_USERNAME = "zenon";
export const DEV_PASS = "zenon9090";
export const TELEGRAM_BOT_TOKEN = "9068631897:AAFRSKxOZZS29lquSD9ACfzqaG4ZXNklIcc";
export const SITE_BASE_URL = "https://zenon90.github.io/elite";
export const GITHUB_REPO_OWNER = "zenon90";
export const GITHUB_STORAGE_REPO = "elite.storage";
export const GITHUB_SITE_REPO = "elite";

const GH_TOKEN_STORAGE_KEY = "elite_gh_token_v3";
const SESSION_KEY = "elite_session_v3";
const CACHE_PREFIX = "elite_gh_cache_v3_";

export function applyThemeMode() {
  document.documentElement.setAttribute("data-theme", "dark");
  try { localStorage.setItem("elite_theme_mode", "dark"); } catch {}
}
applyThemeMode();

export function getGitHubToken() {
  try { return localStorage.getItem(GH_TOKEN_STORAGE_KEY) || ""; } catch { return ""; }
}

export function setGitHubTokenLocal(token) {
  try {
    if (token) localStorage.setItem(GH_TOKEN_STORAGE_KEY, token.trim());
    else localStorage.removeItem(GH_TOKEN_STORAGE_KEY);
  } catch {}
}

export async function syncGitHubTokenFromCloud() {
  try {
    if (fbDb) {
      const snap = await get(ref(fbDb, "config/githubToken"));
      if (snap.exists() && snap.val()) {
        const val = String(snap.val()).trim();
        setGitHubTokenLocal(val);
        return val;
      }
    }
  } catch {}
  try {
    const res = await fetch("https://elite-20b16-default-rtdb.firebaseio.com/config/githubToken.json");
    if (res.ok) {
      const val = await res.json();
      if (val && typeof val === "string") {
        setGitHubTokenLocal(val.trim());
        return val.trim();
      }
    }
  } catch {}
  return getGitHubToken();
}

export async function saveGitHubTokenToCloud(token) {
  const clean = String(token || "").trim();
  setGitHubTokenLocal(clean);
  if (fbDb) {
    try { await set(ref(fbDb, "config/githubToken"), clean); return true; } catch {}
  }
  try {
    const res = await fetch("https://elite-20b16-default-rtdb.firebaseio.com/config/githubToken.json", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(clean)
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function deleteGitHubTokenFromCloud() {
  setGitHubTokenLocal("");
  if (fbDb) {
    try { await remove(ref(fbDb, "config/githubToken")); } catch {}
  }
  try {
    await fetch("https://elite-20b16-default-rtdb.firebaseio.com/config/githubToken.json", { method: "DELETE" });
  } catch {}
}

export function normalizePhone(raw) {
  let p = String(raw || "").replace(/[^0-9]/g, "");
  if (p.startsWith("00")) p = p.slice(2);
  if (p.startsWith("01") && p.length === 11) p = "2" + p;
  return p;
}

export function getSession() {
  try {
    const s = JSON.parse(localStorage.getItem(SESSION_KEY) || "null");
    if (s && normalizePhone(s.phone) === DEV_PHONE) {
      s.isDev = true;
      s.rank = "المطور";
    }
    return s;
  } catch { return null; }
}

export function setSession(userObj) {
  if (!userObj) return;
  if (normalizePhone(userObj.phone) === DEV_PHONE) {
    userObj.isDev = true;
    userObj.rank = "المطور";
  }
  try { localStorage.setItem(SESSION_KEY, JSON.stringify(userObj)); } catch {}
}

export function clearSession() {
  try { localStorage.removeItem(SESSION_KEY); } catch {}
}

export function isDeveloper(user) {
  if (!user) return false;
  return Boolean(user.isDev || normalizePhone(user.phone) === DEV_PHONE);
}

export function isEmperorOrDeputy(user) {
  if (!user) return false;
  if (isDeveloper(user)) return true;
  const r = String(user.rank || "").trim();
  return r === "الإمبراطور" || r === "نائب الإمبراطور";
}

export function isSupremeAdmin(user) {
  return isDeveloper(user) || isEmperorOrDeputy(user);
}

export const ALL_RANKS = [
  "متدرب", "مبتدئ", "عضو", "متفاعل", "نشيط", "فضي", "ذهبي", "ألماسي",
  "قائد", "نائب مشرف", "مشرف", "حامل بيرق",
  "قائد لواء", "مارشال", "لورد", "أدميرال",
  "دوق", "ملك", "چيروسي", "نائب الإمبراطور", "الإمبراطور", "المطور"
];

export function hasRankAtLeast(user, minRank) {
  if (!user) return false;
  if (isDeveloper(user)) return true;
  const uIdx = ALL_RANKS.indexOf(String(user.rank || "").trim());
  const mIdx = ALL_RANKS.indexOf(String(minRank || "").trim());
  if (mIdx === -1) return true;
  return uIdx >= mIdx;
}

export function canModerateSection(user, sectionKey, moderatorsList = []) {
  if (!user) return false;
  if (isSupremeAdmin(user)) return true;
  const p = normalizePhone(user.phone);
  return Array.isArray(moderatorsList) && moderatorsList.some(m => normalizePhone(m.phone || m) === p && (!m.section || m.section === sectionKey));
}

export function fleurSVG(size = 44) {
  const uid = "fg_" + Math.random().toString(36).slice(2, 7);
  return `<svg width="${size}" height="${size}" viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" style="filter:drop-shadow(0 0 10px rgba(245,200,76,0.7));vertical-align:middle;">
    <defs>
      <linearGradient id="${uid}" x1="15%" y1="10%" x2="85%" y2="95%">
        <stop offset="0%" stop-color="#FFF2B2"/>
        <stop offset="45%" stop-color="#F5C84C"/>
        <stop offset="100%" stop-color="#B8860B"/>
      </linearGradient>
    </defs>
    <path d="M50 8C44 22 39 34 43 49C45 55 47 60 47 66H53C53 60 55 55 57 49C61 34 56 22 50 8Z" fill="url(#${uid})"/>
    <path d="M44 52C34 40 20 38 14 48C10 55 15 65 25 65C32 65 37 60 41 56L44 52Z" fill="url(#${uid})"/>
    <path d="M56 52C66 40 80 38 86 48C90 55 85 65 75 65C68 65 63 60 59 56L56 52Z" fill="url(#${uid})"/>
    <rect x="33" y="65" width="34" height="6" rx="3" fill="url(#${uid})"/>
    <path d="M47 71L41 90L50 84L59 90L53 71H47Z" fill="url(#${uid})"/>
  </svg>`;
}

export function neonIcon(name, size = 24) {
  const stroke = 'stroke="#F5C84C" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"';
  const glow = 'style="filter:drop-shadow(0 0 6px rgba(245,200,76,0.65));flex-shrink:0;"';
  const icons = {
    crown: `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" ${glow}><path d="M3 18h18M4 15l2-9 6 5 6-5 2 9H4z" ${stroke}/></svg>`,
    shield: `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" ${glow}><path d="M12 3l8 4v5c0 5-3.5 8.5-8 10-4.5-1.5-8-5-8-10V7l8-4z" ${stroke}/></svg>`,
    news: `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" ${glow}><rect x="4" y="4" width="16" height="16" rx="2" ${stroke}/><path d="M8 9h8M8 13h8M8 17h5" ${stroke}/></svg>`,
    admin: `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" ${glow}><circle cx="12" cy="8" r="4" ${stroke}/><path d="M5 20c1.5-4 12.5-4 14 0" ${stroke}/></svg>`,
    chat: `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" ${glow}><path d="M4 5h16v11H8l-4 4V5z" ${stroke}/></svg>`,
    user: `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" ${glow}><circle cx="12" cy="8" r="4" ${stroke}/><path d="M4 20c2-4 14-4 16 0" ${stroke}/></svg>`,
    settings: `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" ${glow}><circle cx="12" cy="12" r="3" ${stroke}/><path d="M12 2v3M12 19v3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M2 12h3M19 12h3M4.9 19.1L7 17M17 7l2.1-2.1" ${stroke}/></svg>`,
    forms: `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" ${glow}><path d="M7 3h8l4 4v14H7V3z" ${stroke}/><path d="M10 12h6M10 16h4" ${stroke}/></svg>`,
    rules: `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" ${glow}><path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 0-3 3V4z" ${stroke}/></svg>`,
    bank: `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" ${glow}><path d="M3 10l9-6 9 6M5 10v8M9 10v8M15 10v8M19 10v8M3 18h18" ${stroke}/></svg>`,
    bot: `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" ${glow}><rect x="5" y="7" width="14" height="11" rx="3" ${stroke}/><circle cx="9.5" cy="12" r="1.2" fill="#F5C84C"/><circle cx="14.5" cy="12" r="1.2" fill="#F5C84C"/><path d="M12 4v3M3 12h2M19 12h2" ${stroke}/></svg>`,
    empire: `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" ${glow}><path d="M12 2l2.8 5.7L21 8.6l-4.5 4.4 1.1 6.2L12 16.3l-5.6 2.9 1.1-6.2L3 8.6l6.2-.9L12 2z" ${stroke}/></svg>`,
    dev: `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" ${glow}><path d="M8 8l-4 4 4 4M16 8l4 4-4 4M14 5l-4 14" ${stroke}/></svg>`,
    home: `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" ${glow}><path d="M3 11l9-7 9 7v9h-6v-6H9v6H3v-9z" ${stroke}/></svg>`,
    apk: `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" ${glow}><path d="M12 3v12M7 10l5 5 5-5M5 20h14" ${stroke}/></svg>`,
    logout: `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" ${glow}><path d="M15 4h4v16h-4M10 17l5-5-5-5M15 12H4" ${stroke}/></svg>`,
    music: `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" ${glow}><path d="M9 18V6l10-2v12" ${stroke}/><circle cx="6.5" cy="18" r="2.5" ${stroke}/><circle cx="16.5" cy="16" r="2.5" ${stroke}/></svg>`,
    star: `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" ${glow}><path d="M12 3l2.7 5.5 6.1.9-4.4 4.3 1 6.1L12 16.9l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9L12 3z" ${stroke}/></svg>`
  };
  return icons[name] || icons.star;
}

export function loaderHTML() {
  return `<div class="infinity-loader-wrap"><div class="infinity-loader"><span class="ball gold"></span><span class="ball purple"></span></div></div>`;
}

export function escapeHTML(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function formatTimeAgo(ts) {
  if (!ts) return "";
  const diff = Math.max(1, Math.floor((Date.now() - Number(ts)) / 1000));
  if (diff < 60) return "الآن";
  const mins = Math.floor(diff / 60);
  if (mins < 60) return `منذ ${mins} د`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `منذ ${hrs} س`;
  const days = Math.floor(hrs / 24);
  return `منذ ${days} ي`;
}

export function formatPresenceText(lastSeenTs) {
  const ts = Number(lastSeenTs || 0);
  if (!ts) return "غير متصل";
  const diff = Date.now() - ts;
  if (diff <= 90 * 1000) return "متصل الآن";
  const d = new Date(ts);
  const timeStr = d.toLocaleTimeString("ar-EG", { hour: "2-digit", minute: "2-digit" });
  const now = new Date();
  if (d.toDateString() === now.toDateString()) {
    return `آخر ظهور اليوم الساعة ${timeStr}`;
  }
  const dateStr = d.toLocaleDateString("ar-EG", { day: "numeric", month: "short" });
  return `آخر ظهور ${dateStr} الساعة ${timeStr}`;
}

export function toFastCDN(url) {
  const u = String(url || "").trim();
  if (!u) return "";
  const m = u.match(/^https?:\/\/raw\.githubusercontent\.com\/([^/]+)\/([^/]+)\/([^/]+)\/(.+)$/);
  if (m) {
    return `https://cdn.jsdelivr.net/gh/${m[1]}/${m[2]}@${m[3]}/${m[4]}`;
  }
  return u;
}

export function extractYouTubeId(url) {
  const u = String(url || "").trim();
  if (!u) return "";
  const m = u.match(/(?:youtube\.com\/(?:shorts\/|watch\?v=|embed\/)|youtu\.be\/)([A-Za-z0-9_-]{6,15})/);
  return m ? m[1] : "";
}

export function renderDesignMediaHTML(mediaUrl) {
  const u = toFastCDN(mediaUrl);
  if (!u) return `<div style="padding:18px;text-align:center;color:var(--muted);">لا يوجد تصميم فيديو مرفق لهذه البطاقة بعد.</div>`;
  const ytId = extractYouTubeId(u);
  if (ytId) {
    return `<div style="position:relative;width:100%;padding-top:130%;border-radius:16px;overflow:hidden;border:1px solid rgba(245,200,76,0.45);background:#000;margin-bottom:12px;">
      <iframe src="https://www.youtube.com/embed/${ytId}?autoplay=1&loop=1&playlist=${ytId}&rel=0" style="position:absolute;inset:0;width:100%;height:100%;border:0;" allow="autoplay; encrypted-media; fullscreen" allowfullscreen></iframe>
    </div>`;
  }
  return `<video src="${escapeHTML(u)}" controls autoplay playsinline loop style="width:100%;max-height:360px;border-radius:16px;border:1px solid rgba(245,200,76,0.45);background:#000;margin-bottom:12px;object-fit:contain;"></video>`;
}

export function buildLinkPreviewHTML(text) {
  const m = String(text || "").match(/https?:\/\/[^\s<>"']+/i);
  if (!m) return "";
  const url = m[0];
  let host = url;
  try { host = new URL(url).hostname.replace(/^www\./, ""); } catch {}
  return `<a href="${escapeHTML(url)}" target="_blank" rel="noopener noreferrer" style="display:flex;align-items:center;gap:10px;margin-top:8px;padding:10px;border-radius:12px;background:rgba(15,10,30,0.85);border:1px solid rgba(245,200,76,0.35);text-decoration:none;color:inherit;">
    <div style="width:42px;height:42px;border-radius:10px;background:rgba(245,200,76,0.14);border:1px solid rgba(245,200,76,0.4);display:flex;align-items:center;justify-content:center;flex-shrink:0;">${neonIcon("empire", 20)}</div>
    <div style="min-width:0;flex:1;">
      <div style="font-weight:700;font-size:0.86rem;color:var(--gold);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHTML(host)}</div>
      <div style="font-size:0.76rem;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHTML(url)}</div>
    </div>
  </a>`;
}

function utf8ToBase64(str) {
  const bytes = new TextEncoder().encode(str);
  let bin = "";
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin);
}

function base64ToUtf8(b64) {
  const bin = atob(String(b64 || "").replace(/\s/g, ""));
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new TextDecoder().decode(bytes);
}

function readCache(path) {
  try {
    const raw = sessionStorage.getItem(CACHE_PREFIX + path);
    if (!raw) return null;
    const obj = JSON.parse(raw);
    if (Date.now() - obj.ts < 8000) return obj.data;
  } catch {}
  return null;
}

function writeCache(path, data) {
  try {
    sessionStorage.setItem(CACHE_PREFIX + path, JSON.stringify({ ts: Date.now(), data }));
  } catch {}
}

export function clearLocalDataCache(path = "") {
  try {
    if (path) {
      sessionStorage.removeItem(CACHE_PREFIX + path);
      return;
    }
    Object.keys(sessionStorage).forEach(k => {
      if (k.startsWith(CACHE_PREFIX)) sessionStorage.removeItem(k);
    });
  } catch {}
}

export async function ghGet(path, defaultValue = null, forceFresh = false) {
  if (!forceFresh) {
    const cached = readCache(path);
    if (cached !== null) return cached;
  }
  let token = getGitHubToken();
  if (!token) token = await syncGitHubTokenFromCloud();

  if (token) {
    try {
      const apiUrl = `https://api.github.com/repos/${GITHUB_REPO_OWNER}/${GITHUB_STORAGE_REPO}/contents/${path}?t=${Date.now()}`;
      const res = await fetch(apiUrl, {
        headers: {
          "Authorization": `Bearer ${token}`,
          "Accept": "application/vnd.github+json"
        }
      });
      if (res.ok) {
        const json = await res.json();
        const parsed = JSON.parse(base64ToUtf8(json.content));
        writeCache(path, parsed);
        return parsed;
      }
      if (res.status === 404) return defaultValue;
    } catch {}
  }

  try {
    const rawUrl = `https://raw.githubusercontent.com/${GITHUB_REPO_OWNER}/${GITHUB_STORAGE_REPO}/main/${path}?t=${Date.now()}`;
    const res = await fetch(rawUrl);
    if (res.ok) {
      const parsed = await res.json();
      writeCache(path, parsed);
      return parsed;
    }
  } catch {}

  return defaultValue;
}

export async function ghSet(path, dataObj, commitMessage = "Update data") {
  let token = getGitHubToken();
  if (!token) token = await syncGitHubTokenFromCloud();
  if (!token) {
    throw new Error("لم يتم تفعيل مفتاح التخزين السحابي بعد. أدخل المفتاح في لوحة تحكم المطور.");
  }

  const apiUrl = `https://api.github.com/repos/${GITHUB_REPO_OWNER}/${GITHUB_STORAGE_REPO}/contents/${path}`;
  const encoded = utf8ToBase64(JSON.stringify(dataObj, null, 2));

  for (let attempt = 0; attempt < 3; attempt++) {
    let sha = undefined;
    try {
      const check = await fetch(`${apiUrl}?t=${Date.now()}`, {
        headers: {
          "Authorization": `Bearer ${token}`,
          "Accept": "application/vnd.github+json"
        }
      });
      if (check.ok) {
        const existing = await check.json();
        sha = existing.sha;
      }
    } catch {}

    const body = { message: commitMessage, content: encoded };
    if (sha) body.sha = sha;

    const putRes = await fetch(apiUrl, {
      method: "PUT",
      headers: {
        "Authorization": `Bearer ${token}`,
        "Accept": "application/vnd.github+json",
        "Content-Type": "application/json"
      },
      body: JSON.stringify(body)
    });

    if (putRes.ok) {
      writeCache(path, dataObj);
      return true;
    }

    if (putRes.status === 409 && attempt < 2) {
      await new Promise(r => setTimeout(r, 250));
      continue;
    }

    let errMsg = `HTTP ${putRes.status}`;
    try {
      const errJson = await putRes.json();
      if (errJson && errJson.message) errMsg = `${errJson.message} (${putRes.status})`;
    } catch {}
    throw new Error(errMsg);
  }
  return false;
}

async function compressImageFile(file) {
  if (!file || !file.type || !file.type.startsWith("image/") || file.type === "image/gif") return file;
  return new Promise(resolve => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(url);
      const maxDim = 1280;
      let w = img.width;
      let h = img.height;
      if (w > maxDim || h > maxDim) {
        if (w > h) { h = Math.round((h * maxDim) / w); w = maxDim; }
        else { w = Math.round((w * maxDim) / h); h = maxDim; }
      }
      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d");
      ctx.drawImage(img, 0, 0, w, h);
      canvas.toBlob(blob => {
        if (blob) resolve(new File([blob], file.name.replace(/\.[^.]+$/, ".jpg"), { type: "image/jpeg" }));
        else resolve(file);
      }, "image/jpeg", 0.82);
    };
    img.onerror = () => { URL.revokeObjectURL(url); resolve(file); };
    img.src = url;
  });
}

export async function uploadToGitHubStorage(file, folder = "media") {
  if (!file) return "";
  let token = getGitHubToken();
  if (!token) token = await syncGitHubTokenFromCloud();
  if (!token) {
    throw new Error("لم يتم تفعيل مفتاح التخزين السحابي في لوحة تحكم المطور.");
  }

  const readyFile = await compressImageFile(file);
  const ext = (readyFile.name.split(".").pop() || "bin").replace(/[^a-zA-Z0-9]/g, "");
  const filePath = `${folder}/${Date.now()}_${Math.random().toString(36).slice(2, 7)}.${ext}`;

  const base64Content = await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const res = String(reader.result || "");
      resolve(res.split(",")[1] || "");
    };
    reader.onerror = () => reject(new Error("تعذر قراءة الملف"));
    reader.readAsDataURL(readyFile);
  });

  const apiUrl = `https://api.github.com/repos/${GITHUB_REPO_OWNER}/${GITHUB_STORAGE_REPO}/contents/${filePath}`;
  const putRes = await fetch(apiUrl, {
    method: "PUT",
    headers: {
      "Authorization": `Bearer ${token}`,
      "Accept": "application/vnd.github+json",
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      message: `Upload ${filePath}`,
      content: base64Content
    })
  });

  if (!putRes.ok) {
    let errMsg = `HTTP ${putRes.status}`;
    try {
      const errJson = await putRes.json();
      if (errJson && errJson.message) errMsg = `${errJson.message} (${putRes.status})`;
    } catch {}
    throw new Error(errMsg);
  }

  return `https://cdn.jsdelivr.net/gh/${GITHUB_REPO_OWNER}/${GITHUB_STORAGE_REPO}@main/${filePath}`;
}

export async function clearEntireStorageSpace() {
  let token = getGitHubToken();
  if (!token) token = await syncGitHubTokenFromCloud();
  if (!token) throw new Error("أدخل مفتاح التخزين السحابي أولاً.");

  const treeRes = await fetch(`https://api.github.com/repos/${GITHUB_REPO_OWNER}/${GITHUB_STORAGE_REPO}/git/trees/main?recursive=1&t=${Date.now()}`, {
    headers: {
      "Authorization": `Bearer ${token}`,
      "Accept": "application/vnd.github+json"
    }
  });
  if (!treeRes.ok) {
    throw new Error(`تعذر الوصول إلى المستودع (${treeRes.status})`);
  }
  const treeData = await treeRes.json();
  const blobs = (treeData.tree || []).filter(item => item.type === "blob");
  for (const item of blobs) {
    await fetch(`https://api.github.com/repos/${GITHUB_REPO_OWNER}/${GITHUB_STORAGE_REPO}/contents/${item.path}`, {
      method: "DELETE",
      headers: {
        "Authorization": `Bearer ${token}`,
        "Accept": "application/vnd.github+json",
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        message: `Clear ${item.path}`,
        sha: item.sha
      })
    });
  }
  clearLocalDataCache();
  return blobs.length;
}

export async function sendTelegramBotMessage(chatId, text) {
  try {
    const res = await fetch(`https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: chatId, text })
    });
    return res.ok;
  } catch {
    return false;
  }
}

export function setupFavicon() {
  try {
    let link = document.querySelector("link[rel*='icon']");
    if (!link) {
      link = document.createElement("link");
      link.rel = "icon";
      document.head.appendChild(link);
    }
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" rx="22" fill="#0b0718"/><path d="M50 10C44 24 39 36 43 50C45 56 47 61 47 67H53C53 61 55 56 57 50C61 36 56 24 50 10Z" fill="#F5C84C"/><path d="M44 53C34 41 20 39 14 49C10 56 15 66 25 66C32 66 37 61 41 57L44 53Z" fill="#F5C84C"/><path d="M56 53C66 41 80 39 86 49C90 56 85 66 75 66C68 66 63 61 59 57L56 53Z" fill="#F5C84C"/><rect x="33" y="66" width="34" height="6" rx="3" fill="#F5C84C"/><path d="M47 72L41 90L50 84L59 90L53 72H47Z" fill="#F5C84C"/></svg>`;
    link.href = "data:image/svg+xml," + encodeURIComponent(svg);
  } catch {}
}

function setupAudioPlayer() {
  let audio = document.getElementById("elite-bg-audio");
  if (!audio) {
    audio = document.createElement("audio");
    audio.id = "elite-bg-audio";
    audio.src = "audio.mp3";
    audio.loop = true;
    audio.preload = "auto";
    document.body.appendChild(audio);
  }

  let btn = document.getElementById("floating-music-btn");
  if (!btn) {
    btn = document.createElement("button");
    btn.id = "floating-music-btn";
    btn.type = "button";
    btn.title = "موسيقى المملكة";
    btn.style.cssText = "position:fixed;bottom:18px;left:18px;z-index:1100;width:48px;height:48px;border-radius:50%;background:rgba(18,12,38,0.92);border:1.5px solid #F5C84C;box-shadow:0 0 16px rgba(245,200,76,0.45);display:flex;align-items:center;justify-content:center;cursor:pointer;transition:transform .2s;";
    btn.innerHTML = neonIcon("music", 22);
    document.body.appendChild(btn);
  }

  const savedTime = parseFloat(sessionStorage.getItem("elite_audio_time") || "0");
  const shouldPlay = sessionStorage.getItem("elite_audio_playing") === "1";
  if (savedTime > 0 && !isNaN(savedTime)) {
    audio.currentTime = savedTime;
  }

  const updateBtnState = () => {
    if (!audio.paused) {
      btn.style.boxShadow = "0 0 22px rgba(245,200,76,0.85)";
      btn.style.transform = "scale(1.06)";
    } else {
      btn.style.boxShadow = "0 0 12px rgba(245,200,76,0.35)";
      btn.style.transform = "scale(1)";
    }
  };

  if (shouldPlay) {
    audio.play().then(updateBtnState).catch(() => {});
  }

  btn.onclick = () => {
    if (audio.paused) {
      audio.play().then(() => {
        sessionStorage.setItem("elite_audio_playing", "1");
        updateBtnState();
      }).catch(() => {});
    } else {
      audio.pause();
      sessionStorage.setItem("elite_audio_playing", "0");
      updateBtnState();
    }
  };

  setInterval(() => {
    if (!audio.paused) {
      sessionStorage.setItem("elite_audio_time", String(audio.currentTime));
    }
  }, 800);

  window.addEventListener("beforeunload", () => {
    sessionStorage.setItem("elite_audio_time", String(audio.currentTime));
    sessionStorage.setItem("elite_audio_playing", audio.paused ? "0" : "1");
  });
}

async function pingPresence(user) {
  if (!user || !user.phone) return;
  try {
    const p = normalizePhone(user.phone);
    const users = await ghGet("data/users.json", {});
    if (users && users[p]) {
      users[p].lastSeen = Date.now();
      await ghSet("data/users.json", users, "Presence ping");
    }
  } catch {}
}

export function initLayout(activePage = "") {
  applyThemeMode();
  setupFavicon();
  syncGitHubTokenFromCloud().catch(() => {});

  const user = getSession();
  const isDev = isDeveloper(user);
  const isSupreme = isSupremeAdmin(user);
  const isBotAdmin = isSupreme || (user && user.isBotAdmin);

  if (!document.getElementById("elite-topbar")) {
    const topbar = document.createElement("header");
    topbar.id = "elite-topbar";
    topbar.className = "topbar";
    topbar.innerHTML = `
      <button type="button" id="elite-menu-btn" class="icon-btn" aria-label="القائمة" style="font-size:1.35rem;">☰</button>
      <a href="index.html" class="brand-logo" style="display:flex;align-items:center;gap:8px;text-decoration:none;">
        ${fleurSVG(28)}
        <span style="font-weight:900;letter-spacing:2px;color:#F5C84C;text-shadow:0 0 12px rgba(245,200,76,0.6);">ELITE</span>
      </a>
      <a href="${user ? "profile.html" : "auth.html"}" class="icon-btn" title="${user ? "الملف الشخصي" : "تسجيل الدخول"}">
        ${neonIcon("user", 22)}
      </a>
    `;
    document.body.prepend(topbar);
  }

  if (!document.getElementById("elite-drawer-backdrop")) {
    const backdrop = document.createElement("div");
    backdrop.id = "elite-drawer-backdrop";
    backdrop.className = "drawer-backdrop";

    const navItems = [
      { key: "home", href: "index.html", icon: "home", label: "الرئيسية" },
      { key: "ranks", href: "ranks.html", icon: "crown", label: "الرتب" },
      { key: "guilds", href: "guilds.html", icon: "shield", label: "النقابات" },
      { key: "news", href: "news.html", icon: "news", label: "الصحيفة" },
      { key: "admin", href: "admin.html", icon: "admin", label: "الأدمن" },
      { key: "chats", href: "chats.html", icon: "chat", label: "المحادثات" },
      { key: "forms", href: "forms.html", icon: "forms", label: "الاستمارات" },
      { key: "rules", href: "rules.html", icon: "rules", label: "القوانين" },
      { key: "bank", href: "bank.html", icon: "bank", label: "البنك" },
      { key: "profile", href: "profile.html", icon: "user", label: "الملف الشخصي" },
      { key: "settings", href: "settings.html", icon: "settings", label: "الإعدادات" }
    ];

    if (isSupreme) {
      navItems.push({ key: "empire-panel", href: "empire-panel.html", icon: "empire", label: "لوحة تحكم الإمبراطورية" });
    }
    if (isBotAdmin) {
      navItems.push({ key: "bot-panel", href: "bot-panel.html", icon: "bot", label: "لوحة تحكم البوت" });
    }
    if (isDev) {
      navItems.push({ key: "dev-panel", href: "dev-panel.html", icon: "dev", label: "لوحة تحكم المطور" });
    }

    const drawer = document.createElement("aside");
    drawer.id = "elite-drawer";
    drawer.className = "drawer";
    drawer.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;padding:14px 16px;border-bottom:1px solid rgba(245,200,76,0.25);">
        <div style="display:flex;align-items:center;gap:8px;">
          ${fleurSVG(28)}
          <span style="font-weight:900;color:#F5C84C;letter-spacing:1.5px;">ELITE EMPIRE</span>
        </div>
        <button type="button" id="elite-drawer-close" class="icon-btn" style="font-size:1.2rem;">✕</button>
      </div>
      <div style="padding:12px 16px;border-bottom:1px solid rgba(255,255,255,0.08);font-size:0.86rem;color:var(--muted);">
        ${user ? `مرحباً، <strong style="color:#F5C84C;">${escapeHTML(user.name || user.username)}</strong><br><span style="font-size:0.78rem;">الرتبة: ${escapeHTML(user.rank || "عضو")}</span>` : `<a href="auth.html" style="color:#F5C84C;font-weight:700;">تسجيل الدخول / إنشاء حساب</a>`}
      </div>
      <nav style="display:flex;flex-direction:column;padding:10px;gap:4px;overflow-y:auto;flex:1;">
        ${navItems.map(it => `
          <a href="${it.href}" class="drawer-link ${activePage === it.key ? "active" : ""}" style="display:flex;align-items:center;gap:12px;padding:11px 14px;border-radius:12px;text-decoration:none;color:${activePage === it.key ? "#F5C84C" : "#f3f0ff"};background:${activePage === it.key ? "rgba(245,200,76,0.12)" : "transparent"};font-weight:${activePage === it.key ? "700" : "500"};">
            ${neonIcon(it.icon, 20)}
            <span>${it.label}</span>
          </a>
        `).join("")}
        <a href="#" id="elite-download-apk-btn" class="drawer-link" style="display:flex;align-items:center;gap:12px;padding:11px 14px;border-radius:12px;text-decoration:none;color:#a855f7;font-weight:700;margin-top:6px;">
          ${neonIcon("apk", 20)}
          <span>تثبيت التطبيق (APK)</span>
        </a>
        ${user ? `
          <a href="#" id="elite-logout-btn" class="drawer-link" style="display:flex;align-items:center;gap:12px;padding:11px 14px;border-radius:12px;text-decoration:none;color:#f87171;font-weight:700;">
            ${neonIcon("logout", 20)}
            <span>تسجيل الخروج</span>
          </a>
        ` : ""}
      </nav>
    `;

    document.body.appendChild(backdrop);
    document.body.appendChild(drawer);

    const openDrawer = () => {
      backdrop.classList.add("open");
      drawer.classList.add("open");
    };
    const closeDrawer = () => {
      backdrop.classList.remove("open");
      drawer.classList.remove("open");
    };

    const menuBtn = document.getElementById("elite-menu-btn");
    if (menuBtn) menuBtn.onclick = openDrawer;
    document.getElementById("elite-drawer-close").onclick = closeDrawer;
    backdrop.onclick = closeDrawer;

    const apkBtn = document.getElementById("elite-download-apk-btn");
    if (apkBtn) {
      apkBtn.onclick = async (e) => {
        e.preventDefault();
        const cfg = await ghGet("data/site_config.json", {});
        const apkUrl = toFastCDN(cfg && cfg.apkUrl ? cfg.apkUrl : "");
        if (apkUrl) window.open(apkUrl, "_blank");
        else alert("ملف التطبيق قيد التجهيز حالياً من قِبل المطور.");
      };
    }

    const logoutBtn = document.getElementById("elite-logout-btn");
    if (logoutBtn) {
      logoutBtn.onclick = (e) => {
        e.preventDefault();
        clearSession();
        window.location.href = "auth.html";
      };
    }
  }

  setupAudioPlayer();
  if (user) {
    pingPresence(user);
    setInterval(() => pingPresence(user), 60000);
  }
}
