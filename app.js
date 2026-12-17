// ELITE EMPIRE - Core Engine (Storage: zenon90/elite.storage)
const GH_OWNER = "zenon90";
const GH_CODE_REPO = "elite";
const GH_STORAGE_REPO = "elite.storage";
const GH_BRANCH = "main";
const FIREBASE_DB_URL = "https://elite-20b16-default-rtdb.firebaseio.com";

const DEV_ACCOUNT = {
  id: "dev_201117092028",
  phone: "201117092028",
  username: "zenon_dev",
  name: "المطور",
  rank: "مطور الموقع",
  isDeveloper: true,
  bio: "مطور ومؤسس نظام مملكة إيليت الرقمي",
  avatar: "",
  privacy: {
    showLastSeen: true,
    allowMessages: "everyone",
    showRank: true
  }
};

const RANK_HIERARCHY = [
  "متدرب",
  "عضو",
  "حامل بيرق",
  "قائد فرقة",
  "نائب أدميرال",
  "أدميرال",
  "نبيل",
  "بارون",
  "فيكونت",
  "كونت",
  "ماركيز",
  "دوق",
  "أمير",
  "ملك",
  "چيروسي",
  "مشرف البنك",
  "نائب الإمبراطور",
  "الإمبراطور",
  "مطور الموقع"
];

export function getRankLevel(rankName) {
  const idx = RANK_HIERARCHY.indexOf(rankName || "عضو");
  return idx === -1 ? 1 : idx;
}

export function isHighAdmin(user) {
  if (!user) return false;
  return (
    user.isDeveloper === true ||
    user.phone === DEV_ACCOUNT.phone ||
    user.rank === "الإمبراطور" ||
    user.rank === "نائب الإمبراطور" ||
    user.rank === "مطور الموقع"
  );
}

export function canAccessAdminSection(user) {
  if (!user) return false;
  if (isHighAdmin(user)) return true;
  return getRankLevel(user.rank) >= getRankLevel("حامل بيرق");
}

// --- GitHub Token Management (Local + Firebase Sync) ---
export function getGitHubToken() {
  return (localStorage.getItem("elite_gh_token") || "").trim();
}

export async function syncGitHubTokenFromFirebase() {
  try {
    const res = await fetch(`${FIREBASE_DB_URL}/config/githubToken.json`, {
      cache: "no-store"
    });
    if (res.ok) {
      const token = await res.json();
      if (token && typeof token === "string" && token.trim()) {
        localStorage.setItem("elite_gh_token", token.trim());
        return token.trim();
      }
    }
  } catch (e) {
    // Fallback to localStorage silently
  }
  return getGitHubToken();
}

export async function saveGitHubToken(token) {
  const clean = (token || "").trim();
  if (!clean) throw new Error("يرجى إدخال مفتاح GitHub صحيح");
  localStorage.setItem("elite_gh_token", clean);
  let firebaseSynced = false;
  try {
    const res = await fetch(`${FIREBASE_DB_URL}/config/githubToken.json`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(clean)
    });
    firebaseSynced = res.ok;
  } catch (e) {
    firebaseSynced = false;
  }
  return { local: true, firebase: firebaseSynced };
}

export async function clearGitHubToken() {
  localStorage.removeItem("elite_gh_token");
  try {
    await fetch(`${FIREBASE_DB_URL}/config/githubToken.json`, {
      method: "DELETE"
    });
  } catch (e) {
    // Ignore if Firebase rules restrict delete
  }
}

// --- UTF-8 Safe Base64 Helpers ---
function toBase64UTF8(str) {
  const bytes = new TextEncoder().encode(str);
  let bin = "";
  for (let i = 0; i < bytes.length; i++) {
    bin += String.fromCharCode(bytes[i]);
  }
  return btoa(bin);
}

