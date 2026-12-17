import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getDatabase, ref, get, set, remove } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js";

const firebaseConfig = {
  apiKey: "AIzaSyAos4Ozh2jgsPLOj7RXp8mmdOdhuSM1wCM",
  authDomain: "elite-20b16.firebaseapp.com",
  projectId: "elite-20b16",
  storageBucket: "elite-20b16.firebasestorage.app",
  messagingSenderId: "977157837636",
  appId: "1:977157837636:web:f153e2b8c7f77f6e547d11",
  measurementId: "G-TYJ92CBJ3K",
  databaseURL: "https://elite-20b16-default-rtdb.firebaseio.com"
};

const fbApp = initializeApp(firebaseConfig);
const fbDb = getDatabase(fbApp);

export const GITHUB_OWNER = "zenon90";
export const GITHUB_REPO = "elite.storage";
export const GITHUB_BRANCH = "main";
export const DEV_PHONE = "201117092028";
export const TELEGRAM_BOT_TOKEN = "9068631897:AAFRSKxOZZS29lquSD9ACfzqaG4ZXNklIcc";

const TOKEN_STORAGE_KEY = "elite_gh_pat_v3";
const SESSION_STORAGE_KEY = "elite_user_session_v3";
const CACHE_TTL = 4000;
const memoryCache = new Map();

export function getGitHubToken() {
  return localStorage.getItem(TOKEN_STORAGE_KEY) || "";
}

export async function syncGitHubTokenFromCloud() {
  const localTok = getGitHubToken();
  try {
    const snap = await get(ref(fbDb, "config/githubToken"));
    if (snap.exists() && snap.val()) {
      const cloudTok = String(snap.val()).trim();
      if (cloudTok && cloudTok !== localTok) {
        localStorage.setItem(TOKEN_STORAGE_KEY, cloudTok);
      }
      return cloudTok;
    }
  } catch (_) {}
  return localTok;
}

export async function saveGitHubTokenToCloud(token) {
  const clean = String(token || "").trim();
  if (!clean) throw new Error("يرجى إدخال مفتاح GitHub صالح.");
  localStorage.setItem(TOKEN_STORAGE_KEY, clean);
  try {
    await set(ref(fbDb, "config/githubToken"), clean);
  } catch (err) {
    console.warn("Firebase token sync warning:", err?.message || err);
  }
  return true;
}

export async function clearGitHubTokenFromCloud() {
  localStorage.removeItem(TOKEN_STORAGE_KEY);
  try {
    await remove(ref(fbDb, "config/githubToken"));
  } catch (err) {
    console.warn("Firebase token remove warning:", err?.message || err);
  }
  return true;
}

