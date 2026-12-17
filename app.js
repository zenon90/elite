// ELITE EMPIRE - Core Engine (Storage: zenon90/elite.storage + Firebase Token Sync)
export const CONFIG = {
  REPO_OWNER: "zenon90",
  STORAGE_REPO: "elite.storage",
  BRANCH: "main",
  FIREBASE_DB_URL: "https://elite-20b16-default-rtdb.firebaseio.com",
  TELEGRAM_BOT_TOKEN: "9068631897:AAFRSKxOZZS29lquSD9ACfzqaG4ZXNklIcc",
  DEV_PHONE: "201117092028",
  DEV_PASS: "zenfar1357924682058",
  SITE_BASE: "https://zenon90.github.io/elite"
};

export const RANK_ORDER = [
  "عضو",
  "متدرب",
  "جنرال",
  "سيد",
  "نائب كابتن",
  "كابتن",
  "قائد أسطول",
  "نائب أدميرال",
  "أدميرال",
  "حامل بيرق",
  "نقيب",
  "حاكم إقليم",
  "مقدام",
  "فارس رفيع",
  "نائب قائد",
  "قائد فيلق",
  "بارون",
  "ماركيز",
  "أرشيدوق",
  "دوق",
  "دوق أعظم",
  "نائب الملك",
  "ملك",
  "إمبراطور سني",
  "سيد الكيانات",
  "كبير الچيروسيا",
  "نائب الإمبراطور",
  "الإمبراطور",
  "المطور"
];

export const RANK_GROUPS = {
  upper: {
    id: "upper",
    title: "قسم الرتب العليا",
    icon: "crown",
    ranks: ["كبير الچيروسيا", "سيد الكيانات", "إمبراطور سني"]
  },
  jirosiya: {
    id: "jirosiya",
    title: "الرتب الچيروسية",
    icon: "shield",
    ranks: ["حامل بيرق", "نقيب", "حاكم إقليم", "مقدام", "فارس رفيع", "نائب قائد", "قائد فيلق"]
  },
  royal: {
    id: "royal",
    title: "الرتب الملكية",
    icon: "star",
    ranks: ["ملك", "نائب الملك"]
  },
  ducal: {
    id: "ducal",
    title: "الرتب الدوقية",
    icon: "gem",
    ranks: ["دوق أعظم", "دوق", "أرشيدوق", "ماركيز", "بارون"]
  }
};

export const DEFAULT_GUILDS = [
  { id: "g_1", name: "نقابة الفجر الأسود", icon: "guilds" },
  { id: "g_2", name: "نقابة السيوف الذهبية", icon: "guilds" },
  { id: "g_3", name: "نقابة الظلال الملكية", icon: "guilds" },
  { id: "g_4", name: "نقابة التنين القرمزي", icon: "guilds" }
];

const _memCache = new Map();
const CACHE_TTL = 4000;