function fromBase64UTF8(b64) {
  const clean = (b64 || "").replace(/\s/g, "");
  const bin = atob(clean);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    bytes[i] = bin.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

// --- Cloud Storage Engine (zenon90/elite.storage) ---
const memCache = new Map();
const CACHE_TTL = 4000;

export function getCdnUrl(filePath) {
  if (!filePath) return "";
  if (filePath.startsWith("http://") || filePath.startsWith("https://") || filePath.startsWith("data:")) {
    return filePath;
  }
  const cleanPath = filePath.replace(/^\/+/, "");
  return `https://cdn.jsdelivr.net/gh/${GH_OWNER}/${GH_STORAGE_REPO}@${GH_BRANCH}/${cleanPath}`;
}

export async function ghGet(path, defaultValue = null, forceFresh = false) {
  const cleanPath = path.replace(/^\/+/, "");
  const now = Date.now();
  if (!forceFresh && memCache.has(cleanPath)) {
    const cached = memCache.get(cleanPath);
    if (now - cached.ts < CACHE_TTL) {
      return structuredClone(cached.data);
    }
  }

  let token = getGitHubToken();
  if (!token) {
    token = await syncGitHubTokenFromFirebase();
  }

  // Try GitHub Contents API first if token exists (for freshest data)
  if (token) {
    try {
      const apiUrl = `https://api.github.com/repos/${GH_OWNER}/${GH_STORAGE_REPO}/contents/${cleanPath}?ref=${GH_BRANCH}&_=${now}`;
      const res = await fetch(apiUrl, {
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: "application/vnd.github+json"
        },
        cache: "no-store"
      });
      if (res.ok) {
        const json = await res.json();
        const text = fromBase64UTF8(json.content || "");
        const parsed = JSON.parse(text);
        memCache.set(cleanPath, { ts: now, data: parsed });
        return structuredClone(parsed);
      }
      if (res.status === 404) {
        return structuredClone(defaultValue);
      }
    } catch (e) {
      // Fallback to raw/CDN
    }
  }

  // Public fallback via raw.githubusercontent.com
  try {
    const rawUrl = `https://raw.githubusercontent.com/${GH_OWNER}/${GH_STORAGE_REPO}/${GH_BRANCH}/${cleanPath}?_=${now}`;
    const res = await fetch(rawUrl, { cache: "no-store" });
    if (res.ok) {
      const parsed = await res.json();
      memCache.set(cleanPath, { ts: now, data: parsed });
      return structuredClone(parsed);
    }
  } catch (e) {
    // Ignore
  }

  return structuredClone(defaultValue);
}

export async function ghSet(path, data, commitMsg = "Update ELITE storage") {
  const cleanPath = path.replace(/^\/+/, "");
  let token = getGitHubToken();
  if (!token) {
    token = await syncGitHubTokenFromFirebase();
  }
  if (!token) {
    throw new Error("مفتاح التخزين السحابي (GitHub Token) غير مُفعّل في لوحة تحكم المطور.");
  }

  const apiUrl = `https://api.github.com/repos/${GH_OWNER}/${GH_STORAGE_REPO}/contents/${cleanPath}`;
  const contentB64 = toBase64UTF8(JSON.stringify(data, null, 2));

  for (let attempt = 0; attempt < 3; attempt++) {
    let sha = undefined;
    try {
      const getRes = await fetch(`${apiUrl}?ref=${GH_BRANCH}&_=${Date.now()}`, {
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: "application/vnd.github+json"
        },
        cache: "no-store"
      });
      if (getRes.ok) {
        const existing = await getRes.json();
        sha = existing.sha;
      }
    } catch (e) {
      // File may not exist yet
    }

    const body = {
      message: commitMsg,
      content: contentB64,
      branch: GH_BRANCH
    };
    if (sha) body.sha = sha;

    const putRes = await fetch(apiUrl, {
      method: "PUT",
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/vnd.github+json",
        "Content-Type": "application/json"
      },
      body: JSON.stringify(body)
    });

    if (putRes.ok) {
      memCache.set(cleanPath, { ts: Date.now(), data: structuredClone(data) });
      return true;
    }

    if (putRes.status === 409) {
      await new Promise((r) => setTimeout(r, 350));
      continue;
    }

    let errMsg = `HTTP ${putRes.status}`;
    try {
      const errJson = await putRes.json();
      if (errJson && errJson.message) errMsg = `${errJson.message} (${putRes.status})`;
    } catch (e) {}
    throw new Error(errMsg);
  }
  throw new Error("تعذر حفظ البيانات بعد عدة محاولات بسبب تضارب التحديث.");
}

