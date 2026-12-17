// ELITE EMPIRE - Core Cloud Storage & UI Engine (zenon90/elite.storage)
export const CONFIG = {
  repoOwner: "zenon90",
  storageRepo: "elite.storage",
  branch: "main",
  firebaseDbUrl: "https://elite-20b16-default-rtdb.firebaseio.com",
  devPhone: "201117092028",
  devPass: "zenfar135792468"
};

export const RANK_ORDER = [
  "متدرب",
  "فارس",
  "قائد فرقة",
  "نائب قائد",
  "قائد نقابة",
  "أدميرال",
  "حامل بيرق",
  "دوق",
  "ملك",
  "چيروس",
  "مستشار",
  "نائب الإمبراطور",
  "الإمبراطور",
  "المطور"
];

export const RANK_GROUPS = [
  { id: "supreme", title: "الرتب العليا", ranks: ["المطور", "الإمبراطور", "نائب الإمبراطور", "مستشار"] },
  { id: "jerus", title: "الرتب الچيروسية", ranks: ["چيروس"] },
  { id: "royal", title: "الرتب الملكية", ranks: ["ملك"] },
  { id: "ducal", title: "الرتب الدوقية", ranks: ["دوق", "حامل بيرق"] }
];

export const DEFAULT_GUILDS = [
  { id: "guild_1", name: "نقابة فرسان الظلام", icon: "shield", desc: "نخبة فرسان وحماة الإمبراطورية" },
  { id: "guild_2", name: "نقابة صقور النيون", icon: "crown", desc: "طليعة الهجوم والاستطلاع الملكي" },
  { id: "guild_3", name: "نقابة حراس العرش", icon: "sparkles", desc: "حماة القوانين والنظام الإمبراطوري" }
];

// Unregister stale service workers & apply permanent dark mode immediately
(function bootstrapImmediate() {
  try {
    if (document.documentElement) {
      document.documentElement.setAttribute("data-theme", "dark");
      document.documentElement.style.colorScheme = "dark";
    }
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.getRegistrations().then(regs => {
        for (const r of regs) r.update().catch(() => {});
      }).catch(() => {});
    }
  } catch (e) {}
})();