export function escapeHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function escapeAttr(str) {
  return escapeHtml(str).replace(/`/g, "&#96;");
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
  return safe.replace(/(https?:\/\/[^\s<]+)/g, (url) => {
    return `<a href="${url}" target="_blank" rel="noopener noreferrer" style="color:var(--gold);text-decoration:underline;word-break:break-all;">${url}</a>`;
  });
}

export function buildLinkPreviewHTML(text) {
  const match = String(text || "").match(/https?:\/\/[^\s<]+/);
  if (!match) return "";
  const url = match[0];
  let host = url;
  try {
    host = new URL(url).hostname.replace(/^www\./, "");
  } catch {}
  const isYt = /youtube\.com|youtu\.be/.test(host);
  const badge = isYt ? "YouTube Video" : host;
  return `
    <a href="${escapeAttr(url)}" target="_blank" rel="noopener noreferrer" class="wa-link-preview" style="display:block;margin-top:8px;padding:10px 12px;border-radius:12px;background:rgba(155,89,255,0.12);border-right:4px solid var(--gold);text-decoration:none;color:inherit;">
      <div style="font-size:11px;color:var(--gold);font-weight:700;margin-bottom:3px;">🔗 ${escapeHtml(badge)}</div>
      <div style="font-size:13px;font-weight:700;color:#fff;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${escapeHtml(host)}</div>
      <div style="font-size:11px;color:var(--muted);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;direction:ltr;text-align:left;">${escapeHtml(url)}</div>
    </a>
  `;
}

export function showToast(msg, type = "info") {
  let box = document.getElementById("elite-toast-container");
  if (!box) {
    box = document.createElement("div");
    box.id = "elite-toast-container";
    box.style.cssText = "position:fixed;bottom:78px;left:50%;transform:translateX(-50%);z-index:99999;display:flex;flex-direction:column;gap:8px;width:90%;max-width:380px;pointer-events:none;";
    document.body.appendChild(box);
  }
  const el = document.createElement("div");
  const border = type === "error" ? "#ff4d6d" : type === "success" ? "#f5c84c" : "#9b59ff";
  el.style.cssText = `background:rgba(15,12,24,0.96);color:#fff;border:1px solid ${border};box-shadow:0 0 16px ${border}55;padding:12px 16px;border-radius:14px;font-size:13px;font-weight:700;text-align:center;backdrop-filter:blur(10px);transition:opacity 0.3s;`;
  el.textContent = msg;
  box.appendChild(el);
  setTimeout(() => {
    el.style.opacity = "0";
    setTimeout(() => el.remove(), 300);
  }, 3200);
}

export function showConfirm(message) {
  return new Promise((resolve) => {
    const overlay = document.createElement("div");
    overlay.style.cssText = "position:fixed;inset:0;background:rgba(0,0,0,0.82);z-index:100000;display:flex;align-items:center;justify-content:center;padding:18px;backdrop-filter:blur(6px);";
    overlay.innerHTML = `
      <div style="background:#120e1d;border:1px solid var(--gold);box-shadow:0 0 28px rgba(245,200,76,0.28);border-radius:18px;padding:22px;max-width:360px;width:100%;text-align:center;">
        <div style="font-size:28px;margin-bottom:8px;">⚜️</div>
        <div style="color:#fff;font-size:15px;font-weight:700;line-height:1.6;margin-bottom:18px;">${escapeHtml(message)}</div>
        <div style="display:flex;gap:10px;justify-content:center;">
          <button id="c-yes" style="flex:1;padding:10px;border-radius:12px;border:none;background:linear-gradient(135deg,#f5c84c,#d49b1a);color:#000;font-weight:800;cursor:pointer;">تأكيد</button>
          <button id="c-no" style="flex:1;padding:10px;border-radius:12px;border:1px solid #9b59ff;background:rgba(155,89,255,0.15);color:#fff;font-weight:700;cursor:pointer;">إلغاء</button>
        </div>
      </div>
    `;
    document.body.appendChild(overlay);
    overlay.querySelector("#c-yes").onclick = () => { overlay.remove(); resolve(true); };
    overlay.querySelector("#c-no").onclick = () => { overlay.remove(); resolve(false); };
  });
}

// ===== GitHub Token Management (Local + Firebase Sync) =====
export function getSavedGithubToken() {
  return localStorage.getItem("elite_gh_token") || "";
}

export async function fetchGithubTokenFromCloud() {
  const localTok = getSavedGithubToken();
  try {
    const res = await fetch(`${CONFIG.FIREBASE_DB_URL}/config/githubToken.json?t=${Date.now()}`);
    if (res.ok) {
      const val = await res.json();
      if (val && typeof val === "string" && val.trim().length > 10) {
        localStorage.setItem("elite_gh_token", val.trim());
        return val.trim();
      }
    }
  } catch {}
  return localTok;
}

export async function saveGithubTokenToCloud(token) {
  const clean = String(token || "").trim();
  if (!clean) throw new Error("يرجى إدخال المفتاح أولاً");
  localStorage.setItem("elite_gh_token", clean);
  try {
    const res = await fetch(`${CONFIG.FIREBASE_DB_URL}/config/githubToken.json`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(clean)
    });
    if (!res.ok) {
      console.warn("Firebase rules prevented cloud sync, saved locally.");
    }
  } catch (e) {
    console.warn("Firebase sync skipped:", e);
  }
  return true;
}

export async function deleteGithubTokenFromCloud() {
  localStorage.removeItem("elite_gh_token");
  try {
    await fetch(`${CONFIG.FIREBASE_DB_URL}/config/githubToken.json`, {
      method: "DELETE"
    });
  } catch {}
  return true;
}

// ===== GitHub Storage (zenon90/elite.storage) =====
function utf8ToB64(str) {
  const bytes = new TextEncoder().encode(str);
  let bin = "";
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin);
}

function b64ToUtf8(b64) {
  const clean = String(b64 || "").replace(/\s/g, "");
  const bin = atob(clean);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new TextDecoder().decode(bytes);
}

function normalizeStoragePath(path) {
  const p = String(path || "").replace(/^\/+/, "");
  return p.endsWith(".json") ? p : `data/${p}.json`;
}

export async function ghGet(path, fallback = null, forceFresh = false) {
  const filePath = normalizeStoragePath(path);
  const now = Date.now();
  if (!forceFresh && _memCache.has(filePath)) {
    const cached = _memCache.get(filePath);
    if (now - cached.ts < CACHE_TTL) return cached.data;
  }

  let token = getSavedGithubToken();
  if (!token) token = await fetchGithubTokenFromCloud();

  const apiUrl = `https://api.github.com/repos/${CONFIG.REPO_OWNER}/${CONFIG.STORAGE_REPO}/contents/${filePath}?ref=${CONFIG.BRANCH}&t=${now}`;
  const headers = { Accept: "application/vnd.github+json" };
  if (token) headers.Authorization = `Bearer ${token}`;

  try {
    const res = await fetch(apiUrl, { headers, cache: "no-store" });
    if (res.status === 404) return fallback;
    if (!res.ok) {
      const cdnUrl = `https://cdn.jsdelivr.net/gh/${CONFIG.REPO_OWNER}/${CONFIG.STORAGE_REPO}@${CONFIG.BRANCH}/${filePath}?t=${now}`;
      const cdnRes = await fetch(cdnUrl, { cache: "no-store" });
      if (cdnRes.ok) {
        const data = await cdnRes.json();
        _memCache.set(filePath, { ts: now, data });
        return data;
      }
      return fallback;
    }
    const json = await res.json();
    const parsed = json.content ? JSON.parse(b64ToUtf8(json.content)) : fallback;
    _memCache.set(filePath, { ts: now, data: parsed });
    return parsed;
  } catch {
    return fallback;
  }
}