export function getSession() {
  try {
    const raw = localStorage.getItem(SESSION_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function setSession(userObj) {
  if (!userObj) {
    localStorage.removeItem(SESSION_STORAGE_KEY);
  } else {
    localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(userObj));
  }
}

export function normalizePhone(phone) {
  return String(phone || "").replace(/[^\d]/g, "");
}

export function cdnUrl(path) {
  const clean = String(path || "").replace(/^\/+/, "");
  return `https://cdn.jsdelivr.net/gh/${GITHUB_OWNER}/${GITHUB_REPO}@${GITHUB_BRANCH}/${clean}`;
}

export function rawUrl(path) {
  const clean = String(path || "").replace(/^\/+/, "");
  return `https://raw.githubusercontent.com/${GITHUB_OWNER}/${GITHUB_REPO}/${GITHUB_BRANCH}/${clean}`;
}

export function resolveMediaUrl(url) {
  if (!url) return "";
  if (url.startsWith("data:") || url.startsWith("blob:") || url.startsWith("http://") || url.startsWith("https://")) {
    return url;
  }
  return cdnUrl(url);
}

function utf8ToBase64(str) {
  const bytes = new TextEncoder().encode(str);
  let bin = "";
  for (let i = 0; i < bytes.length; i++) {
    bin += String.fromCharCode(bytes[i]);
  }
  return btoa(bin);
}

function base64ToUtf8(b64) {
  const bin = atob(b64.replace(/\s/g, ""));
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    bytes[i] = bin.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

export async function ghGet(path, fallback = null, forceFresh = false) {
  const cleanPath = String(path || "").replace(/^\/+/, "");
  const now = Date.now();
  if (!forceFresh && memoryCache.has(cleanPath)) {
    const cached = memoryCache.get(cleanPath);
    if (now - cached.ts < CACHE_TTL) {
      return structuredClone(cached.data);
    }
  }

  let token = getGitHubToken();
  if (!token) token = await syncGitHubTokenFromCloud();

  try {
    const headers = { Accept: "application/vnd.github+json" };
    if (token) headers.Authorization = `Bearer ${token}`;

    const apiUrl = `https://api.github.com/repos/${GITHUB_OWNER}/${GITHUB_REPO}/contents/${cleanPath}?ref=${GITHUB_BRANCH}&_=${now}`;
    const res = await fetch(apiUrl, { headers, cache: "no-store" });
    if (res.status === 404) {
      return fallback;
    }
    if (res.ok) {
      const json = await res.json();
      if (json && json.content) {
        const text = base64ToUtf8(json.content);
        const parsed = JSON.parse(text);
        memoryCache.set(cleanPath, { ts: now, data: parsed, sha: json.sha });
        return structuredClone(parsed);
      }
    }
  } catch (_) {}

  try {
    const fallbackRes = await fetch(`${rawUrl(cleanPath)}?t=${now}`, { cache: "no-store" });
    if (fallbackRes.ok) {
      const parsed = await fallbackRes.json();
      memoryCache.set(cleanPath, { ts: now, data: parsed });
      return structuredClone(parsed);
    }
  } catch (_) {}

  return fallback;
}

export async function ghSet(path, data, message = "Update data") {
  const cleanPath = String(path || "").replace(/^\/+/, "");
  let token = getGitHubToken();
  if (!token) token = await syncGitHubTokenFromCloud();
  if (!token) {
    throw new Error("مفتاح GitHub غير محفوظ. يرجى إدخاله في لوحة تحكم المطور.");
  }

  const headers = {
    Accept: "application/vnd.github+json",
    Authorization: `Bearer ${token}`,
    "Content-Type": "application/json"
  };

  for (let attempt = 0; attempt < 3; attempt++) {
    let sha = undefined;
    try {
      const checkRes = await fetch(
        `https://api.github.com/repos/${GITHUB_OWNER}/${GITHUB_REPO}/contents/${cleanPath}?ref=${GITHUB_BRANCH}&_=${Date.now()}`,
        { headers, cache: "no-store" }
      );
      if (checkRes.ok) {
        const existing = await checkRes.json();
        sha = existing.sha;
      } else if (checkRes.status !== 404) {
        const errJson = await checkRes.json().catch(() => ({}));
        throw new Error(errJson.message || `خطأ GitHub (${checkRes.status})`);
      }
    } catch (e) {
      if (attempt === 2) throw e;
    }

    const body = {
      message,
      content: utf8ToBase64(JSON.stringify(data, null, 2)),
      branch: GITHUB_BRANCH
    };
    if (sha) body.sha = sha;

    const putRes = await fetch(
      `https://api.github.com/repos/${GITHUB_OWNER}/${GITHUB_REPO}/contents/${cleanPath}`,
      {
        method: "PUT",
        headers,
        body: JSON.stringify(body)
      }
    );

    if (putRes.ok) {
      const saved = await putRes.json();
      memoryCache.set(cleanPath, { ts: Date.now(), data: structuredClone(data), sha: saved?.content?.sha });
      return true;
    }

    if (putRes.status === 409 && attempt < 2) {
      await new Promise((r) => setTimeout(r, 350));
      continue;
    }

    const errData = await putRes.json().catch(() => ({}));
    throw new Error(errData.message || `فشل الحفظ في GitHub (${putRes.status})`);
  }
  return false;
}

export async function compressImageFile(file, maxWidth = 1080, quality = 0.82) {
  return new Promise((resolve) => {
    if (!file || !file.type.startsWith("image/") || file.type === "image/gif") {
      resolve(file);
      return;
    }
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(url);
      let w = img.width;
      let h = img.height;
      if (w > maxWidth) {
        h = Math.round((h * maxWidth) / w);
        w = maxWidth;
      }
      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d");
      ctx.drawImage(img, 0, 0, w, h);
      canvas.toBlob(
        (blob) => {
          if (blob) {
            resolve(new File([blob], file.name.replace(/\.[^.]+$/, ".jpg"), { type: "image/jpeg" }));
          } else {
            resolve(file);
          }
        },
        "image/jpeg",
        quality
      );
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(file);
    };
    img.src = url;
  });
}

export async function uploadToGitHubStorage(file, folder = "uploads") {
  let token = getGitHubToken();
  if (!token) token = await syncGitHubTokenFromCloud();
  if (!token) {
    throw new Error("مفتاح GitHub غير محفوظ. يرجى إدخاله في لوحة تحكم المطور.");
  }

  let targetFile = file;
  if (file && file.type && file.type.startsWith("image/")) {
    targetFile = await compressImageFile(file);
  }

  const ext = (targetFile.name.split(".").pop() || "bin").replace(/[^a-zA-Z0-9]/g, "");
  const filePath = `${folder}/${Date.now()}_${Math.random().toString(36).slice(2, 8)}.${ext}`;

  const base64Content = await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const res = String(reader.result || "");
      const idx = res.indexOf(",");
      resolve(idx >= 0 ? res.slice(idx + 1) : res);
    };
    reader.onerror = () => reject(new Error("تعذر قراءة الملف المحدد."));
    reader.readAsDataURL(targetFile);
  });

  const res = await fetch(
    `https://api.github.com/repos/${GITHUB_OWNER}/${GITHUB_REPO}/contents/${filePath}`,
    {
      method: "PUT",
      headers: {
        Accept: "application/vnd.github+json",
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        message: `Upload ${filePath}`,
        content: base64Content,
        branch: GITHUB_BRANCH
      })
    }
  );

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || `فشل رفع الملف (${res.status})`);
  }

  return cdnUrl(filePath);
}