// --- Media Upload (Images / Videos / Audio) to zenon90/elite.storage ---
async function compressImageFile(file, maxWidth = 1080, quality = 0.82) {
  return new Promise((resolve) => {
    if (!file.type.startsWith("image/") || file.type === "image/gif" || file.type === "image/svg+xml") {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result.split(",")[1]);
      reader.readAsDataURL(file);
      return;
    }
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(url);
      let { width, height } = img;
      if (width > maxWidth) {
        height = Math.round((height * maxWidth) / width);
        width = maxWidth;
      }
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      ctx.drawImage(img, 0, 0, width, height);
      const dataUrl = canvas.toDataURL("image/jpeg", quality);
      resolve(dataUrl.split(",")[1]);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result.split(",")[1]);
      reader.readAsDataURL(file);
    };
    img.src = url;
  });
}

export async function uploadToGitHubStorage(file, folder = "uploads") {
  let token = getGitHubToken();
  if (!token) token = await syncGitHubTokenFromFirebase();
  if (!token) {
    throw new Error("مفتاح التخزين السحابي غير مُفعّل في لوحة تحكم المطور.");
  }

  const ext = (file.name.split(".").pop() || "bin").toLowerCase().replace(/[^a-z0-9]/g, "");
  const safeName = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const filePath = `${folder}/${safeName}`;
  const b64Content = await compressImageFile(file);

  const apiUrl = `https://api.github.com/repos/${GH_OWNER}/${GH_STORAGE_REPO}/contents/${filePath}`;
  const res = await fetch(apiUrl, {
    method: "PUT",
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/vnd.github+json",
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      message: `Upload ${safeName}`,
      content: b64Content,
      branch: GH_BRANCH
    })
  });

  if (!res.ok) {
    let errMsg = `HTTP ${res.status}`;
    try {
      const errJson = await res.json();
      if (errJson && errJson.message) errMsg = `${errJson.message} (${res.status})`;
    } catch (e) {}
    throw new Error(`فشل رفع الملف: ${errMsg}`);
  }

  return getCdnUrl(filePath);
}

export async function clearEntireStorageSpace() {
  let token = getGitHubToken();
  if (!token) token = await syncGitHubTokenFromFirebase();
  if (!token) {
    throw new Error("مفتاح التخزين السحابي غير مُفعّل.");
  }

  const treeUrl = `https://api.github.com/repos/${GH_OWNER}/${GH_STORAGE_REPO}/git/trees/${GH_BRANCH}?recursive=1&_=${Date.now()}`;
  const treeRes = await fetch(treeUrl, {
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/vnd.github+json"
    }
  });

  if (treeRes.ok) {
    const treeData = await treeRes.json();
    const blobs = (treeData.tree || []).filter(
      (item) => item.type === "blob" && item.path !== "README.md"
    );
    for (const item of blobs) {
      const delUrl = `https://api.github.com/repos/${GH_OWNER}/${GH_STORAGE_REPO}/contents/${item.path}`;
      await fetch(delUrl, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: "application/vnd.github+json",
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          message: `Clear ${item.path}`,
          sha: item.sha,
          branch: GH_BRANCH
        })
      });
    }
  }
  memCache.clear();
  return true;
}

// --- Session & Presence ---
export function getCurrentUser() {
  try {
    const raw = localStorage.getItem("elite_current_user");
    if (!raw) return null;
    const user = JSON.parse(raw);
    if (user && user.phone === DEV_ACCOUNT.phone) {
      return { ...DEV_ACCOUNT, ...user, isDeveloper: true, rank: "مطور الموقع" };
    }
    return user;
  } catch (e) {
    return null;
  }
}