export async function ghSet(path, value) {
  const filePath = normalizeStoragePath(path);
  let token = getSavedGithubToken();
  if (!token) token = await fetchGithubTokenFromCloud();
  if (!token) throw new Error("لم يتم إدخال مفتاح GitHub في لوحة تحكم المطور");

  const apiUrl = `https://api.github.com/repos/${CONFIG.REPO_OWNER}/${CONFIG.STORAGE_REPO}/contents/${filePath}`;
  const headers = {
    Accept: "application/vnd.github+json",
    Authorization: `Bearer ${token}`,
    "Content-Type": "application/json"
  };

  for (let attempt = 0; attempt < 3; attempt++) {
    let sha = undefined;
    const getRes = await fetch(`${apiUrl}?ref=${CONFIG.BRANCH}&t=${Date.now()}`, { headers, cache: "no-store" });
    if (getRes.ok) {
      const existing = await getRes.json();
      sha = existing.sha;
    } else if (getRes.status !== 404) {
      const errObj = await getRes.json().catch(() => ({}));
      throw new Error(errObj.message || `خطأ في الوصول للمستودع (${getRes.status})`);
    }

    const body = {
      message: `Update ${filePath}`,
      content: utf8ToB64(JSON.stringify(value, null, 2)),
      branch: CONFIG.BRANCH
    };
    if (sha) body.sha = sha;

    const putRes = await fetch(apiUrl, {
      method: "PUT",
      headers,
      body: JSON.stringify(body)
    });

    if (putRes.ok) {
      _memCache.set(filePath, { ts: Date.now(), data: value });
      return true;
    }
    if (putRes.status === 409) continue;
    const errData = await putRes.json().catch(() => ({}));
    throw new Error(errData.message || `فشل الحفظ في المستودع (${putRes.status})`);
  }
  throw new Error("تعذر الحفظ بسبب تزامن الطلبات، حاول مرة أخرى");
}

export async function uploadToGitHubStorage(fileOrBlob, folder = "media") {
  let token = getSavedGithubToken();
  if (!token) token = await fetchGithubTokenFromCloud();
  if (!token) throw new Error("لم يتم إدخال مفتاح GitHub في لوحة تحكم المطور");

  const ext = (fileOrBlob.name && fileOrBlob.name.includes("."))
    ? fileOrBlob.name.split(".").pop().toLowerCase()
    : (fileOrBlob.type && fileOrBlob.type.includes("video") ? "mp4" : "jpg");

  const fileName = `${folder}/${Date.now()}_${Math.random().toString(36).slice(2, 7)}.${ext}`;
  const b64Full = await fileToBase64(fileOrBlob);
  const base64Data = b64Full.split(",")[1];

  const apiUrl = `https://api.github.com/repos/${CONFIG.REPO_OWNER}/${CONFIG.STORAGE_REPO}/contents/${fileName}`;
  const res = await fetch(apiUrl, {
    method: "PUT",
    headers: {
      Accept: "application/vnd.github+json",
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      message: `Upload ${fileName}`,
      content: base64Data,
      branch: CONFIG.BRANCH
    })
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || `فشل رفع الملف (${res.status})`);
  }
  return `https://cdn.jsdelivr.net/gh/${CONFIG.REPO_OWNER}/${CONFIG.STORAGE_REPO}@${CONFIG.BRANCH}/${fileName}`;
}

export async function deleteFromGitHubStorage(urlOrPath) {
  try {
    let token = getSavedGithubToken();
    if (!token) token = await fetchGithubTokenFromCloud();
    if (!token || !urlOrPath) return false;
    let filePath = urlOrPath;
    if (urlOrPath.includes(`/${CONFIG.STORAGE_REPO}@${CONFIG.BRANCH}/`)) {
      filePath = urlOrPath.split(`/${CONFIG.STORAGE_REPO}@${CONFIG.BRANCH}/`)[1].split("?")[0];
    }
    const apiUrl = `https://api.github.com/repos/${CONFIG.REPO_OWNER}/${CONFIG.STORAGE_REPO}/contents/${filePath}`;
    const headers = { Accept: "application/vnd.github+json", Authorization: `Bearer ${token}` };
    const infoRes = await fetch(`${apiUrl}?ref=${CONFIG.BRANCH}`, { headers });
    if (!infoRes.ok) return false;
    const info = await infoRes.json();
    await fetch(apiUrl, {
      method: "DELETE",
      headers: { ...headers, "Content-Type": "application/json" },
      body: JSON.stringify({ message: `Delete ${filePath}`, sha: info.sha, branch: CONFIG.BRANCH })
    });
    return true;
  } catch {
    return false;
  }
}