export function escapeHtml(str) {
  if (str === null || str === undefined) return "";
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function escapeAttr(str) {
  return escapeHtml(str);
}

export function generateId(prefix = "id") {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

export function formatTime(ts) {
  if (!ts) return "";
  try {
    const d = new Date(Number(ts));
    return d.toLocaleTimeString("ar-EG", { hour: "2-digit", minute: "2-digit" });
  } catch {
    return "";
  }
}

export function linkifyText(text) {
  const safe = escapeHtml(text || "");
  return safe.replace(/(https?:\/\/[^\s<]+)/g, url => `<a href="${url}" target="_blank" rel="noopener noreferrer" style="color:var(--gold);text-decoration:underline;">${url}</a>`);
}

export function buildLinkPreviewHTML(text) {
  if (!text) return "";
  const match = String(text).match(/(https?:\/\/[^\s<]+)/);
  if (!match) return "";
  const url = match[1];
  let domain = url;
  try { domain = new URL(url).hostname; } catch {}
  return `
    <a href="${escapeAttr(url)}" target="_blank" rel="noopener noreferrer" class="wa-link-preview" style="display:block;margin-top:8px;padding:10px 12px;border-radius:12px;background:rgba(139,92,246,0.12);border-right:3px solid var(--gold);text-decoration:none;color:inherit;">
      <div style="font-size:11px;color:var(--gold);font-weight:700;margin-bottom:2px;">${escapeHtml(domain)}</div>
      <div style="font-size:12px;color:#e5e7eb;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(url)}</div>
    </a>
  `;
}

export function fleurSVG(size = 24) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" style="filter:drop-shadow(0 0 8px rgba(245,197,66,0.85));vertical-align:middle;">
    <defs>
      <linearGradient id="eliteGoldGrad" x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stop-color="#FFF3B0"/>
        <stop offset="50%" stop-color="#F5C542"/>
        <stop offset="100%" stop-color="#D97706"/>
      </linearGradient>
    </defs>
    <path d="M32 6C27 16 25 24 28 34H36C39 24 37 16 32 6Z" fill="url(#eliteGoldGrad)"/>
    <path d="M26 34C18 24 10 24 8 32C6 39 14 43 22 39L26 34Z" fill="url(#eliteGoldGrad)"/>
    <path d="M38 34C46 24 54 24 56 32C58 39 50 43 42 39L38 34Z" fill="url(#eliteGoldGrad)"/>
    <rect x="18" y="37" width="28" height="5" rx="2.5" fill="url(#eliteGoldGrad)"/>
    <path d="M26 42L32 58L38 42H26Z" fill="url(#eliteGoldGrad)"/>
  </svg>`;
}

export function neonIcon(name, size = 24) {
  const paths = {
    ranks: `<path d="M12 2L15 8L22 9L17 14L18 21L12 18L6 21L7 14L2 9L9 8L12 2Z" stroke="#F5C542" stroke-width="2" stroke-linejoin="round"/>`,
    crown: `<path d="M3 18H21L19 7L14 12L12 5L10 12L5 7L3 18Z" stroke="#F5C542" stroke-width="2" stroke-linejoin="round"/>`,
    guilds: `<path d="M12 3L20 7V13C20 17.5 16.5 21 12 22C7.5 21 4 17.5 4 13V7L12 3Z" stroke="#A855F7" stroke-width="2" stroke-linejoin="round"/>`,
    shield: `<path d="M12 3L20 7V13C20 17.5 16.5 21 12 22C7.5 21 4 17.5 4 13V7L12 3Z" stroke="#A855F7" stroke-width="2" stroke-linejoin="round"/>`,
    news: `<rect x="4" y="4" width="16" height="16" rx="3" stroke="#F5C542" stroke-width="2"/><path d="M8 9H16M8 13H16M8 17H12" stroke="#A855F7" stroke-width="2" stroke-linecap="round"/>`,
    chats: `<path d="M21 11.5C21 16.2 16.9 20 12 20C10.3 20 8.7 19.5 7.3 18.7L3 20L4.3 15.8C3.5 14.5 3 13 3 11.5C3 6.8 7.1 3 12 3C16.9 3 21 6.8 21 11.5Z" stroke="#A855F7" stroke-width="2" stroke-linejoin="round"/>`,
    rules: `<path d="M6 3H16L20 7V21H6V3Z" stroke="#F5C542" stroke-width="2" stroke-linejoin="round"/><path d="M10 11H16M10 15H16" stroke="#A855F7" stroke-width="2" stroke-linecap="round"/>`,
    bank: `<path d="M3 10L12 4L21 10H3Z" stroke="#F5C542" stroke-width="2" stroke-linejoin="round"/><path d="M5 10V18M10 10V18M14 10V18M19 10V18M3 20H21" stroke="#A855F7" stroke-width="2" stroke-linecap="round"/>`,
    forms: `<rect x="5" y="3" width="14" height="18" rx="2" stroke="#A855F7" stroke-width="2"/><path d="M9 8H15M9 12H15M9 16H13" stroke="#F5C542" stroke-width="2" stroke-linecap="round"/>`,
    admin: `<circle cx="12" cy="8" r="4" stroke="#F5C542" stroke-width="2"/><path d="M5 20C5 16.5 8 14 12 14C16 14 19 16.5 19 20" stroke="#A855F7" stroke-width="2" stroke-linecap="round"/>`,
    profile: `<circle cx="12" cy="8" r="4" stroke="#F5C542" stroke-width="2"/><path d="M5 20C5 16.5 8 14 12 14C16 14 19 16.5 19 20" stroke="#F5C542" stroke-width="2" stroke-linecap="round"/>`,
    settings: `<circle cx="12" cy="12" r="3" stroke="#F5C542" stroke-width="2"/><path d="M12 2V5M12 19V22M4.9 4.9L7.1 7.1M16.9 16.9L19.1 19.1M2 12H5M19 12H22M4.9 19.1L7.1 16.9M16.9 7.1L19.1 4.9" stroke="#A855F7" stroke-width="2" stroke-linecap="round"/>`,
    bot: `<rect x="4" y="7" width="16" height="12" rx="3" stroke="#A855F7" stroke-width="2"/><circle cx="9" cy="13" r="1.5" fill="#F5C542"/><circle cx="15" cy="13" r="1.5" fill="#F5C542"/><path d="M12 3V7" stroke="#F5C542" stroke-width="2" stroke-linecap="round"/>`,
    empire: `<path d="M3 18H21L19 7L14 12L12 5L10 12L5 7L3 18Z" stroke="#F5C542" stroke-width="2" stroke-linejoin="round"/>`,
    dev: `<path d="M8 9L4 12L8 15M16 9L20 12L16 15M13 6L11 18" stroke="#F5C542" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`,
    sparkles: `<path d="M12 3L13.8 8.2L19 10L13.8 11.8L12 17L10.2 11.8L5 10L10.2 8.2L12 3Z" stroke="#F5C542" stroke-width="2" stroke-linejoin="round"/>`,
    home: `<path d="M3 11L12 4L21 11V20H14V14H10V20H3V11Z" stroke="#F5C542" stroke-width="2" stroke-linejoin="round"/>`,
    logout: `<path d="M15 3H19C20.1 3 21 3.9 21 5V19C21 20.1 20.1 21 19 21H15M10 17L15 12L10 7M15 12H3" stroke="#EF4444" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`,
    apk: `<path d="M12 3V15M12 15L7 10M12 15L17 10M4 19H20" stroke="#F5C542" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`
  };
  const inner = paths[name] || paths.sparkles;
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" style="filter:drop-shadow(0 0 6px rgba(168,85,247,0.75));vertical-align:middle;">${inner}</svg>`;
}

export function renderDesignMediaHTML(mediaUrl, altText = "") {
  if (!mediaUrl) return "";
  const url = String(mediaUrl).trim();
  const ytMatch = url.match(/(?:youtube\.com\/(?:shorts\/|watch\?v=|embed\/)|youtu\.be\/)([a-zA-Z0-9_-]{6,})/);
  if (ytMatch) {
    const vid = ytMatch[1];
    return `<div style="position:relative;width:100%;padding-top:125%;border-radius:14px;overflow:hidden;background:#000;margin-bottom:12px;">
      <iframe src="https://www.youtube.com/embed/${vid}?autoplay=1&loop=1&playlist=${vid}&rel=0" style="position:absolute;inset:0;width:100%;height:100%;border:0;" allow="autoplay; encrypted-media" allowfullscreen></iframe>
    </div>`;
  }
  return `<video src="${escapeAttr(url)}" autoplay loop muted playsinline controls style="width:100%;max-height:360px;border-radius:14px;background:#000;object-fit:cover;margin-bottom:12px;"></video>`;
}

// Token Management (Firebase + LocalStorage)
export async function fetchGithubTokenFromCloud() {
  const local = localStorage.getItem("elite_gh_token") || "";
  try {
    const res = await fetch(`${CONFIG.firebaseDbUrl}/config/githubToken.json`);
    if (res.ok) {
      const val = await res.json();
      if (val && typeof val === "string" && val.trim()) {
        localStorage.setItem("elite_gh_token", val.trim());
        return val.trim();
      }
    }
  } catch {}
  return local;
}

export async function saveGithubTokenToCloud(token) {
  const clean = String(token || "").trim();
  localStorage.setItem("elite_gh_token", clean);
  try {
    await fetch(`${CONFIG.firebaseDbUrl}/config/githubToken.json`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(clean)
    });
  } catch {}
  return clean;
}