export function setCurrentUser(user) {
  if (!user) {
    localStorage.removeItem("elite_current_user");
    return;
  }
  localStorage.setItem("elite_current_user", JSON.stringify(user));
}

export function logoutUser() {
  localStorage.removeItem("elite_current_user");
  window.location.href = "auth.html";
}

export async function updateHeartbeat() {
  const user = getCurrentUser();
  if (!user || !user.phone) return;
  try {
    const presence = await ghGet("data/presence.json", {});
    presence[user.phone] = Date.now();
    await ghSet("data/presence.json", presence, "Update presence");
  } catch (e) {
    // Silent
  }
}

export function formatPresenceText(lastSeenTs, privacyAllowed = true) {
  if (privacyAllowed === false) return "آخر ظهور مخفي";
  if (!lastSeenTs) return "غير متصل";
  const diff = Date.now() - Number(lastSeenTs);
  if (diff < 90000) return "متصل الآن";
  const mins = Math.floor(diff / 60000);
  if (mins < 60) return `آخر ظهور منذ ${mins} دقيقة`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `آخر ظهور منذ ${hours} ساعة`;
  const days = Math.floor(hours / 24);
  return `آخر ظهور منذ ${days} يوم`;
}

// --- Neon Icons & Brand SVG ---
export function fleurSVG(size = 28) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" style="filter: drop-shadow(0 0 8px rgba(255, 215, 0, 0.85)); vertical-align: middle;">
    <defs>
      <linearGradient id="eliteGoldGrad" x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stop-color="#FFF3A1"/>
        <stop offset="50%" stop-color="#FFD700"/>
        <stop offset="100%" stop-color="#D4AF37"/>
      </linearGradient>
    </defs>
    <path d="M32 6C27 16 25 25 28 36H36C39 25 37 16 32 6Z" fill="url(#eliteGoldGrad)"/>
    <path d="M26 36C18 28 10 28 8 36C7 41 13 44 19 41C22 39 24 38 26 36Z" fill="url(#eliteGoldGrad)"/>
    <path d="M38 36C46 28 54 28 56 36C57 41 51 44 45 41C42 39 40 38 38 36Z" fill="url(#eliteGoldGrad)"/>
    <rect x="20" y="37" width="24" height="4.5" rx="2.2" fill="#FFF3A1"/>
    <path d="M29 42L25 56L32 52L39 56L35 42H29Z" fill="url(#eliteGoldGrad)"/>
  </svg>`;
}

export function neonIcon(name, size = 26) {
  const icons = {
    crown: `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="#FFD700" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="filter: drop-shadow(0 0 6px rgba(255,215,0,0.75));"><path d="M2 4l3 12h14l3-12-6 7-4-7-4 7-6-7zm3 16h14"/></svg>`,
    shield: `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="#B84DFF" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="filter: drop-shadow(0 0 6px rgba(184,77,255,0.75));"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>`,
    news: `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="#FFD700" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="filter: drop-shadow(0 0 6px rgba(255,215,0,0.75));"><path d="M4 22h16a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2H8a2 2 0 0 0-2 2v16a2 2 0 0 1-2 2Zm0 0a2 2 0 0 1-2-2v-9c0-1.1.9-2 2-2h2"/><path d="M18 14h-8"/><path d="M15 18h-5"/><path d="M10 6h8v4h-8V6Z"/></svg>`,
    chat: `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="#B84DFF" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="filter: drop-shadow(0 0 6px rgba(184,77,255,0.75));"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>`,
    rules: `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="#FFD700" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="filter: drop-shadow(0 0 6px rgba(255,215,0,0.75));"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>`,
    forms: `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="#B84DFF" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="filter: drop-shadow(0 0 6px rgba(184,77,255,0.75));"><rect x="3" y="4" width="18" height="16" rx="2"/><line x1="7" y1="9" x2="17" y2="9"/><line x1="7" y1="13" x2="17" y2="13"/><line x1="7" y1="17" x2="13" y2="17"/></svg>`,
    bank: `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="#FFD700" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="filter: drop-shadow(0 0 6px rgba(255,215,0,0.75));"><line x1="3" y1="22" x2="21" y2="22"/><line x1="6" y1="18" x2="6" y2="11"/><line x1="10" y1="18" x2="10" y2="11"/><line x1="14" y1="18" x2="14" y2="11"/><line x1="18" y1="18" x2="18" y2="11"/><polygon points="12 2 20 7 4 7"/></svg>`,
    admin: `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="#B84DFF" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="filter: drop-shadow(0 0 6px rgba(184,77,255,0.75));"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>`,
    user: `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="#FFD700" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="filter: drop-shadow(0 0 6px rgba(255,215,0,0.75));"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>`,
    settings: `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="#B84DFF" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="filter: drop-shadow(0 0 6px rgba(184,77,255,0.75));"><line x1="4" y1="21" x2="4" y2="14"/><line x1="4" y1="10" x2="4" y2="3"/><line x1="12" y1="21" x2="12" y2="12"/><line x1="12" y1="8" x2="12" y2="3"/><line x1="20" y1="21" x2="20" y2="16"/><line x1="20" y1="12" x2="20" y2="3"/><line x1="1" y1="14" x2="7" y2="14"/><line x1="9" y1="8" x2="15" y2="8"/><line x1="17" y1="16" x2="23" y2="16"/></svg>`,
    bot: `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="#FFD700" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="filter: drop-shadow(0 0 6px rgba(255,215,0,0.75));"><rect x="3" y="11" width="18" height="10" rx="2"/><circle cx="12" cy="5" r="2"/><path d="M12 7v4"/><line x1="8" y1="16" x2="8" y2="16"/><line x1="16" y1="16" x2="16" y2="16"/></svg>`,
    music: `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="#FFD700" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg>`,
    mute: `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="#B84DFF" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/><line x1="2" y1="2" x2="22" y2="22" stroke="#ff4d6d"/></svg>`,
    star: `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="#FFD700" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="filter: drop-shadow(0 0 6px rgba(255,215,0,0.75));"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>`
  };
  return icons[name] || icons.star;
}

export function injectFavicon() {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="16" fill="#0d0718"/><path d="M32 6C27 16 25 25 28 36H36C39 25 37 16 32 6Z" fill="#FFD700"/><path d="M26 36C18 28 10 28 8 36C7 41 13 44 19 41C22 39 24 38 26 36Z" fill="#FFD700"/><path d="M38 36C46 28 54 28 56 36C57 41 51 44 45 41C42 39 40 38 38 36Z" fill="#FFD700"/><rect x="20" y="37" width="24" height="4.5" rx="2.2" fill="#FFF3A1"/><path d="M29 42L25 56L32 52L39 56L35 42H29Z" fill="#FFD700"/></svg>`;
  const href = `data:image/svg+xml,${encodeURIComponent(svg)}`;
  let link = document.querySelector("link[rel~='icon']");
  if (!link) {
    link = document.createElement("link");
    link.rel = "icon";
    document.head.appendChild(link);
  }
  link.href = href;
}