export async function clearEntireStorageSpace() {
  let token = getGitHubToken();
  if (!token) token = await syncGitHubTokenFromCloud();
  if (!token) {
    throw new Error("مفتاح GitHub غير محفوظ.");
  }

  const headers = {
    Accept: "application/vnd.github+json",
    Authorization: `Bearer ${token}`,
    "Content-Type": "application/json"
  };

  const treeRes = await fetch(
    `https://api.github.com/repos/${GITHUB_OWNER}/${GITHUB_REPO}/git/trees/${GITHUB_BRANCH}?recursive=1&_=${Date.now()}`,
    { headers, cache: "no-store" }
  );

  if (treeRes.ok) {
    const treeData = await treeRes.json();
    const blobs = (treeData.tree || []).filter(
      (item) => item.type === "blob" && item.path !== "README.md"
    );
    for (const item of blobs) {
      await fetch(
        `https://api.github.com/repos/${GITHUB_OWNER}/${GITHUB_REPO}/contents/${item.path}`,
        {
          method: "DELETE",
          headers,
          body: JSON.stringify({
            message: `Clear storage: ${item.path}`,
            sha: item.sha,
            branch: GITHUB_BRANCH
          })
        }
      ).catch(() => {});
    }
  }

  memoryCache.clear();
  return true;
}

export function applyThemeMode() {
  document.documentElement.setAttribute("data-theme", "dark");
  document.body.classList.add("dark-mode");
  document.body.classList.remove("light-mode");
}