export async function deleteGithubTokenFromCloud() {
  localStorage.removeItem("elite_gh_token");
  try {
    await fetch(`${CONFIG.firebaseDbUrl}/config/githubToken.json`, {
      method: "DELETE"
    });
  } catch {}
}

// GitHub Storage Engine (zenon90/elite.storage)
const memCache = new Map();

function normalizeStoragePath(path) {
  let p = String(path || "").replace(/^\/+/, "");
  if (!p.endsWith(".json") && !p.includes(".")) p = `data/${p}.json`;
  return p;
}

function utf8ToBase64(str) {
  const bytes = new TextEncoder().encode(str);
  let bin = "";
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin);
}

function base64ToUtf8(b64) {
  const bin = atob(b64.replace(/\s/g, ""));
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new TextDecoder().decode(bytes);
}

export async function ghGet(path, fallback = null, forceFresh = false) {
  const filePath = normalizeStoragePath(path);
  const now = Date.now();
  if (!forceFresh && memCache.has(filePath)) {
    const entry = memCache.get(filePath);
    if (now - entry.ts < 3500) return entry.data;
  }

  const token = await fetchGithubTokenFromCloud();
  const headers = { Accept: "application/vnd.github+json" };
  if (token) headers.Authorization = `Bearer ${token}`;

  try {
    const apiUrl = `https://api.github.com/repos/${CONFIG.repoOwner}/${CONFIG.storageRepo}/contents/${filePath}?ref=${CONFIG.branch}&t=${now}`;
    const res = await fetch(apiUrl, { headers, cache: "no-store" });
    if (res.status === 404) {
      memCache.set(filePath, { ts: now, data: fallback });
      return fallback;
    }
    if (res.ok) {
      const json = await res.json();
      if (json && json.content) {
        const parsed = JSON.parse(base64ToUtf8(json.content));
        memCache.set(filePath, { ts: now, data: parsed });
        return parsed;
      }
    }
  } catch {}

  try {
    const cdnUrl = `https://cdn.jsdelivr.net/gh/${CONFIG.repoOwner}/${CONFIG.storageRepo}@${CONFIG.branch}/${filePath}?t=${now}`;
    const cdnRes = await fetch(cdnUrl, { cache: "no-store" });
    if (cdnRes.ok) {
      const parsed = await cdnRes.json();
      memCache.set(filePath, { ts: now, data: parsed });
      return parsed;
    }
  } catch {}

  return fallback;
}