export function applyThemeMode() {
  document.documentElement.setAttribute("data-theme", "dark");
  document.body.classList.add("dark-mode");
  document.body.classList.remove("light-mode");
}

// --- Media & Link Preview Helpers ---
export function extractYouTubeId(url) {
  if (!url) return null;
  const patterns = [
    /youtube\.com\/shorts\/([a-zA-Z0-9_-]{6,})/,
    /youtube\.com\/watch\?v=([a-zA-Z0-9_-]{6,})/,
    /youtu\.be\/([a-zA-Z0-9_-]{6,})/,
    /youtube\.com\/embed\/([a-zA-Z0-9_-]{6,})/
  ];
  for (const p of patterns) {
    const m = url.match(p);
    if (m && m[1]) return m[1];
  }
  return null;
}

export function renderDesignMediaHTML(mediaUrl) {
  if (!mediaUrl) return "";
  const ytId = extractYouTubeId(mediaUrl);
  if (ytId) {
    return `<div style="position:relative;width:100%;padding-top:145%;border-radius:14px;overflow:hidden;border:1px solid rgba(255,215,0,0.35);margin-bottom:14px;background:#000;">
      <iframe src="https://www.youtube.com/embed/${ytId}?autoplay=1&loop=1&playlist=${ytId}&rel=0" style="position:absolute;inset:0;width:100%;height:100%;border:0;" allow="autoplay; encrypted-media" allowfullscreen></iframe>
    </div>`;
  }
  const src = getCdnUrl(mediaUrl);
  if (/\.(mp4|webm|mov|m4v)(\?|$)/i.test(src)) {
    return `<video src="${src}" controls autoplay loop playsinline style="width:100%;max-height:360px;border-radius:14px;border:1px solid rgba(255,215,0,0.35);margin-bottom:14px;background:#000;object-fit:contain;"></video>`;
  }
  return `<img src="${src}" alt="Design" style="width:100%;max-height:340px;border-radius:14px;border:1px solid rgba(255,215,0,0.35);margin-bottom:14px;object-fit:cover;" />`;
}