export function fleurSVG(size = 26) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" style="filter: drop-shadow(0 0 8px rgba(245,196,81,0.85)); vertical-align: middle;">
    <defs>
      <linearGradient id="eliteGoldGrad" x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stop-color="#fff3b0"/>
        <stop offset="45%" stop-color="#f5c451"/>
        <stop offset="100%" stop-color="#c98a14"/>
      </linearGradient>
    </defs>
    <path d="M32 6C27 16 25 25 28 35H36C39 25 37 16 32 6Z" fill="url(#eliteGoldGrad)"/>
    <path d="M26 35C18 26 9 27 8 36C7 43 15 47 23 42C24 40 25 38 26 35Z" fill="url(#eliteGoldGrad)"/>
    <path d="M38 35C46 26 55 27 56 36C57 43 49 47 41 42C40 40 39 38 38 35Z" fill="url(#eliteGoldGrad)"/>
    <rect x="18" y="38" width="28" height="4.5" rx="2.25" fill="#fff3b0"/>
    <path d="M27 43L23 56L32 52L41 56L37 43H27Z" fill="url(#eliteGoldGrad)"/>
  </svg>`;
}

export function neonIcon(name, size = 24) {
  const stroke = "#f5c451";
  const accent = "#a855f7";
  const icons = {
    crown: `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${stroke}" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" style="filter:drop-shadow(0 0 6px rgba(245,196,81,0.7))"><path d="M3 18h18M4 15l2-9 6 5 6-5 2 9H4z"/><circle cx="12" cy="4" r="1.2" fill="${accent}" stroke="none"/></svg>`,
    shield: `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${accent}" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" style="filter:drop-shadow(0 0 6px rgba(168,85,247,0.75))"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="M9 12l2 2 4-4" stroke="${stroke}"/></svg>`,
    news: `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${stroke}" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" style="filter:drop-shadow(0 0 6px rgba(245,196,81,0.7))"><path d="M4 22h16a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2H8a2 2 0 0 0-2 2v16a2 2 0 0 1-2 2Zm0 0a2 2 0 0 1-2-2v-9c0-1.1.9-2 2-2h2"/><path d="M10 6h8M10 10h8M10 14h5" stroke="${accent}"/></svg>`,
    admin: `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${accent}" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" style="filter:drop-shadow(0 0 6px rgba(168,85,247,0.75))"><polygon points="12 2 15 8.5 22 9.3 17 14 18.2 21 12 17.7 5.8 21 7 14 2 9.3 9 8.5 12 2" stroke="${stroke}"/></svg>`,
    chat: `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${stroke}" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" style="filter:drop-shadow(0 0 6px rgba(245,196,81,0.7))"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/><circle cx="9" cy="12" r="1" fill="${accent}"/><circle cx="12" cy="12" r="1" fill="${accent}"/><circle cx="15" cy="12" r="1" fill="${accent}"/></svg>`,
    forms: `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${accent}" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" style="filter:drop-shadow(0 0 6px rgba(168,85,247,0.75))"><rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 7h8M8 11h8M8 15h5" stroke="${stroke}"/></svg>`,
    rules: `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${stroke}" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" style="filter:drop-shadow(0 0 6px rgba(245,196,81,0.7))"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/><path d="M9 7h6" stroke="${accent}"/></svg>`,
    bank: `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${stroke}" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" style="filter:drop-shadow(0 0 6px rgba(245,196,81,0.7))"><polygon points="12 2 2 7 22 7 12 2"/><line x1="6" y1="10" x2="6" y2="18"/><line x1="10" y1="10" x2="10" y2="18"/><line x1="14" y1="10" x2="14" y2="18"/><line x1="18" y1="10" x2="18" y2="18"/><rect x="2" y="18" width="20" height="3" rx="1" stroke="${accent}"/></svg>`,
    profile: `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${stroke}" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" style="filter:drop-shadow(0 0 6px rgba(245,196,81,0.7))"><circle cx="12" cy="8" r="4"/><path d="M4 20c1.5-4 14.5-4 16 0" stroke="${accent}"/></svg>`,
    settings: `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${accent}" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" style="filter:drop-shadow(0 0 6px rgba(168,85,247,0.75))"><circle cx="12" cy="12" r="3" stroke="${stroke}"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>`,
    empire: `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${stroke}" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" style="filter:drop-shadow(0 0 6px rgba(245,196,81,0.75))"><path d="M12 2L4 6v6c0 5.5 3.8 10.7 8 12 4.2-1.3 8-6.5 8-12V6l-8-4z"/><path d="M12 7v10M8 11h8" stroke="${accent}"/></svg>`,
    dev: `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${accent}" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" style="filter:drop-shadow(0 0 6px rgba(168,85,247,0.75))"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/><line x1="14" y1="4" x2="10" y2="20" stroke="${stroke}"/></svg>`,
    bot: `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${stroke}" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" style="filter:drop-shadow(0 0 6px rgba(245,196,81,0.7))"><rect x="3" y="8" width="18" height="12" rx="3"/><line x1="12" y1="2" x2="12" y2="8"/><circle cx="12" cy="2" r="1.5" fill="${accent}"/><circle cx="9" cy="14" r="1.5" fill="${accent}"/><circle cx="15" cy="14" r="1.5" fill="${accent}"/></svg>`,
    home: `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${stroke}" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9.5L12 3l9 6.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1V9.5z"/></svg>`,
    download: `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${stroke}" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>`,
    logout: `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="#f87171" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>`
  };
  return icons[name] || icons.crown;
}