export async function ghSet(path, data) {
  const filePath = normalizeStoragePath(path);
  const token = await fetchGithubTokenFromCloud();
  if (!token) throw new Error("مفتاح GitHub غير مفعّل. يرجى إدخاله من لوحة تحكم المطور.");

  const apiUrl = `https://api.github.com/repos/${CONFIG.repoOwner}/${CONFIG.storageRepo}/contents/${filePath}`;
  const headers = {
    Accept: "application/vnd.github+json",
    Authorization: `Bearer ${token}`,
    "Content-Type": "application/json"
  };

  let sha = undefined;
  try {
    const check = await fetch(`${apiUrl}?ref=${CONFIG.branch}&t=${Date.now()}`, { headers, cache: "no-store" });
    if (check.ok) {
      const existing = await check.json();
      sha = existing.sha;
    }
  } catch {}

  const contentB64 = utf8ToBase64(JSON.stringify(data, null, 2));
  const body = {
    message: `Update ${filePath}`,
    content: contentB64,
    branch: CONFIG.branch
  };
  if (sha) body.sha = sha;

  const res = await fetch(apiUrl, {
    method: "PUT",
    headers,
    body: JSON.stringify(body)
  });

  if (!res.ok) {
    const errObj = await res.json().catch(() => ({}));
    throw new Error(errObj.message || `HTTP ${res.status}`);
  }

  memCache.set(filePath, { ts: Date.now(), data });
  return true;
}

export async function uploadToGitHubStorage(fileOrDataUrl, folder = "uploads") {
  const token = await fetchGithubTokenFromCloud();
  if (!token) throw new Error("مفتاح GitHub غير مفعّل.");

  let base64Data = "";
  let ext = "bin";

  if (typeof fileOrDataUrl === "string" && fileOrDataUrl.startsWith("data:")) {
    const m = fileOrDataUrl.match(/^data:([^;]+);base64,(.+)$/);
    if (!m) throw new Error("صيغة الملف غير صالحة");
    const mime = m[1];
    base64Data = m[2];
    ext = mime.split("/")[1]?.split("+")[0] || "bin";
  } else if (fileOrDataUrl instanceof File || fileOrDataUrl instanceof Blob) {
    const dataUrl = await fileToBase64(fileOrDataUrl);
    const m = dataUrl.match(/^data:([^;]+);base64,(.+)$/);
    base64Data = m[2];
    ext = (fileOrDataUrl.name && fileOrDataUrl.name.split(".").pop()) || (fileOrDataUrl.type.split("/")[1]) || "bin";
  } else {
    return String(fileOrDataUrl || "");
  }

  const filePath = `${folder}/${Date.now()}_${Math.random().toString(36).slice(2, 7)}.${ext}`;
  const apiUrl = `https://api.github.com/repos/${CONFIG.repoOwner}/${CONFIG.storageRepo}/contents/${filePath}`;

  const res = await fetch(apiUrl, {
    method: "PUT",
    headers: {
      Accept: "application/vnd.github+json",
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      message: `Upload ${filePath}`,
      content: base64Data,
      branch: CONFIG.branch
    })
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || `فشل الرفع (${res.status})`);
  }

  return `https://cdn.jsdelivr.net/gh/${CONFIG.repoOwner}/${CONFIG.storageRepo}@${CONFIG.branch}/${filePath}`;
}

export async function deleteFromGitHubStorage(cdnOrPath) {
  try {
    const token = await fetchGithubTokenFromCloud();
    if (!token || !cdnOrPath) return;
    let filePath = String(cdnOrPath);
    const marker = `@${CONFIG.branch}/`;
    if (filePath.includes(marker)) filePath = filePath.split(marker)[1].split("?")[0];
    const apiUrl = `https://api.github.com/repos/${CONFIG.repoOwner}/${CONFIG.storageRepo}/contents/${filePath}`;
    const headers = { Accept: "application/vnd.github+json", Authorization: `Bearer ${token}` };
    const getRes = await fetch(apiUrl, { headers });
    if (!getRes.ok) return;
    const info = await getRes.json();
    await fetch(apiUrl, {
      method: "DELETE",
      headers: { ...headers, "Content-Type": "application/json" },
      body: JSON.stringify({ message: `Delete ${filePath}`, sha: info.sha, branch: CONFIG.branch })
    });
  } catch {}
}