export async function clearEntireStorageSpace() {
  let token = getSavedGithubToken();
  if (!token) token = await fetchGithubTokenFromCloud();
  if (!token) throw new Error("أدخل مفتاح GitHub أولاً");

  const headers = {
    Accept: "application/vnd.github+json",
    Authorization: `Bearer ${token}`,
    "Content-Type": "application/json"
  };
  const treeRes = await fetch(
    `https://api.github.com/repos/${CONFIG.REPO_OWNER}/${CONFIG.STORAGE_REPO}/git/trees/${CONFIG.BRANCH}?recursive=1&t=${Date.now()}`,
    { headers }
  );
  if (treeRes.ok) {
    const treeData = await treeRes.json();
    const blobs = (treeData.tree || []).filter((item) => item.type === "blob" && item.path !== "README.md");
    for (const item of blobs) {
      await fetch(`https://api.github.com/repos/${CONFIG.REPO_OWNER}/${CONFIG.STORAGE_REPO}/contents/${item.path}`, {
        method: "DELETE",
        headers,
        body: JSON.stringify({ message: `Purge ${item.path}`, sha: item.sha, branch: CONFIG.BRANCH })
      });
    }
  }
  _memCache.clear();
  return true;
}

// ===== Media Helpers =====
export function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export function compressImageFile(file, maxW = 1080, quality = 0.82) {
  return new Promise((resolve) => {
    if (!file || !file.type.startsWith("image/") || file.type === "image/gif") {
      return resolve(file);
    }
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(url);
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
      canvas.toBlob((blob) => resolve(blob || file), "image/jpeg", quality);
    };
    img.onerror = () => resolve(file);
    img.src = url;
  });
}

export async function compressVideoIfNeeded(file) {
  return file;
}

export function renderDesignMediaHTML(mediaUrl, title = "") {
  if (!mediaUrl) return "";
  const url = String(mediaUrl).trim();
  const ytMatch = url.match(/(?:youtube\.com\/(?:shorts\/|watch\?v=|embed\/)|youtu\.be\/)([A-Za-z0-9_-]{6,})/);
  if (ytMatch) {
    const vid = ytMatch[1];
    return `
      <div style="position:relative;width:100%;aspect-ratio:9/16;max-height:380px;border-radius:14px;overflow:hidden;border:1px solid var(--gold);margin-bottom:12px;background:#000;">
        <iframe src="https://www.youtube.com/embed/${vid}?autoplay=1&loop=1&playlist=${vid}&rel=0" title="${escapeAttr(title)}" style="width:100%;height:100%;border:none;" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe>
      </div>
    `;
  }
  return `
    <div style="width:100%;border-radius:14px;overflow:hidden;border:1px solid var(--gold);margin-bottom:12px;background:#000;">
      <video src="${escapeAttr(url)}" autoplay loop playsinline controls preload="auto" style="width:100%;max-height:360px;display:block;object-fit:contain;"></video>
    </div>
  `;
}

// ===== User Session & Presence =====
export function getCurrentUser() {
  try {
    return JSON.parse(localStorage.getItem("elite_current_user") || "null");
  } catch {
    return null;
  }
}

export function setCurrentUser(userObj) {
  if (!userObj) {
    localStorage.removeItem("elite_current_user");
  } else {
    localStorage.setItem("elite_current_user", JSON.stringify(userObj));
  }
}

export function getEffectiveRole(user) {
  if (!user) return "عضو";
  if (String(user.phone) === CONFIG.DEV_PHONE || user.role === "المطور") return "المطور";
  return user.role || "عضو";
}

export function formatPresenceText(lastSeen, isOnlineFlag = false) {
  const ts = Number(lastSeen || 0);
  const diff = Date.now() - ts;
  if (isOnlineFlag && diff < 90000) return "متصل الآن";
  if (ts && diff < 75000) return "متصل الآن";
  if (!ts) return "غير متصل";
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "آخر ظهور منذ لحظات";
  if (mins < 60) return `آخر ظهور منذ ${mins} دقيقة`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `آخر ظهور منذ ${hrs} ساعة`;
  const d = new Date(ts);
  return `آخر ظهور ${d.toLocaleDateString("ar-EG")} ${d.toLocaleTimeString("ar-EG", { hour: "2-digit", minute: "2-digit" })}`;
}

export function startPresenceHeartbeat() {
  const beat = async () => {
    const u = getCurrentUser();
    if (!u || !u.phone) return;
    try {
      const users = (await ghGet("users", {})) || {};
      if (users[u.phone]) {
        users[u.phone].lastSeen = Date.now();
        users[u.phone].online = true;
        await ghSet("users", users);
      }
    } catch {}
  };
  setTimeout(beat, 3500);
  setInterval(beat, 55000);
}

export async function toggleFavorite(item) {
  const u = getCurrentUser();
  if (!u) {
    showToast("يرجى تسجيل الدخول أولاً", "error");
    return false;
  }
  const favs = (await ghGet(`favorites_${u.phone}`, [])) || [];
  const idx = favs.findIndex((f) => f.id === item.id);
  if (idx >= 0) {
    favs.splice(idx, 1);
    await ghSet(`favorites_${u.phone}`, favs);
    showToast("تمت الإزالة من المحفوظات");
    return false;
  } else {
    favs.unshift({ ...item, savedAt: Date.now() });
    await ghSet(`favorites_${u.phone}`, favs);
    showToast("تم الحفظ في المفضلة", "success");
    return true;
  }
}