export function loadingSpinnerHTML(label = "") {
  return `<div class="infinity-loader-wrap" style="display:flex;flex-direction:column;align-items:center;justify-content:center;width:100%;min-height:110px;margin:0 auto;text-align:center;">
    <div class="infinity-loader"><span></span><span></span></div>
    ${label ? `<div style="margin-top:8px;font-size:12px;color:var(--text-muted);">${label}</div>` : ""}
  </div>`;
}

export function formatPresenceText(user) {
  if (!user) return "";
  const privacy = user.privacy || {};
  if (privacy.hideLastSeen) return "";
  const lastSeen = Number(user.lastSeen || 0);
  if (!lastSeen) return "";
  const diff = Date.now() - lastSeen;
  if (diff <= 90 * 1000) {
    return "متصل الآن";
  }
  const mins = Math.floor(diff / 60000);
  if (mins < 60) return `آخر ظهور منذ ${mins} دقيقة`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `آخر ظهور منذ ${hours} ساعة`;
  const d = new Date(lastSeen);
  return `آخر ظهور ${d.toLocaleDateString("ar-EG")} ${d.toLocaleTimeString("ar-EG", { hour: "2-digit", minute: "2-digit" })}`;
}

export function parseYouTubeId(url) {
  if (!url) return "";
  const s = String(url).trim();
  const patterns = [
    /youtube\.com\/shorts\/([a-zA-Z0-9_-]{6,})/,
    /youtu\.be\/([a-zA-Z0-9_-]{6,})/,
    /youtube\.com\/watch\?v=([a-zA-Z0-9_-]{6,})/,
    /youtube\.com\/embed\/([a-zA-Z0-9_-]{6,})/
  ];
  for (const p of patterns) {
    const m = s.match(p);
    if (m && m[1]) return m[1];
  }
  return "";
}

export function renderDesignMediaHTML(mediaUrl, altText = "تصميم") {
  if (!mediaUrl) return "";
  const ytId = parseYouTubeId(mediaUrl);
  if (ytId) {
    return `<div style="position:relative;width:100%;aspect-ratio:9/16;max-height:360px;border-radius:16px;overflow:hidden;border:1px solid rgba(245,196,81,0.45);background:#000;">
      <iframe src="https://www.youtube.com/embed/${ytId}?autoplay=1&loop=1&playlist=${ytId}&rel=0" title="${altText}" style="width:100%;height:100%;border:0;" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe>
    </div>`;
  }
  const src = resolveMediaUrl(mediaUrl);
  return `<video src="${src}" autoplay loop playsinline controls style="width:100%;max-height:360px;border-radius:16px;border:1px solid rgba(245,196,81,0.45);background:#000;object-fit:cover;"></video>`;
}