export async function clearEntireStorageSpace() {
  const token = await fetchGithubTokenFromCloud();
  if (!token) throw new Error("مفتاح GitHub غير مفعّل.");
  const headers = { Accept: "application/vnd.github+json", Authorization: `Bearer ${token}` };
  const treeRes = await fetch(`https://api.github.com/repos/${CONFIG.repoOwner}/${CONFIG.storageRepo}/git/trees/${CONFIG.branch}?recursive=1`, { headers });
  if (treeRes.ok) {
    const treeData = await treeRes.json();
    const files = (treeData.tree || []).filter(item => item.type === "blob");
    for (const f of files) {
      await fetch(`https://api.github.com/repos/${CONFIG.repoOwner}/${CONFIG.storageRepo}/contents/${f.path}`, {
        method: "DELETE",
        headers: { ...headers, "Content-Type": "application/json" },
        body: JSON.stringify({ message: `Clear ${f.path}`, sha: f.sha, branch: CONFIG.branch })
      }).catch(() => {});
    }
  }
  memCache.clear();
  return true;
}

// Media Helpers
export function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export function compressImageFile(file, maxW = 1080, quality = 0.82) {
  return new Promise(resolve => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      let w = img.width;
      let h = img.height;
      if (w > maxW) {
        h = Math.round((h * maxW) / w);
        w = maxW;
      }
      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d");
      ctx.drawImage(img, 0, 0, w, h);
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL("image/jpeg", quality));
    };
    img.onerror = async () => {
      URL.revokeObjectURL(url);
      resolve(await fileToBase64(file));
    };
    img.src = url;
  });
}

export async function compressVideoIfNeeded(file) {
  return await fileToBase64(file);
}