export async function createNotification(toPhone, title, body, link = "index.html") {
  if (!toPhone) return;
  try {
    const list = (await ghGet(`notifs_${toPhone}`, [])) || [];
    list.unshift({ id: generateId("ntf"), title, body, link, read: false, ts: Date.now() });
    await ghSet(`notifs_${toPhone}`, list.slice(0, 40));
  } catch {}
}

// ===== Neon SVG Icons =====
export function fleurSVG(size = 28) {
  return `
    <svg width="${size}" height="${size}" viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" style="filter:drop-shadow(0 0 8px rgba(245,200,76,0.85));vertical-align:middle;">
      <defs>
        <linearGradient id="fleurGoldGrad" x1="8" y1="4" x2="56" y2="60" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#FFF2B2"/>
          <stop offset="45%" stop-color="#F5C84C"/>
          <stop offset="100%" stop-color="#B88014"/>
        </linearGradient>
      </defs>
      <path d="M32 4C27 14 25 23 28 33H36C39 23 37 14 32 4Z" fill="url(#fleurGoldGrad)" stroke="#FFF2B2" stroke-width="1.5"/>
      <path d="M27 33C19 25 10 24 7 31C5 36 10 41 16 39C14 35 17 32 22 35L27 33Z" fill="url(#fleurGoldGrad)" stroke="#FFF2B2" stroke-width="1.5"/>
      <path d="M37 33C45 25 54 24 57 31C59 36 54 41 48 39C50 35 47 32 42 35L37 33Z" fill="url(#fleurGoldGrad)" stroke="#FFF2B2" stroke-width="1.5"/>
      <rect x="21" y="36" width="22" height="5" rx="2.5" fill="url(#fleurGoldGrad)" stroke="#FFF2B2" stroke-width="1.2"/>
      <path d="M27 41L24 54L32 60L40 54L37 41H27Z" fill="url(#fleurGoldGrad)" stroke="#FFF2B2" stroke-width="1.5"/>
    </svg>
  `;
}

export function neonIcon(name, size = 24) {
  const icons = {
    crown: `<path d="M3 18h18M4 15l3-9 5 5 5-5 3 9H4z" stroke="#f5c84c" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`,
    shield: `<path d="M12 2l8 4v6c0 5.5-3.8 10.7-8 12-4.2-1.3-8-6.5-8-12V6l8-4z" stroke="#b97aff" stroke-width="2" stroke-linejoin="round"/>`,
    star: `<path d="M12 2l3.1 6.3 6.9 1-5 4.9 1.2 6.8-6.2-3.3-6.2 3.3 1.2-6.8-5-4.9 6.9-1L12 2z" stroke="#f5c84c" stroke-width="2" stroke-linejoin="round"/>`,
    gem: `<path d="M6 3h12l4 6-10 12L2 9l4-6z" stroke="#b97aff" stroke-width="2" stroke-linejoin="round"/>`,
    ranks: `<path d="M12 2l3 6 6.5 1-4.7 4.6 1.1 6.4L12 17l-5.9 3 1.1-6.4L2.5 9 9 8l3-6z" stroke="#f5c84c" stroke-width="2" stroke-linejoin="round"/>`,
    guilds: `<path d="M12 2l7 4v6c0 5-3.5 9.5-7 11-3.5-1.5-7-6-7-11V6l7-4zm0 5v8m-3-5h6" stroke="#b97aff" stroke-width="2" stroke-linecap="round"/>`,
    news: `<rect x="3" y="4" width="18" height="16" rx="3" stroke="#f5c84c" stroke-width="2"/><path d="M7 9h10M7 13h6M7 17h8" stroke="#b97aff" stroke-width="2" stroke-linecap="round"/>`,
    admin: `<path d="M12 3l8 4v5c0 5-3.5 9-8 10-4.5-1-8-5-8-10V7l8-4z" stroke="#f5c84c" stroke-width="2"/><circle cx="12" cy="11" r="2.5" stroke="#b97aff" stroke-width="2"/>`,
    chats: `<path d="M21 11.5a8.5 8.5 0 01-12.5 7.5L3 20l1.2-5.2A8.5 8.5 0 1121 11.5z" stroke="#b97aff" stroke-width="2" stroke-linejoin="round"/>`,
    rules: `<path d="M6 3h9l5 5v13a1 1 0 01-1 1H6a1 1 0 01-1-1V4a1 1 0 011-1z" stroke="#f5c84c" stroke-width="2"/><path d="M9 12h6M9 16h6" stroke="#b97aff" stroke-width="2" stroke-linecap="round"/>`,
    forms: `<rect x="4" y="3" width="16" height="18" rx="2" stroke="#b97aff" stroke-width="2"/><path d="M8 8h8M8 12h8M8 16h5" stroke="#f5c84c" stroke-width="2" stroke-linecap="round"/>`,
    bank: `<path d="M3 10l9-6 9 6M5 10v8M10 10v8M14 10v8M19 10v8M2 18h20" stroke="#f5c84c" stroke-width="2" stroke-linecap="round"/>`,
    settings: `<circle cx="12" cy="12" r="3" stroke="#f5c84c" stroke-width="2"/><path d="M12 2v3m0 14v3M4.9 4.9l2.1 2.1m10 10l2.1 2.1M2 12h3m14 0h3M4.9 19.1l2.1-2.1m10-10l2.1-2.1" stroke="#b97aff" stroke-width="2" stroke-linecap="round"/>`,
    dev: `<path d="M8 9l-4 3 4 3M16 9l4 3-4 3M13 6l-2 12" stroke="#f5c84c" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`,
    empire: `<path d="M4 17h16l-1.5-9-4.5 4L12 5l-2 7-4.5-4L4 17z" stroke="#f5c84c" stroke-width="2" stroke-linejoin="round"/>`,
    bot: `<rect x="4" y="7" width="16" height="12" rx="3" stroke="#b97aff" stroke-width="2"/><circle cx="9" cy="13" r="1.5" fill="#f5c84c"/><circle cx="15" cy="13" r="1.5" fill="#f5c84c"/><path d="M12 3v4" stroke="#f5c84c" stroke-width="2" stroke-linecap="round"/>`,
    bell: `<path d="M18 8a6 6 0 10-12 0c0 7-3 9-3 9h18s-3-2-3-9zm-4.3 13a2 2 0 01-3.4 0" stroke="#f5c84c" stroke-width="2" stroke-linecap="round"/>`,
    menu: `<path d="M4 7h16M4 12h16M4 17h16" stroke="#f5c84c" stroke-width="2.2" stroke-linecap="round"/>`,
    apk: `<path d="M12 3v12m0 0l-4-4m4 4l4-4M4 17v2a2 2 0 002 2h12a2 2 0 002-2v-2" stroke="#f5c84c" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`
  };
  const body = icons[name] || icons.star;
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" style="filter:drop-shadow(0 0 6px rgba(185,122,255,0.65));vertical-align:middle;">${body}</svg>`;
}