export function buildLinkPreviewHTML(text) {
  if (!text) return "";
  const match = String(text).match(/(https?:\/\/[^\s<>"']+)/i);
  if (!match) return "";
  const url = match[1];
  let domain = url;
  try {
    domain = new URL(url).hostname.replace(/^www\./, "");
  } catch (_) {}
  return `<a href="${url}" target="_blank" rel="noopener noreferrer" class="wa-link-preview" style="display:block;margin-top:8px;padding:10px 12px;border-radius:12px;background:rgba(15,10,28,0.85);border-right:3px solid #f5c451;text-decoration:none;color:inherit;">
    <div style="font-size:11px;color:#f5c451;font-weight:700;">${domain}</div>
    <div style="font-size:12px;color:#e5e7eb;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-top:2px;">${url}</div>
  </a>`;
}

export async function getUserEffectiveRole(sessionUser) {
  if (!sessionUser) return { isDev: false, isEmperor: false, isVice: false, rank: "", supervisors: {} };
  const phone = normalizePhone(sessionUser.phone);
  const isDev = phone === DEV_PHONE || sessionUser.role === "developer";
  const leadership = await ghGet("data/leadership.json", {});
  const isEmperor = Boolean(leadership?.emperor?.phone && normalizePhone(leadership.emperor.phone) === phone);
  const isVice = Boolean(leadership?.vice?.phone && normalizePhone(leadership.vice.phone) === phone);
  const users = await ghGet("data/users.json", {});
  const dbUser = users?.[phone] || sessionUser;
  const supervisors = await ghGet("data/supervisors.json", {});
  return {
    isDev,
    isEmperor,
    isVice,
    isHighCommand: isDev || isEmperor || isVice,
    rank: dbUser.rank || "",
    supervisors: supervisors || {}
  };
}

function injectFavicon() {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="16" fill="#090612"/><path d="M32 6C27 16 25 25 28 35H36C39 25 37 16 32 6Z" fill="#f5c451"/><path d="M26 35C18 26 9 27 8 36C7 43 15 47 23 42C24 40 25 38 26 35Z" fill="#f5c451"/><path d="M38 35C46 26 55 27 56 36C57 43 49 47 41 42C40 40 39 38 38 35Z" fill="#f5c451"/><rect x="18" y="38" width="28" height="4.5" rx="2.25" fill="#fff3b0"/><path d="M27 43L23 56L32 52L41 56L37 43H27Z" fill="#f5c451"/></svg>`;
  const href = `data:image/svg+xml,${encodeURIComponent(svg)}`;
  let link = document.querySelector("link[rel*='icon']");
  if (!link) {
    link = document.createElement("link");
    link.rel = "icon";
    document.head.appendChild(link);
  }
  link.href = href;
}

function setupPersistentAudio() {
  if (document.getElementById("elite-bg-audio")) return;
  const audio = document.createElement("audio");
  audio.id = "elite-bg-audio";
  audio.src = "audio.mp3";
  audio.loop = true;
  audio.preload = "auto";
  document.body.appendChild(audio);

  const savedTime = parseFloat(sessionStorage.getItem("elite_audio_time") || "0");
  const wasPlaying = sessionStorage.getItem("elite_audio_playing") === "1";

  audio.addEventListener("loadedmetadata", () => {
    if (!isNaN(savedTime) && savedTime > 0 && savedTime < audio.duration) {
      audio.currentTime = savedTime;
    }
    if (wasPlaying) {
      audio.play().catch(() => {});
    }
  });

  setInterval(() => {
    if (!audio.paused) {
      sessionStorage.setItem("elite_audio_time", String(audio.currentTime));
      sessionStorage.setItem("elite_audio_playing", "1");
    }
  }, 800);

  window.addEventListener("beforeunload", () => {
    sessionStorage.setItem("elite_audio_time", String(audio.currentTime || 0));
    sessionStorage.setItem("elite_audio_playing", audio.paused ? "0" : "1");
  });

  const btn = document.createElement("button");
  btn.id = "elite-music-fab";
  btn.type = "button";
  btn.title = "تشغيل / إيقاف الموسيقى";
  btn.innerHTML = `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#f5c451" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 18v-6a9 9 0 0 1 18 0v6"/><path d="M21 19a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3zM3 19a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2H3z"/></svg>`;
  btn.style.cssText = "position:fixed;bottom:18px;left:18px;z-index:9998;width:48px;height:48px;border-radius:50%;border:1.5px solid rgba(245,196,81,0.7);background:radial-gradient(circle at top,#24153d,#0b0716);box-shadow:0 0 18px rgba(168,85,247,0.55);display:flex;align-items:center;justify-content:center;cursor:pointer;";

  btn.addEventListener("click", () => {
    if (audio.paused) {
      audio.play().then(() => {
        sessionStorage.setItem("elite_audio_playing", "1");
        btn.style.boxShadow = "0 0 22px rgba(245,196,81,0.9)";
      }).catch(() => {});
    } else {
      audio.pause();
      sessionStorage.setItem("elite_audio_playing", "0");
      btn.style.boxShadow = "0 0 14px rgba(168,85,247,0.45)";
    }
  });

  document.body.appendChild(btn);
}

async function startPresenceHeartbeat(session) {
  if (!session || !session.phone) return;
  const phone = normalizePhone(session.phone);
  const beat = async () => {
    try {
      const users = await ghGet("data/users.json", {}, true);
      if (users && users[phone]) {
        users[phone].lastSeen = Date.now();
        await ghSet("data/users.json", users, "Presence heartbeat");
      }
    } catch (_) {}
  };
  beat();
  setInterval(beat, 50000);
}

export async function initLayout(pageTitle = "ELITE") {
  applyThemeMode();
  injectFavicon();
  await syncGitHubTokenFromCloud();

  const session = getSession();
  const perms = await getUserEffectiveRole(session);
  const settings = await ghGet("data/settings.json", {});
  const apkUrl = settings?.apkUrl || "";

  if (!document.getElementById("elite-topbar")) {
    const header = document.createElement("header");
    header.id = "elite-topbar";
    header.className = "topbar";
    header.innerHTML = `
      <button id="elite-menu-btn" type="button" class="icon-btn" aria-label="القائمة">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#f5c451" stroke-width="2.2" stroke-linecap="round"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg>
      </button>
      <a href="index.html" class="brand-logo" style="display:flex;align-items:center;gap:8px;text-decoration:none;">
        ${fleurSVG(26)}
        <span style="font-weight:900;letter-spacing:2px;background:linear-gradient(90deg,#fff3b0,#f5c451,#c084fc);-webkit-background-clip:text;-webkit-text-fill-color:transparent;">ELITE</span>
        ${fleurSVG(26)}
      </a>
      <a href="${session ? "profile.html" : "auth.html"}" class="icon-btn" aria-label="الملف الشخصي">
        ${neonIcon("profile", 22)}
      </a>
    `;
    document.body.prepend(header);
  }

  if (!document.getElementById("elite-drawer")) {
    const backdrop = document.createElement("div");
    backdrop.id = "elite-drawer-backdrop";
    backdrop.className = "drawer-backdrop hidden";

    const drawer = document.createElement("aside");
    drawer.id = "elite-drawer";
    drawer.className = "side-drawer";

    const navItems = [
      { href: "index.html", icon: "home", label: "الشاشة الرئيسية" },
      { href: "ranks.html", icon: "crown", label: "الرتب" },
      { href: "guilds.html", icon: "shield", label: "النقابات" },
      { href: "news.html", icon: "news", label: "الصحيفة" },
      { href: "admin.html", icon: "admin", label: "الأدمن" },
      { href: "chats.html", icon: "chat", label: "المحادثات" },
      { href: "forms.html", icon: "forms", label: "الإستمارات" },
      { href: "rules.html", icon: "rules", label: "القوانين" },
      { href: "bank.html", icon: "bank", label: "البنك" },
      { href: "profile.html", icon: "profile", label: "الملف الشخصي" },
      { href: "settings.html", icon: "settings", label: "الإعدادات" }
    ];

    if (perms.isHighCommand) {
      navItems.push({ href: "empire-panel.html", icon: "empire", label: "لوحة تحكم الإمبراطورية" });
    }
    if (perms.isDev) {
      navItems.push({ href: "dev-panel.html", icon: "dev", label: "لوحة تحكم المطور" });
      navItems.push({ href: "bot-panel.html", icon: "bot", label: "لوحة تحكم البوت" });
    }

    drawer.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;padding:16px;border-bottom:1px solid rgba(245,196,81,0.2);">
        <div style="display:flex;align-items:center;gap:8px;font-weight:900;color:#f5c451;">${fleurSVG(24)}<span>ELITE EMPIRE</span></div>
        <button id="elite-drawer-close" type="button" class="icon-btn" style="color:#f5c451;font-size:20px;">✕</button>
      </div>
      <nav style="display:flex;flex-direction:column;gap:6px;padding:12px;overflow-y:auto;flex:1;">
        ${navItems
          .map(
            (item) => `<a href="${item.href}" class="drawer-link" style="display:flex;align-items:center;gap:12px;padding:11px 14px;border-radius:12px;text-decoration:none;color:#f3f4f6;background:rgba(255,255,255,0.03);border:1px solid rgba(168,85,247,0.18);">
              ${neonIcon(item.icon, 20)}
              <span style="font-size:14px;font-weight:700;">${item.label}</span>
            </a>`
          )
          .join("")}
        ${
          apkUrl
            ? `<a href="${resolveMediaUrl(apkUrl)}" download class="drawer-link" style="display:flex;align-items:center;gap:12px;padding:11px 14px;border-radius:12px;text-decoration:none;color:#f5c451;background:rgba(245,196,81,0.1);border:1px solid rgba(245,196,81,0.4);">
                ${neonIcon("download", 20)}
                <span style="font-size:14px;font-weight:800;">تثبيت التطبيق (APK)</span>
              </a>`
            : ""
        }
        ${
          session
            ? `<button id="elite-logout-btn" type="button" style="display:flex;align-items:center;gap:12px;padding:11px 14px;border-radius:12px;background:rgba(239,68,68,0.12);border:1px solid rgba(239,68,68,0.35);color:#fca5a5;cursor:pointer;margin-top:8px;">
                ${neonIcon("logout", 20)}
                <span style="font-size:14px;font-weight:700;">تسجيل الخروج</span>
              </button>`
            : `<a href="auth.html" class="drawer-link" style="display:flex;align-items:center;gap:12px;padding:11px 14px;border-radius:12px;text-decoration:none;color:#f5c451;background:rgba(168,85,247,0.15);border:1px solid rgba(245,196,81,0.4);margin-top:8px;">
                ${neonIcon("profile", 20)}
                <span style="font-size:14px;font-weight:800;">تسجيل الدخول / إنشاء حساب</span>
              </a>`
        }
      </nav>
    `;

    document.body.appendChild(backdrop);
    document.body.appendChild(drawer);

    const openDrawer = () => {
      drawer.classList.add("open");
      backdrop.classList.remove("hidden");
    };
    const closeDrawer = () => {
      drawer.classList.remove("open");
      backdrop.classList.add("hidden");
    };

    document.getElementById("elite-menu-btn")?.addEventListener("click", openDrawer);
    document.getElementById("elite-drawer-close")?.addEventListener("click", closeDrawer);
    backdrop.addEventListener("click", closeDrawer);

    document.getElementById("elite-logout-btn")?.addEventListener("click", () => {
      setSession(null);
      window.location.href = "auth.html";
    });
  }

  setupPersistentAudio();
  if (session) {
    startPresenceHeartbeat(session);
  }
  return { session, perms };
}