export function buildLinkPreviewHTML(text) {
  if (!text) return "";
  const match = text.match(/https?:\/\/[^\s<>"']+/i);
  if (!match) return "";
  const url = match[0];
  let domain = url;
  try {
    domain = new URL(url).hostname.replace(/^www\./, "");
  } catch (e) {}
  return `<a href="${url}" target="_blank" rel="noopener noreferrer" class="link-preview-card" style="display:block;margin-top:8px;padding:10px 12px;border-radius:12px;background:rgba(184,77,255,0.12);border-right:3px solid #FFD700;text-decoration:none;color:inherit;">
    <div style="font-size:0.76rem;color:#FFD700;font-weight:700;margin-bottom:3px;">${domain}</div>
    <div style="font-size:0.84rem;color:#f3eaff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${url}</div>
  </a>`;
}

// --- Persistent Background Music ---
function initBackgroundMusic() {
  let audio = document.getElementById("eliteBgAudio");
  if (!audio) {
    audio = document.createElement("audio");
    audio.id = "eliteBgAudio";
    audio.src = "audio.mp3";
    audio.loop = true;
    audio.preload = "auto";
    document.body.appendChild(audio);
  }

  const savedTime = parseFloat(sessionStorage.getItem("elite_audio_time") || "0");
  const isMuted = localStorage.getItem("elite_audio_muted") === "true";
  if (!isNaN(savedTime) && savedTime > 0) {
    audio.currentTime = savedTime;
  }
  audio.muted = isMuted;

  setInterval(() => {
    if (!audio.paused && !isNaN(audio.currentTime)) {
      sessionStorage.setItem("elite_audio_time", String(audio.currentTime));
    }
  }, 800);

  window.addEventListener("beforeunload", () => {
    if (!isNaN(audio.currentTime)) {
      sessionStorage.setItem("elite_audio_time", String(audio.currentTime));
    }
  });

  if (!isMuted) {
    audio.play().catch(() => {
      const resumeOnInteract = () => {
        if (localStorage.getItem("elite_audio_muted") !== "true") {
          audio.play().catch(() => {});
        }
        document.removeEventListener("click", resumeOnInteract);
        document.removeEventListener("touchstart", resumeOnInteract);
      };
      document.addEventListener("click", resumeOnInteract, { once: true });
      document.addEventListener("touchstart", resumeOnInteract, { once: true });
    });
  }
  return audio;
}

// --- Global Topbar & Drawer Layout ---
export async function initLayout(activePage = "") {
  applyThemeMode();
  injectFavicon();
  syncGitHubTokenFromFirebase();

  const user = getCurrentUser();
  if (user) {
    updateHeartbeat();
    setInterval(updateHeartbeat, 60000);
  }

  // Inject Topbar if not already present
  if (!document.getElementById("eliteTopbar")) {
    const topbar = document.createElement("header");
    topbar.id = "eliteTopbar";
    topbar.className = "topbar";
    topbar.style.cssText =
      "position:sticky;top:0;z-index:900;display:flex;align-items:center;justify-content:space-between;padding:12px 16px;background:rgba(13,7,24,0.92);backdrop-filter:blur(12px);border-bottom:1px solid rgba(255,215,0,0.22);";
    topbar.innerHTML = `
      <button id="eliteMenuBtn" type="button" aria-label="القائمة" style="background:rgba(184,77,255,0.16);border:1px solid rgba(255,215,0,0.4);color:#FFD700;width:42px;height:42px;border-radius:12px;display:flex;align-items:center;justify-content:center;cursor:pointer;font-size:1.35rem;">☰</button>
      <a href="index.html" style="display:flex;align-items:center;gap:8px;text-decoration:none;">
        ${fleurSVG(28)}
        <span style="font-size:1.35rem;font-weight:900;letter-spacing:2px;background:linear-gradient(90deg,#FFF3A1,#FFD700,#B84DFF);-webkit-background-clip:text;-webkit-text-fill-color:transparent;">ELITE</span>
      </a>
      <button id="eliteMusicBtn" type="button" aria-label="الموسيقى" style="background:rgba(255,215,0,0.12);border:1px solid rgba(255,215,0,0.45);width:42px;height:42px;border-radius:50%;display:flex;align-items:center;justify-content:center;cursor:pointer;">
        ${localStorage.getItem("elite_audio_muted") === "true" ? neonIcon("mute", 20) : neonIcon("music", 20)}
      </button>
    `;
    document.body.insertBefore(topbar, document.body.firstChild);
  }

  // Inject Drawer
  if (!document.getElementById("eliteDrawerOverlay")) {
    const overlay = document.createElement("div");
    overlay.id = "eliteDrawerOverlay";
    overlay.style.cssText =
      "position:fixed;inset:0;background:rgba(0,0,0,0.7);z-index:990;display:none;backdrop-filter:blur(4px);";

    const drawer = document.createElement("aside");
    drawer.id = "eliteDrawer";
    drawer.style.cssText =
      "position:fixed;top:0;right:-310px;width:285px;max-width:82vw;height:100dvh;background:linear-gradient(180deg,#120822 0%,#080410 100%);border-left:1px solid rgba(255,215,0,0.3);z-index:1000;transition:right 0.25s ease;overflow-y:auto;padding:18px 14px;display:flex;flex-direction:column;gap:8px;";

    const navItems = [
      { id: "index", label: "الشاشة الرئيسية", href: "index.html", icon: "crown" },
      { id: "ranks", label: "الرتب", href: "ranks.html", icon: "crown" },
      { id: "guilds", label: "النقابات", href: "guilds.html", icon: "shield" },
      { id: "news", label: "الصحيفة", href: "news.html", icon: "news" },
      { id: "chats", label: "المحادثات", href: "chats.html", icon: "chat" },
      { id: "rules", label: "القوانين", href: "rules.html", icon: "rules" },
      { id: "forms", label: "الاستمارات", href: "forms.html", icon: "forms" },
      { id: "bank", label: "البنك", href: "bank.html", icon: "bank" }
    ];

    if (canAccessAdminSection(user)) {
      navItems.push({ id: "admin", label: "قسم الأدمن", href: "admin.html", icon: "admin" });
    }
    if (user) {
      navItems.push({ id: "profile", label: "الملف الشخصي", href: "profile.html", icon: "user" });
      navItems.push({ id: "settings", label: "الإعدادات", href: "settings.html", icon: "settings" });
    } else {
      navItems.push({ id: "auth", label: "تسجيل الدخول / إنشاء حساب", href: "auth.html", icon: "user" });
    }
    if (isHighAdmin(user)) {
      navItems.push({ id: "empire-panel", label: "لوحة تحكم الإمبراطورية", href: "empire-panel.html", icon: "crown" });
      navItems.push({ id: "bot-panel", label: "لوحة تحكم البوت", href: "bot-panel.html", icon: "bot" });
    }
    if (user && (user.isDeveloper || user.phone === DEV_ACCOUNT.phone)) {
      navItems.push({ id: "dev-panel", label: "لوحة تحكم المطور", href: "dev-panel.html", icon: "admin" });
    }

    const linksHtml = navItems
      .map((item) => {
        const isActive = activePage === item.id;
        return `<a href="${item.href}" style="display:flex;align-items:center;gap:12px;padding:11px 14px;border-radius:12px;text-decoration:none;color:${isActive ? "#FFD700" : "#f3eaff"};background:${isActive ? "rgba(255,215,0,0.14)" : "rgba(255,255,255,0.03)"};border:1px solid ${isActive ? "rgba(255,215,0,0.45)" : "rgba(184,77,255,0.18)"};font-weight:700;font-size:0.95rem;">
          ${neonIcon(item.icon, 20)}
          <span>${item.label}</span>
        </a>`;
      })
      .join("");

    drawer.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;padding-bottom:12px;border-bottom:1px solid rgba(255,215,0,0.2);margin-bottom:6px;">
        <div style="display:flex;align-items:center;gap:8px;">
          ${fleurSVG(24)}
          <span style="font-weight:900;color:#FFD700;letter-spacing:1.5px;">ELITE EMPIRE</span>
        </div>
        <button id="eliteCloseDrawer" type="button" style="background:none;border:none;color:#FFD700;font-size:1.3rem;cursor:pointer;">✕</button>
      </div>
      ${linksHtml}
      <a id="eliteDownloadApkBtn" href="#" style="display:none;align-items:center;justify-content:center;gap:8px;margin-top:8px;padding:12px;border-radius:12px;background:linear-gradient(135deg,#FFD700,#B84DFF);color:#090412;font-weight:900;text-decoration:none;">
        <span>تثبيت التطبيق (APK)</span>
      </a>
      ${user ? `<button id="eliteLogoutBtn" type="button" style="margin-top:auto;padding:11px;border-radius:12px;background:rgba(255,77,109,0.15);border:1px solid rgba(255,77,109,0.45);color:#ff6b81;font-weight:700;cursor:pointer;">تسجيل الخروج</button>` : ""}
    `;

    document.body.appendChild(overlay);
    document.body.appendChild(drawer);

    const openDrawer = () => {
      overlay.style.display = "block";
      drawer.style.right = "0";
    };
    const closeDrawer = () => {
      overlay.style.display = "none";
      drawer.style.right = "-310px";
    };

    document.getElementById("eliteMenuBtn")?.addEventListener("click", openDrawer);
    document.getElementById("eliteCloseDrawer")?.addEventListener("click", closeDrawer);
    overlay.addEventListener("click", closeDrawer);
    document.getElementById("eliteLogoutBtn")?.addEventListener("click", logoutUser);

    // Check if APK exists in storage
    ghGet("data/app_config.json", {}).then((cfg) => {
      const apkBtn = document.getElementById("eliteDownloadApkBtn");
      if (apkBtn && cfg && cfg.apkUrl) {
        apkBtn.href = getCdnUrl(cfg.apkUrl);
        apkBtn.style.display = "flex";
      }
    });
  }

  // Music toggle button
  const audio = initBackgroundMusic();
  const musicBtn = document.getElementById("eliteMusicBtn");
  if (musicBtn && !musicBtn.dataset.bound) {
    musicBtn.dataset.bound = "1";
    musicBtn.addEventListener("click", () => {
      const nextMuted = !audio.muted;
      audio.muted = nextMuted;
      localStorage.setItem("elite_audio_muted", String(nextMuted));
      if (!nextMuted) {
        audio.play().catch(() => {});
        musicBtn.innerHTML = neonIcon("music", 20);
      } else {
        musicBtn.innerHTML = neonIcon("mute", 20);
      }
    });
  }
}

// Auto-initialize layout if page hasn't called initLayout manually
document.addEventListener("DOMContentLoaded", () => {
  setTimeout(() => {
    if (!document.getElementById("eliteTopbar")) {
      const page = (window.location.pathname.split("/").pop() || "index.html").replace(".html", "");
      initLayout(page);
    }
  }, 50);
});