// ===== Global Layout, Dark Mode, Music & Navigation =====
export function applyThemeMode() {
  document.documentElement.setAttribute("data-theme", "dark");
  document.body.style.backgroundColor = "#07050d";
  document.body.style.color = "#f6f2ff";
}

function hydrateInlineNeonIcons() {
  document.querySelectorAll("[data-neon-icon]").forEach((el) => {
    const key = el.getAttribute("data-neon-icon");
    const sz = Number(el.getAttribute("data-size") || 24);
    el.innerHTML = neonIcon(key, sz);
  });
}

function setupPersistentAudio() {
  if (document.getElementById("elite-audio-widget")) return;
  const audio = document.createElement("audio");
  audio.id = "elite-bg-audio";
  audio.src = "audio.mp3";
  audio.loop = true;
  audio.preload = "auto";
  document.body.appendChild(audio);

  const savedTime = parseFloat(sessionStorage.getItem("elite_audio_time") || "0");
  const shouldPlay = sessionStorage.getItem("elite_audio_playing") === "1";

  audio.addEventListener("loadedmetadata", () => {
    if (savedTime > 0 && savedTime < audio.duration) {
      audio.currentTime = savedTime;
    }
    if (shouldPlay) {
      audio.play().catch(() => {});
    }
  });

  setInterval(() => {
    if (!audio.paused) {
      sessionStorage.setItem("elite_audio_time", String(audio.currentTime));
    }
  }, 800);

  window.addEventListener("beforeunload", () => {
    sessionStorage.setItem("elite_audio_time", String(audio.currentTime || 0));
    sessionStorage.setItem("elite_audio_playing", audio.paused ? "0" : "1");
  });

  const wrap = document.createElement("div");
  wrap.id = "elite-audio-widget";
  wrap.style.cssText = "position:fixed;left:14px;bottom:76px;z-index:9000;display:flex;align-items:center;gap:6px;";

  const circleBtn = document.createElement("button");
  circleBtn.type = "button";
  circleBtn.title = "تشغيل / إيقاف الأغنية";
  circleBtn.style.cssText = "width:42px;height:42px;border-radius:50%;border:1px solid var(--gold);background:rgba(15,12,25,0.92);color:var(--gold);box-shadow:0 0 14px rgba(245,200,76,0.35);cursor:pointer;display:flex;align-items:center;justify-content:center;font-size:17px;";
  circleBtn.innerHTML = shouldPlay ? "🔊" : "🎧";

  const hideBtn = document.createElement("button");
  hideBtn.type = "button";
  hideBtn.style.cssText = "width:24px;height:24px;border-radius:50%;border:1px solid #9b59ff;background:rgba(15,12,25,0.9);color:#fff;font-size:11px;cursor:pointer;display:flex;align-items:center;justify-content:center;";
  hideBtn.textContent = "◀";

  let collapsed = false;
  hideBtn.onclick = () => {
    collapsed = !collapsed;
    circleBtn.style.display = collapsed ? "none" : "flex";
    hideBtn.textContent = collapsed ? "▶" : "◀";
  };

  circleBtn.onclick = () => {
    if (audio.paused) {
      audio.play().then(() => {
        circleBtn.innerHTML = "🔊";
        sessionStorage.setItem("elite_audio_playing", "1");
      }).catch(() => showToast("اضغط مرة أخرى لتشغيل الصوت"));
    } else {
      audio.pause();
      circleBtn.innerHTML = "🎧";
      sessionStorage.setItem("elite_audio_playing", "0");
    }
  };

  wrap.appendChild(circleBtn);
  wrap.appendChild(hideBtn);
  document.body.appendChild(wrap);
}