// User Session & Roles
export function getCurrentUser() {
  try {
    const raw = localStorage.getItem("elite_current_user");
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function setCurrentUser(user) {
  if (!user) {
    localStorage.removeItem("elite_current_user");
  } else {
    localStorage.setItem("elite_current_user", JSON.stringify(user));
  }
}

export function getEffectiveRole(user) {
  if (!user) return "عضو";
  const phone = String(user.phone || "").replace(/\D/g, "");
  if (phone === CONFIG.devPhone || user.role === "المطور") return "المطور";
  return user.rank || user.role || "عضو";
}

// Presence
export function formatPresenceText(lastSeen) {
  if (!lastSeen) return "غير متصل";
  const diff = Date.now() - Number(lastSeen);
  if (diff < 90000) return "متصل الآن";
  const mins = Math.floor(diff / 60000);
  if (mins < 60) return `آخر ظهور منذ ${mins} د`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `آخر ظهور منذ ${hrs} س`;
  return `آخر ظهور منذ ${Math.floor(hrs / 24)} ي`;
}

let presenceTimer = null;
export function startPresenceHeartbeat() {
  if (presenceTimer) return;
  const beat = async () => {
    const u = getCurrentUser();
    if (!u || !u.phone) return;
    try {
      const users = (await ghGet("users", {})) || {};
      if (users[u.phone]) {
        users[u.phone].lastSeen = Date.now();
        await ghSet("users", users);
      }
    } catch {}
  };
  beat();
  presenceTimer = setInterval(beat, 60000);
}

// Favorites & Notifications
export async function toggleFavorite(item) {
  const u = getCurrentUser();
  if (!u) {
    showToast("يرجى تسجيل الدخول أولاً");
    return false;
  }
  const favs = (await ghGet(`favorites/${u.phone}`, [])) || [];
  const idx = favs.findIndex(f => f.id === item.id);
  if (idx >= 0) {
    favs.splice(idx, 1);
    await ghSet(`favorites/${u.phone}`, favs);
    showToast("تمت الإزالة من المفضلة");
    return false;
  } else {
    favs.unshift({ ...item, savedAt: Date.now() });
    await ghSet(`favorites/${u.phone}`, favs);
    showToast("تمت الإضافة إلى المفضلة ⭐");
    return true;
  }
}

export async function createNotification(targetPhone, notif) {
  if (!targetPhone) return;
  try {
    const list = (await ghGet(`notifications/${targetPhone}`, [])) || [];
    list.unshift({ id: generateId("ntf"), read: false, createdAt: Date.now(), ...notif });
    await ghSet(`notifications/${targetPhone}`, list.slice(0, 50));
  } catch {}
}

// UI Helpers (Toast & Confirm)
export function showToast(msg) {
  let box = document.getElementById("eliteToastBox");
  if (!box) {
    box = document.createElement("div");
    box.id = "eliteToastBox";
    box.style.cssText = "position:fixed;bottom:24px;left:50%;transform:translateX(-50%);z-index:99999;display:flex;flex-direction:column;gap:8px;pointer-events:none;width:90%;max-width:380px;";
    document.body.appendChild(box);
  }
  const item = document.createElement("div");
  item.style.cssText = "background:rgba(18,12,32,0.96);border:1px solid rgba(245,197,66,0.6);color:#fff;padding:12px 16px;border-radius:14px;font-size:13px;font-weight:600;text-align:center;box-shadow:0 8px 25px rgba(0,0,0,0.6),0 0 15px rgba(168,85,247,0.35);transition:opacity 0.3s;";
  item.textContent = msg;
  box.appendChild(item);
  setTimeout(() => {
    item.style.opacity = "0";
    setTimeout(() => item.remove(), 300);
  }, 3000);
}

export function showConfirm(title, message) {
  return new Promise(resolve => {
    const overlay = document.createElement("div");
    overlay.style.cssText = "position:fixed;inset:0;background:rgba(5,3,12,0.85);backdrop-filter:blur(6px);z-index:99998;display:flex;align-items:center;justify-content:center;padding:16px;";
    overlay.innerHTML = `
      <div style="background:#120c24;border:1px solid rgba(245,197,66,0.45);border-radius:18px;padding:20px;max-width:360px;width:100%;text-align:center;box-shadow:0 0 30px rgba(168,85,247,0.35);">
        <h3 style="color:var(--gold,#F5C542);margin:0 0 10px;font-size:17px;">${escapeHtml(title)}</h3>
        <p style="color:#d1d5db;font-size:13.5px;line-height:1.6;margin:0 0 18px;">${escapeHtml(message)}</p>
        <div style="display:flex;gap:10px;justify-content:center;">
          <button id="elConfYes" style="flex:1;padding:10px;border-radius:12px;border:none;background:linear-gradient(135deg,#F5C542,#D97706);color:#090612;font-weight:800;cursor:pointer;">تأكيد</button>
          <button id="elConfNo" style="flex:1;padding:10px;border-radius:12px;border:1px solid rgba(168,85,247,0.5);background:rgba(168,85,247,0.15);color:#fff;font-weight:700;cursor:pointer;">إلغاء</button>
        </div>
      </div>
    `;
    document.body.appendChild(overlay);
    overlay.querySelector("#elConfYes").onclick = () => { overlay.remove(); resolve(true); };
    overlay.querySelector("#elConfNo").onclick = () => { overlay.remove(); resolve(false); };
  });
}

// Persistent Topbar, Sidebar, Favicon & Audio Player
export function initLayout(activeKey = "") {
  try {
    // 1. Favicon
    let link = document.querySelector("link[rel~='icon']");
    if (!link) {
      link = document.createElement("link");
      link.rel = "icon";
      document.head.appendChild(link);
    }
    const svgFav = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="16" fill="#0b0716"/><path d="M32 8C27 17 25 25 28 34H36C39 25 37 17 32 8Z" fill="#F5C542"/><path d="M26 34C18 25 10 25 8 32C6 39 14 43 22 39L26 34Z" fill="#F5C542"/><path d="M38 34C46 25 54 25 56 32C58 39 50 43 42 39L38 34Z" fill="#F5C542"/><rect x="18" y="37" width="28" height="5" rx="2.5" fill="#F5C542"/><path d="M26 42L32 56L38 42H26Z" fill="#F5C542"/></svg>`;
    link.href = "data:image/svg+xml;utf8," + encodeURIComponent(svgFav);

    // 2. Replace any [data-neon-icon] placeholders
    document.querySelectorAll("[data-neon-icon]").forEach(el => {
      const iconName = el.getAttribute("data-neon-icon");
      const sz = Number(el.getAttribute("data-size") || 26);
      el.innerHTML = neonIcon(iconName, sz);
    });

    // 3. Inject Topbar & Sidebar if not already present
    if (!document.getElementById("eliteTopbar")) {
      const user = getCurrentUser();
      const role = getEffectiveRole(user);
      const isDev = role === "المطور";
      const isEmp = isDev || role === "الإمبراطور" || role === "نائب الإمبراطور";
      const rankIdx = RANK_ORDER.indexOf(role);
      const isAdminRank = isEmp || rankIdx >= RANK_ORDER.indexOf("حامل بيرق");

      const topbar = document.createElement("header");
      topbar.id = "eliteTopbar";
      topbar.style.cssText = "position:sticky;top:0;z-index:900;display:flex;align-items:center;justify-content:space-between;padding:10px 14px;background:rgba(10,6,22,0.92);backdrop-filter:blur(12px);border-bottom:1px solid rgba(245,197,66,0.28);";
      topbar.innerHTML = `
        <button id="eliteMenuBtn" aria-label="القائمة" style="width:40px;height:40px;border-radius:12px;border:1px solid rgba(245,197,66,0.4);background:rgba(168,85,247,0.16);color:#F5C542;display:flex;align-items:center;justify-content:center;cursor:pointer;font-size:20px;">☰</button>
        <a href="index.html" style="display:flex;align-items:center;gap:8px;text-decoration:none;">
          ${fleurSVG(26)}
          <span style="font-weight:900;font-size:18px;letter-spacing:2px;background:linear-gradient(90deg,#FFF3B0,#F5C542,#A855F7);-webkit-background-clip:text;-webkit-text-fill-color:transparent;">ELITE</span>
        </a>
        <div style="display:flex;align-items:center;gap:8px;">
          <button id="eliteMusicBtn" title="الموسيقى" style="width:38px;height:38px;border-radius:50%;border:1px solid rgba(168,85,247,0.55);background:rgba(168,85,247,0.18);color:#F5C542;display:flex;align-items:center;justify-content:center;cursor:pointer;font-size:16px;">🎵</button>
          <a href="${user ? "profile.html" : "auth.html"}" style="width:38px;height:38px;border-radius:50%;border:1px solid rgba(245,197,66,0.5);background:rgba(245,197,66,0.12);display:flex;align-items:center;justify-content:center;overflow:hidden;text-decoration:none;">
            ${user && user.avatar ? `<img src="${escapeAttr(user.avatar)}" style="width:100%;height:100%;object-fit:cover;">` : neonIcon("profile", 20)}
          </a>
        </div>
      `;
      document.body.prepend(topbar);

      const drawerBackdrop = document.createElement("div");
      drawerBackdrop.id = "eliteDrawerBackdrop";
      drawerBackdrop.style.cssText = "position:fixed;inset:0;background:rgba(0,0,0,0.72);backdrop-filter:blur(4px);z-index:990;display:none;";

      const navItems = [
        { key: "home", href: "index.html", icon: "home", label: "الرئيسية" },
        { key: "ranks", href: "ranks.html", icon: "ranks", label: "الرتب" },
        { key: "guilds", href: "guilds.html", icon: "guilds", label: "النقابات" },
        { key: "news", href: "news.html", icon: "news", label: "الصحيفة" },
        { key: "chats", href: "chats.html", icon: "chats", label: "المحادثات" },
        { key: "rules", href: "rules.html", icon: "rules", label: "القوانين" },
        { key: "bank", href: "bank.html", icon: "bank", label: "البنك" }
      ];
      if (user) {
        navItems.push({ key: "forms", href: "forms.html", icon: "forms", label: "الاستمارات" });
        if (isAdminRank) navItems.push({ key: "admin", href: "admin.html", icon: "admin", label: "الأدمن" });
        navItems.push({ key: "profile", href: "profile.html", icon: "profile", label: "الملف الشخصي" });
        navItems.push({ key: "settings", href: "settings.html", icon: "settings", label: "الإعدادات" });
      }
      if (isEmp) {
        navItems.push({ key: "empire-panel", href: "empire-panel.html", icon: "empire", label: "لوحة تحكم الإمبراطورية" });
        navItems.push({ key: "bot-panel", href: "bot-panel.html", icon: "bot", label: "لوحة تحكم البوت" });
      }
      if (isDev) {
        navItems.push({ key: "dev-panel", href: "dev-panel.html", icon: "dev", label: "لوحة تحكم المطور" });
      }

      const drawer = document.createElement("aside");
      drawer.id = "eliteSidebar";
      drawer.style.cssText = "position:fixed;top:0;right:-290px;width:275px;height:100dvh;background:linear-gradient(180deg,#120b24 0%,#080510 100%);border-left:1px solid rgba(245,197,66,0.35);z-index:995;transition:right 0.22s ease;display:flex;flex-direction:column;padding:16px 12px;overflow-y:auto;";
      drawer.innerHTML = `
        <div style="display:flex;align-items:center;justify-content:space-between;padding-bottom:14px;border-bottom:1px solid rgba(255,255,255,0.08);margin-bottom:12px;">
          <div style="display:flex;align-items:center;gap:8px;">
            ${fleurSVG(24)}
            <span style="font-weight:900;color:#F5C542;font-size:16px;">ELITE EMPIRE</span>
          </div>
          <button id="eliteCloseDrawer" style="background:none;border:none;color:#9ca3af;font-size:20px;cursor:pointer;">✕</button>
        </div>
        <div style="display:flex;flex-direction:column;gap:6px;flex:1;">
          ${navItems.map(it => `
            <a href="${it.href}" style="display:flex;align-items:center;gap:10px;padding:10px 12px;border-radius:12px;text-decoration:none;color:${activeKey === it.key ? "#F5C542" : "#e5e7eb"};background:${activeKey === it.key ? "rgba(245,197,66,0.14)" : "transparent"};border:1px solid ${activeKey === it.key ? "rgba(245,197,66,0.35)" : "transparent"};font-weight:700;font-size:14px;">
              ${neonIcon(it.icon, 20)}
              <span>${it.label}</span>
            </a>
          `).join("")}
          <a id="eliteDownloadApkBtn" href="#" style="display:flex;align-items:center;gap:10px;padding:10px 12px;border-radius:12px;text-decoration:none;color:#F5C542;background:rgba(168,85,247,0.14);border:1px solid rgba(168,85,247,0.35);font-weight:700;font-size:14px;margin-top:6px;">
            ${neonIcon("apk", 20)}
            <span>تثبيت التطبيق (APK)</span>
          </a>
        </div>
        <div style="padding-top:12px;border-top:1px solid rgba(255,255,255,0.08);margin-top:12px;">
          ${user ? `
            <button id="eliteLogoutBtn" style="width:100%;display:flex;align-items:center;justify-content:center;gap:8px;padding:10px;border-radius:12px;border:1px solid rgba(239,68,68,0.45);background:rgba(239,68,68,0.12);color:#fca5a5;font-weight:700;cursor:pointer;">
              ${neonIcon("logout", 18)}
              <span>تسجيل الخروج</span>
            </button>
          ` : `
            <a href="auth.html" style="display:block;text-align:center;padding:10px;border-radius:12px;background:linear-gradient(135deg,#F5C542,#D97706);color:#090612;font-weight:800;text-decoration:none;">تسجيل الدخول / إنشاء حساب</a>
          `}
        </div>
      `;
      document.body.appendChild(drawerBackdrop);
      document.body.appendChild(drawer);

      const openDrawer = () => {
        drawerBackdrop.style.display = "block";
        drawer.style.right = "0";
      };
      const closeDrawer = () => {
        drawerBackdrop.style.display = "none";
        drawer.style.right = "-290px";
      };

      document.getElementById("eliteMenuBtn").onclick = openDrawer;
      document.getElementById("eliteCloseDrawer").onclick = closeDrawer;
      drawerBackdrop.onclick = closeDrawer;

      const logoutBtn = document.getElementById("eliteLogoutBtn");
      if (logoutBtn) {
        logoutBtn.onclick = () => {
          setCurrentUser(null);
          location.href = "auth.html";
        };
      }

      const apkBtn = document.getElementById("eliteDownloadApkBtn");
      if (apkBtn) {
        apkBtn.onclick = async e => {
          e.preventDefault();
          const meta = await ghGet("app_release", null);
          if (meta && meta.url) {
            window.open(meta.url, "_blank");
          } else {
            showToast("سيتم توفير رابط تحميل التطبيق قريباً من لوحة المطور");
          }
        };
      }

      // 4. Persistent Audio Player
      const audio = document.createElement("audio");
      audio.id = "eliteBgAudio";
      audio.src = "audio.mp3";
      audio.loop = true;
      audio.preload = "auto";
      document.body.appendChild(audio);

      const savedPos = parseFloat(sessionStorage.getItem("elite_audio_time") || "0");
      const wasPlaying = sessionStorage.getItem("elite_audio_playing") === "true";
      if (!isNaN(savedPos) && savedPos > 0) {
        audio.currentTime = savedPos;
      }

      const musicBtn = document.getElementById("eliteMusicBtn");
      const updateMusicUI = () => {
        if (!musicBtn) return;
        musicBtn.style.boxShadow = !audio.paused ? "0 0 14px rgba(245,197,66,0.85)" : "none";
        musicBtn.style.borderColor = !audio.paused ? "#F5C542" : "rgba(168,85,247,0.55)";
      };

      if (wasPlaying) {
        audio.play().then(updateMusicUI).catch(() => {});
      }

      musicBtn.onclick = () => {
        if (audio.paused) {
          audio.play().then(() => {
            sessionStorage.setItem("elite_audio_playing", "true");
            updateMusicUI();
          }).catch(() => showToast("اضغط مرة أخرى لتشغيل الصوت"));
        } else {
          audio.pause();
          sessionStorage.setItem("elite_audio_playing", "false");
          updateMusicUI();
        }
      };

      window.addEventListener("beforeunload", () => {
        sessionStorage.setItem("elite_audio_time", String(audio.currentTime || 0));
        sessionStorage.setItem("elite_audio_playing", String(!audio.paused));
      });
    }

    startPresenceHeartbeat();
  } catch (err) {
    console.error("initLayout error:", err);
  }
}

// Auto-run initLayout if page didn't invoke it yet
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", () => {
    setTimeout(() => { if (!document.getElementById("eliteTopbar")) initLayout(); }, 60);
  });
} else {
  setTimeout(() => { if (!document.getElementById("eliteTopbar")) initLayout(); }, 60);
}