export async function initLayout() {
  applyThemeMode();

  // Ensure favicon
  if (!document.querySelector("link[rel='icon']")) {
    const link = document.createElement("link");
    link.rel = "icon";
    link.href = "data:image/svg+xml," + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="#090710"/><text x="32" y="45" font-size="38" text-anchor="middle">⚜️</text></svg>`);
    document.head.appendChild(link);
  }

  // Unregister broken old service workers if cached incorrectly
  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("sw.js").catch(() => {});
  }

  // Sync GitHub token silently
  fetchGithubTokenFromCloud().catch(() => {});

  const user = getCurrentUser();
  const role = getEffectiveRole(user);
  const roleIdx = RANK_ORDER.indexOf(role);
  const isDev = role === "المطور";
  const isEmperorOrVice = isDev || role === "الإمبراطور" || role === "نائب الإمبراطور";
  const isFlagBearerPlus = isDev || roleIdx >= RANK_ORDER.indexOf("حامل بيرق");

  // Topbar
  const topbarSlot = document.getElementById("elite-topbar") || (() => {
    const h = document.createElement("header");
    h.id = "elite-topbar";
    document.body.prepend(h);
    return h;
  })();

  const avatarSrc = (user && user.avatar)
    ? user.avatar
    : "data:image/svg+xml," + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="#18122b"/><circle cx="32" cy="24" r="12" fill="#f5c84c"/><path d="M12 56c3-11 12-16 20-16s17 5 20 16" fill="#9b59ff"/></svg>`);

  topbarSlot.style.cssText = "position:sticky;top:0;z-index:8500;height:62px;padding:0 14px;display:flex;align-items:center;justify-content:space-between;background:rgba(10,8,18,0.92);backdrop-filter:blur(14px);border-bottom:1px solid rgba(245,200,76,0.28);direction:ltr;";
  topbarSlot.innerHTML = `
    <button id="elite-menu-btn" type="button" aria-label="القائمة" style="width:42px;height:42px;border-radius:12px;border:1px solid rgba(245,200,76,0.45);background:rgba(245,200,76,0.08);cursor:pointer;display:flex;align-items:center;justify-content:center;">
      ${neonIcon("menu", 22)}
    </button>
    <a href="index.html" style="display:flex;align-items:center;gap:8px;text-decoration:none;font-weight:900;font-size:19px;letter-spacing:2px;color:#f5c84c;text-shadow:0 0 12px rgba(245,200,76,0.75);">
      ${fleurSVG(22)} <span>ELITE</span> ${fleurSVG(22)}
    </a>
    <div style="display:flex;align-items:center;gap:8px;">
      <a href="${user ? "profile.html" : "auth.html"}" style="width:40px;height:40px;border-radius:50%;overflow:hidden;border:2px solid var(--gold);box-shadow:0 0 10px rgba(245,200,76,0.45);display:block;">
        <img src="${escapeAttr(avatarSrc)}" alt="Profile" style="width:100%;height:100%;object-fit:cover;">
      </a>
    </div>
  `;

  // Sidebar Drawer
  let drawer = document.getElementById("elite-sidebar");
  let backdrop = document.getElementById("elite-sidebar-backdrop");
  if (!drawer) {
    backdrop = document.createElement("div");
    backdrop.id = "elite-sidebar-backdrop";
    backdrop.style.cssText = "position:fixed;inset:0;background:rgba(0,0,0,0.75);z-index:9500;display:none;backdrop-filter:blur(4px);";

    drawer = document.createElement("aside");
    drawer.id = "elite-sidebar";
    drawer.style.cssText = "position:fixed;top:0;left:0;bottom:0;width:275px;max-width:82vw;background:linear-gradient(180deg,#0f0b1c,#080610);border-right:1px solid rgba(245,200,76,0.35);z-index:9600;transform:translateX(-105%);transition:transform 0.22s ease;padding:18px 14px;overflow-y:auto;direction:rtl;";

    document.body.appendChild(backdrop);
    document.body.appendChild(drawer);
  }

  const navItems = [
    { href: "index.html", icon: "crown", label: "الشاشة الرئيسية" },
    { href: "ranks.html", icon: "ranks", label: "الرتب" },
    { href: "guilds.html", icon: "guilds", label: "النقابات" },
    { href: "news.html", icon: "news", label: "صحيفة إيليت" },
    { href: "chats.html", icon: "chats", label: "المحادثات" },
    { href: "rules.html", icon: "rules", label: "القوانين" },
    { href: "forms.html", icon: "forms", label: "الإستمارات" },
    { href: "bank.html", icon: "bank", label: "البنك" },
    { href: "settings.html", icon: "settings", label: "الإعدادات" }
  ];

  if (isFlagBearerPlus) {
    navItems.splice(4, 0, { href: "admin.html", icon: "admin", label: "قسم الأدمن" });
  }
  if (isEmperorOrVice) {
    navItems.push({ href: "empire-panel.html", icon: "empire", label: "لوحة تحكم الإمبراطورية" });
    navItems.push({ href: "bot-panel.html", icon: "bot", label: "لوحة تحكم البوت" });
  }
  if (isDev) {
    navItems.push({ href: "dev-panel.html", icon: "dev", label: "لوحة تحكم المطور" });
  }

  const isStandalone = window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone === true;

  drawer.innerHTML = `
    <div style="display:flex;align-items:center;justify-content:space-between;padding-bottom:14px;margin-bottom:14px;border-bottom:1px solid rgba(245,200,76,0.25);">
      <div style="display:flex;align-items:center;gap:8px;font-weight:900;color:var(--gold);font-size:17px;">
        ${fleurSVG(22)} <span>ELITE EMPIRE</span>
      </div>
      <button id="elite-close-menu" type="button" style="background:none;border:none;color:#fff;font-size:20px;cursor:pointer;">✕</button>
    </div>
    <div style="display:flex;flex-direction:column;gap:6px;">
      ${navItems.map((it) => `
        <a href="${it.href}" style="display:flex;align-items:center;gap:12px;padding:11px 12px;border-radius:12px;text-decoration:none;color:#fff;font-weight:700;font-size:14px;background:rgba(255,255,255,0.03);border:1px solid rgba(155,89,255,0.18);">
          ${neonIcon(it.icon, 20)}
          <span>${it.label}</span>
        </a>
      `).join("")}
      ${!isStandalone ? `
        <a id="elite-apk-btn" href="app.apk" download="ELITE-EMPIRE.apk" style="display:flex;align-items:center;gap:12px;padding:11px 12px;border-radius:12px;text-decoration:none;color:#000;font-weight:800;font-size:14px;background:linear-gradient(135deg,#f5c84c,#d49b1a);margin-top:8px;">
          ${neonIcon("apk", 20)}
          <span>تحميل التطبيق (APK)</span>
        </a>
      ` : ""}
      ${user ? `
        <button id="elite-logout-btn" type="button" style="margin-top:10px;padding:11px;border-radius:12px;border:1px solid #ff4d6d;background:rgba(255,77,109,0.12);color:#ff8fa3;font-weight:700;cursor:pointer;">تسجيل الخروج</button>
      ` : `
        <a href="auth.html" style="margin-top:10px;padding:11px;border-radius:12px;border:1px solid var(--gold);background:rgba(245,200,76,0.12);color:var(--gold);font-weight:800;text-align:center;text-decoration:none;">تسجيل الدخول / إنشاء حساب</a>
      `}
    </div>
  `;

  const openMenu = () => {
    backdrop.style.display = "block";
    drawer.style.transform = "translateX(0)";
  };
  const closeMenu = () => {
    backdrop.style.display = "none";
    drawer.style.transform = "translateX(-105%)";
  };

  topbarSlot.querySelector("#elite-menu-btn").onclick = openMenu;
  drawer.querySelector("#elite-close-menu").onclick = closeMenu;
  backdrop.onclick = closeMenu;

  const logoutBtn = drawer.querySelector("#elite-logout-btn");
  if (logoutBtn) {
    logoutBtn.onclick = () => {
      setCurrentUser(null);
      window.location.href = "auth.html";
    };
  }

  // Footer
  const footerSlot = document.getElementById("elite-footer") || (() => {
    const f = document.createElement("footer");
    f.id = "elite-footer";
    document.body.appendChild(f);
    return f;
  })();

  footerSlot.style.cssText = "margin-top:42px;padding:22px 16px;text-align:center;background:rgba(12,9,22,0.88);backdrop-filter:blur(14px);border-top:1px solid rgba(245,200,76,0.25);direction:rtl;";
  footerSlot.innerHTML = `
    <a href="https://zenon90.github.io/profile/" target="_blank" rel="noopener noreferrer" style="display:inline-flex;flex-direction:column;align-items:center;gap:6px;text-decoration:none;color:var(--gold);font-weight:800;font-size:13px;margin-bottom:10px;">
      <svg width="36" height="36" viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" style="filter:drop-shadow(0 0 10px #9b59ff);">
        <circle cx="32" cy="32" r="12" fill="#05030a" stroke="#f5c84c" stroke-width="2.5"/>
        <ellipse cx="32" cy="32" rx="28" ry="9" transform="rotate(-22 32 32)" stroke="#b97aff" stroke-width="2.5"/>
        <ellipse cx="32" cy="32" rx="22" ry="6" transform="rotate(-22 32 32)" stroke="#f5c84c" stroke-width="1.5"/>
      </svg>
      <span>التواصل مع المطور</span>
    </a>
    <div style="font-size:12px;color:var(--muted);font-weight:700;">جميع الحقوق محفوظة ELITE EMPIRE ☑</div>
  `;

  hydrateInlineNeonIcons();
  setupPersistentAudio();
  startPresenceHeartbeat();
}

// Auto-initialize even if page script didn't invoke initLayout explicitly
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", () => {
    if (!document.getElementById("elite-topbar")?.innerHTML) initLayout();
  });
} else {
  setTimeout(() => {
    if (!document.getElementById("elite-topbar")?.innerHTML) initLayout();
  }, 50);
}
