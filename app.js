const STORAGE_REPO = "zenon90/elite.storage";
const FIREBASE_DB_URL = "https://elite-20b16-default-rtdb.firebaseio.com";
const TELEGRAM_BOT_TOKEN = "9068631897:AAFRSKxOZZS29lquSD9ACfzqaG4ZXNklIcc";

const DEVELOPER_PHONE = "201117092028";
const DEVELOPER_PASS = "201117092028";

const RANKS_HIERARCHY = [
  "إمبراطور",
  "نائب إمبراطور",
  "أعلى رتبة",
  "قائد أعلى",
  "قائد عام",
  "إمبريال",
  "چنرال",
  "چيروسي",
  "ملك",
  "وزير",
  "نائب وزير",
  "نائب ملك",
  "قائد ملكي",
  "مشرف نقابات",
  "دوق",
  "بارون",
  "كابتن",
  "حامل بيرق",
  "مستشار",
  "ملازم",
  "ملازم ثاني",
  "نقيب",
  "محارب",
  "جندي",
  "متدرب"
];

const GUILD_RANKS = [
  "أدميرال",
  "نائب أدميرال",
  "كبير قادة",
  "قائد",
  "نائب قائد",
  "مشرف نقابة",
  "حامل بيرق",
  "مستشار",
  "عضو نخبة",
  "عضو",
  "متدرب"
];

let cachedGithubToken = localStorage.getItem("elite_gh_token") || "";
const memoryCache = {};

function getCachedToken() {
  return cachedGithubToken || localStorage.getItem("elite_gh_token") || "";
}

async function syncGithubTokenFromFirebase(force = false) {
  if (!force && getCachedToken()) return getCachedToken();
  try {
    const res = await fetch(`${FIREBASE_DB_URL}/config/githubToken.json?t=${Date.now()}`);
    if (res.ok) {
      const token = await res.json();
      if (token && typeof token === "string" && token.trim()) {
        cachedGithubToken = token.trim();
        localStorage.setItem("elite_gh_token", cachedGithubToken);
        return cachedGithubToken;
      }
    }
  } catch (e) {}
  return getCachedToken();
}

async function saveGithubTokenToFirebase(token) {
  const clean = String(token || "").trim();
  cachedGithubToken = clean;
  if (clean) {
    localStorage.setItem("elite_gh_token", clean);
  } else {
    localStorage.removeItem("elite_gh_token");
  }
  try {
    await fetch(`${FIREBASE_DB_URL}/config/githubToken.json`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(clean || null)
    });
  } catch (e) {}
  return true;
}

function utf8ToBase64(str) {
  const bytes = new TextEncoder().encode(str);
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function base64ToUtf8(b64) {
  const binary = atob(b64.replace(/\s/g, ""));
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

async function ghGet(path, defaultValue = null) {
  const cleanPath = path.replace(/^\/+/, "");
  const now = Date.now();
  if (memoryCache[cleanPath] && now - memoryCache[cleanPath].ts < 4000) {
    return JSON.parse(JSON.stringify(memoryCache[cleanPath].data));
  }

  const token = await syncGithubTokenFromFirebase(false);
  const headers = { Accept: "application/vnd.github.v3+json" };
  if (token) headers.Authorization = `Bearer ${token}`;

  try {
    const res = await fetch(`https://api.github.com/repos/${STORAGE_REPO}/contents/${cleanPath}?ref=main&t=${now}`, {
      headers,
      cache: "no-store"
    });
    if (res.status === 404) {
      return defaultValue;
    }
    if (res.ok) {
      const json = await res.json();
      if (json && json.content) {
        const text = base64ToUtf8(json.content);
        const parsed = JSON.parse(text);
        memoryCache[cleanPath] = { data: parsed, ts: now, sha: json.sha };
        return parsed;
      }
    }
  } catch (e) {}

  try {
    const cdnRes = await fetch(`https://cdn.jsdelivr.net/gh/${STORAGE_REPO}@main/${cleanPath}?t=${now}`);
    if (cdnRes.ok) {
      const parsed = await cdnRes.json();
      memoryCache[cleanPath] = { data: parsed, ts: now };
      return parsed;
    }
  } catch (e) {}

  return defaultValue;
}

async function ghSet(path, data, commitMsg = "Update data") {
  const cleanPath = path.replace(/^\/+/, "");
  const token = await syncGithubTokenFromFirebase(false);
  if (!token) {
    throw new Error("لم يتم إدخال مفتاح GitHub في لوحة تحكم المطور.");
  }

  const headers = {
    Accept: "application/vnd.github.v3+json",
    Authorization: `Bearer ${token}`,
    "Content-Type": "application/json"
  };

  for (let attempt = 0; attempt < 3; attempt++) {
    let sha = null;
    try {
      const checkRes = await fetch(`https://api.github.com/repos/${STORAGE_REPO}/contents/${cleanPath}?ref=main&t=${Date.now()}`, {
        headers,
        cache: "no-store"
      });
      if (checkRes.ok) {
        const existing = await checkRes.json();
        sha = existing.sha;
      }
    } catch (e) {}

    const body = {
      message: commitMsg,
      content: utf8ToBase64(JSON.stringify(data, null, 2)),
      branch: "main"
    };
    if (sha) body.sha = sha;

    const putRes = await fetch(`https://api.github.com/repos/${STORAGE_REPO}/contents/${cleanPath}`, {
      method: "PUT",
      headers,
      body: JSON.stringify(body)
    });

    if (putRes.ok) {
      const resJson = await putRes.json();
      memoryCache[cleanPath] = { data: JSON.parse(JSON.stringify(data)), ts: Date.now(), sha: resJson.content?.sha };
      return true;
    }

    if (putRes.status === 409 && attempt < 2) {
      await new Promise(r => setTimeout(r, 300));
      continue;
    }

    let errMsg = `HTTP ${putRes.status}`;
    try {
      const errJson = await putRes.json();
      if (errJson && errJson.message) errMsg = `${errJson.message} (${putRes.status})`;
    } catch (e) {}
    throw new Error(errMsg);
  }
  return false;
}

async function compressImageIfNeeded(file) {
  if (!file || !file.type || !file.type.startsWith("image/") || file.type === "image/gif") {
    return file;
  }
  return new Promise(resolve => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(url);
      const maxDim = 1280;
      let w = img.width;
      let h = img.height;
      if (w > maxDim || h > maxDim) {
        if (w > h) {
          h = Math.round((h * maxDim) / w);
          w = maxDim;
        } else {
          w = Math.round((w * maxDim) / h);
          h = maxDim;
        }
      }
      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d");
      ctx.drawImage(img, 0, 0, w, h);
      canvas.toBlob(blob => {
        if (blob) {
          resolve(new File([blob], file.name.replace(/\.[^.]+$/, ".jpg"), { type: "image/jpeg" }));
        } else {
          resolve(file);
        }
      }, "image/jpeg", 0.84);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(file);
    };
    img.src = url;
  });
}

async function uploadToGitHubStorage(file, folder = "media") {
  const token = await syncGithubTokenFromFirebase(false);
  if (!token) {
    throw new Error("لم يتم إدخال مفتاح GitHub في لوحة تحكم المطور.");
  }

  const processed = await compressImageIfNeeded(file);
  const ext = (processed.name && processed.name.includes(".")) ? processed.name.split(".").pop() : "bin";
  const fileName = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const filePath = `${folder}/${fileName}`;

  const base64Data = await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const res = String(reader.result || "");
      resolve(res.split(",")[1] || "");
    };
    reader.onerror = () => reject(new Error("فشل قراءة الملف"));
    reader.readAsDataURL(processed);
  });

  const putRes = await fetch(`https://api.github.com/repos/${STORAGE_REPO}/contents/${filePath}`, {
    method: "PUT",
    headers: {
      Accept: "application/vnd.github.v3+json",
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      message: `Upload ${fileName}`,
      content: base64Data,
      branch: "main"
    })
  });

  if (!putRes.ok) {
    let errMsg = `HTTP ${putRes.status}`;
    try {
      const errJson = await putRes.json();
      if (errJson && errJson.message) errMsg = `${errJson.message} (${putRes.status})`;
    } catch (e) {}
    throw new Error(errMsg);
  }

  return `https://cdn.jsdelivr.net/gh/${STORAGE_REPO}@main/${filePath}`;
}

async function clearEntireStorageSpace() {
  const token = await syncGithubTokenFromFirebase(false);
  if (!token) throw new Error("مفتاح GitHub غير متوفر.");

  const headers = {
    Accept: "application/vnd.github.v3+json",
    Authorization: `Bearer ${token}`,
    "Content-Type": "application/json"
  };

  const treeRes = await fetch(`https://api.github.com/repos/${STORAGE_REPO}/git/trees/main?recursive=1&t=${Date.now()}`, {
    headers
  });

  if (treeRes.ok) {
    const treeData = await treeRes.json();
    const files = (treeData.tree || []).filter(item => item.type === "blob" && item.path !== "README.md");
    for (const f of files) {
      await fetch(`https://api.github.com/repos/${STORAGE_REPO}/contents/${f.path}`, {
        method: "DELETE",
        headers,
        body: JSON.stringify({
          message: `Clear ${f.path}`,
          sha: f.sha,
          branch: "main"
        })
      });
    }
  }

  Object.keys(memoryCache).forEach(k => delete memoryCache[k]);
  return true;
}

function getCurrentUser() {
  try {
    const raw = localStorage.getItem("elite_current_user");
    if (!raw) return null;
    return JSON.parse(raw);
  } catch (e) {
    return null;
  }
}

function setCurrentUser(user) {
  if (!user) {
    localStorage.removeItem("elite_current_user");
    return;
  }
  localStorage.setItem("elite_current_user", JSON.stringify(user));
}

function isDeveloper(user = getCurrentUser()) {
  if (!user) return false;
  return String(user.phone) === DEVELOPER_PHONE || user.role === "developer" || user.isDeveloper === true;
}

function isEmperorOrVice(user = getCurrentUser()) {
  if (!user) return false;
  if (isDeveloper(user)) return true;
  return user.rank === "إمبراطور" || user.rank === "نائب إمبراطور";
}

function getRankIndex(rank) {
  const idx = RANKS_HIERARCHY.indexOf(rank);
  return idx === -1 ? 999 : idx;
}

function hasRankOrHigher(user, minRank) {
  if (!user) return false;
  if (isDeveloper(user)) return true;
  const userIdx = getRankIndex(user.rank);
  const minIdx = getRankIndex(minRank);
  return userIdx <= minIdx;
}

function isRankedMember(user = getCurrentUser()) {
  if (!user) return false;
  if (isDeveloper(user)) return true;
  return Boolean(user.rank && RANKS_HIERARCHY.includes(user.rank));
}

function applyThemeMode() {
  document.documentElement.classList.remove("light-mode");
  document.body.classList.remove("light-mode");
  document.documentElement.setAttribute("data-theme", "dark");
  localStorage.setItem("elite_theme_mode", "dark");
}

function formatPresenceText(lastSeenTs) {
  if (!lastSeenTs) return "غير متصل";
  const diff = Date.now() - Number(lastSeenTs);
  if (diff < 90000) return "متصل الآن 🟢";
  const mins = Math.floor(diff / 60000);
  if (mins < 60) return `آخر ظهور منذ ${mins} دقيقة`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `آخر ظهور منذ ${hours} ساعة`;
  const days = Math.floor(hours / 24);
  return `آخر ظهور منذ ${days} يوم`;
}

async function updatePresenceHeartbeat() {
  const user = getCurrentUser();
  if (!user || !user.phone) return;
  try {
    await fetch(`${FIREBASE_DB_URL}/presence/${user.phone}.json`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(Date.now())
    });
  } catch (e) {}
}

function fleurSVG(size = 28) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" style="filter:drop-shadow(0 0 8px rgba(245,197,66,0.85));vertical-align:middle;">
    <defs>
      <linearGradient id="fleurGoldGrad" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#FFF2A6"/>
        <stop offset="50%" stop-color="#F5C542"/>
        <stop offset="100%" stop-color="#B8860B"/>
      </linearGradient>
    </defs>
    <path d="M32 6C27 15 25 23 28 33H36C39 23 37 15 32 6Z" fill="url(#fleurGoldGrad)"/>
    <path d="M27 33C19 25 10 26 9 34C8 40 15 43 22 39C24 38 26 36 27 33Z" fill="url(#fleurGoldGrad)"/>
    <path d="M37 33C45 25 54 26 55 34C56 40 49 43 42 39C40 38 38 36 37 33Z" fill="url(#fleurGoldGrad)"/>
    <rect x="20" y="34" width="24" height="4.5" rx="2.2" fill="#FFF2A6"/>
    <path d="M28 39H36L39 54L32 49L25 54L28 39Z" fill="url(#fleurGoldGrad)"/>
  </svg>`;
}

function neonIcon(name, size = 24) {
  const icons = {
    crown: `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="#f5c542" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="filter:drop-shadow(0 0 6px rgba(245,197,66,0.75))"><path d="M2 18h20"/><path d="M4 15l2-9 6 5 6-5 2 9H4z"/></svg>`,
    shield: `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="#a855f7" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="filter:drop-shadow(0 0 6px rgba(168,85,247,0.75))"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>`,
    news: `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="#f5c542" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="filter:drop-shadow(0 0 6px rgba(245,197,66,0.75))"><path d="M4 22h16a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2H8a2 2 0 0 0-2 2v16a2 2 0 0 1-2 2Zm0 0a2 2 0 0 1-2-2v-9c0-1.1.9-2 2-2h2"/><path d="M18 14h-8"/><path d="M15 18h-5"/><path d="M10 6h8v4h-8V6Z"/></svg>`,
    chat: `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="#a855f7" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="filter:drop-shadow(0 0 6px rgba(168,85,247,0.75))"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>`,
    admin: `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="#f5c542" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="filter:drop-shadow(0 0 6px rgba(245,197,66,0.75))"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>`,
    bank: `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="#f5c542" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="filter:drop-shadow(0 0 6px rgba(245,197,66,0.75))"><line x1="3" y1="22" x2="21" y2="22"/><line x1="6" y1="18" x2="6" y2="11"/><line x1="10" y1="18" x2="10" y2="11"/><line x1="14" y1="18" x2="14" y2="11"/><line x1="18" y1="18" x2="18" y2="11"/><polygon points="12 2 20 7 4 7"/></svg>`,
    forms: `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="#a855f7" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="filter:drop-shadow(0 0 6px rgba(168,85,247,0.75))"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>`,
    rules: `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="#f5c542" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="filter:drop-shadow(0 0 6px rgba(245,197,66,0.75))"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>`,
    user: `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="#a855f7" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="filter:drop-shadow(0 0 6px rgba(168,85,247,0.75))"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>`,
    settings: `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="#f5c542" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="filter:drop-shadow(0 0 6px rgba(245,197,66,0.75))"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>`,
    bot: `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="#a855f7" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="filter:drop-shadow(0 0 6px rgba(168,85,247,0.75))"><rect x="3" y="11" width="18" height="10" rx="2"/><circle cx="12" cy="5" r="2"/><path d="M12 7v4"/><line x1="8" y1="16" x2="8" y2="16"/><line x1="16" y1="16" x2="16" y2="16"/></svg>`,
    dev: `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="#f5c542" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="filter:drop-shadow(0 0 6px rgba(245,197,66,0.75))"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg>`,
    home: `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="#f5c542" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="filter:drop-shadow(0 0 6px rgba(245,197,66,0.75))"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>`
  };
  return icons[name] || icons.crown;
}

function escapeHTML(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function linkifyText(text) {
  const safe = escapeHTML(text);
  return safe.replace(/(https?:\/\/[^\s<]+)/g, url => {
    return `<a href="${url}" target="_blank" rel="noopener noreferrer" style="color:#f5c542;text-decoration:underline;word-break:break-all;">${url}</a>`;
  });
}

function buildLinkPreviewHTML(text) {
  const match = String(text || "").match(/(https?:\/\/[^\s<]+)/);
  if (!match) return "";
  const url = match[1];
  let domain = url;
  try {
    domain = new URL(url).hostname.replace(/^www\./, "");
  } catch (e) {}
  return `
    <a href="${escapeHTML(url)}" target="_blank" rel="noopener noreferrer" class="wa-link-preview" style="display:block;margin-top:8px;padding:10px 12px;border-radius:12px;background:rgba(15,10,28,0.85);border-right:3px solid #f5c542;text-decoration:none;color:#fff;">
      <div style="font-size:11px;color:#f5c542;font-weight:bold;margin-bottom:3px;">${escapeHTML(domain)}</div>
      <div style="font-size:12px;color:#cbd5e1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHTML(url)}</div>
    </a>
  `;
}

function renderDesignMediaHTML(mediaUrl) {
  const url = String(mediaUrl || "").trim();
  if (!url) return "";

  const ytMatch = url.match(/(?:youtube\.com\/(?:shorts\/|watch\?v=|embed\/)|youtu\.be\/)([a-zA-Z0-9_-]{6,})/);
  if (ytMatch) {
    const vid = ytMatch[1];
    return `
      <div style="position:relative;width:100%;max-width:340px;margin:0 auto 14px;border-radius:16px;overflow:hidden;border:1px solid rgba(245,197,66,0.45);aspect-ratio:9/16;background:#000;">
        <iframe src="https://www.youtube.com/embed/${vid}?autoplay=1&loop=1&playlist=${vid}&rel=0" style="width:100%;height:100%;border:0;" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe>
      </div>
    `;
  }

  return `
    <div style="width:100%;margin:0 auto 14px;border-radius:16px;overflow:hidden;border:1px solid rgba(245,197,66,0.45);background:#000;">
      <video src="${escapeHTML(url)}" controls autoplay loop playsinline style="width:100%;max-height:380px;display:block;object-fit:contain;"></video>
    </div>
  `;
}

function injectFavicon() {
  if (document.querySelector("link[rel*='icon']")) return;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="16" fill="#090514"/><path d="M32 8C27 17 25 25 28 35H36C39 25 37 17 32 8Z" fill="#F5C542"/><path d="M27 35C19 27 10 28 9 36C8 42 15 45 22 41C24 40 26 38 27 35Z" fill="#F5C542"/><path d="M37 35C45 27 54 28 55 36C56 42 49 45 42 41C40 40 38 38 37 35Z" fill="#F5C542"/><rect x="20" y="36" width="24" height="4" rx="2" fill="#FFF2A6"/><path d="M28 41H36L39 56L32 51L25 56L28 41Z" fill="#F5C542"/></svg>`;
  const link = document.createElement("link");
  link.rel = "icon";
  link.type = "image/svg+xml";
  link.href = "data:image/svg+xml," + encodeURIComponent(svg);
  document.head.appendChild(link);
}

function setupPersistentAudio() {
  let audio = document.getElementById("elite-bg-audio");
  if (!audio) {
    audio = document.createElement("audio");
    audio.id = "elite-bg-audio";
    audio.src = "audio.mp3";
    audio.loop = true;
    audio.preload = "auto";
    document.body.appendChild(audio);
  }

  const savedTime = parseFloat(sessionStorage.getItem("elite_audio_time") || "0");
  const wasPlaying = sessionStorage.getItem("elite_audio_playing") === "true";

  if (savedTime > 0 && isFinite(savedTime)) {
    audio.addEventListener("loadedmetadata", () => {
      if (savedTime < audio.duration) audio.currentTime = savedTime;
    }, { once: true });
  }

  setInterval(() => {
    if (!audio.paused) {
      sessionStorage.setItem("elite_audio_time", String(audio.currentTime));
      sessionStorage.setItem("elite_audio_playing", "true");
    }
  }, 800);

  window.addEventListener("beforeunload", () => {
    sessionStorage.setItem("elite_audio_time", String(audio.currentTime));
    sessionStorage.setItem("elite_audio_playing", String(!audio.paused));
  });

  if (wasPlaying) {
    audio.play().catch(() => {});
  }

  return audio;
}

function initLayout(activePage = "") {
  applyThemeMode();
  injectFavicon();
  syncGithubTokenFromFirebase(false);
  updatePresenceHeartbeat();

  const user = getCurrentUser();
  const audio = setupPersistentAudio();

  if (!document.querySelector(".topbar")) {
    const topbar = document.createElement("header");
    topbar.className = "topbar";
    topbar.innerHTML = `
      <div class="topbar-right" style="display:flex;align-items:center;gap:10px;">
        <button id="menuToggleBtn" class="icon-btn" aria-label="القائمة" style="width:42px;height:42px;border-radius:12px;border:1px solid rgba(245,197,66,0.4);background:rgba(20,12,40,0.85);color:#f5c542;font-size:20px;cursor:pointer;display:flex;align-items:center;justify-content:center;">☰</button>
        <a href="index.html" style="display:flex;align-items:center;gap:8px;text-decoration:none;">
          ${fleurSVG(28)}
          <span style="font-weight:900;font-size:20px;letter-spacing:2px;background:linear-gradient(90deg,#fff2a6,#f5c542);-webkit-background-clip:text;-webkit-text-fill-color:transparent;filter:drop-shadow(0 0 8px rgba(245,197,66,0.5));">ELITE</span>
        </a>
      </div>
      <div class="topbar-left" style="display:flex;align-items:center;gap:10px;">
        <button id="audioToggleBtn" title="تشغيل / إيقاف الموسيقى" style="width:42px;height:42px;border-radius:50%;border:1px solid rgba(168,85,247,0.55);background:rgba(24,14,48,0.9);color:#f5c542;font-size:18px;cursor:pointer;display:flex;align-items:center;justify-content:center;box-shadow:0 0 12px rgba(168,85,247,0.35);">🔊</button>
        ${user ? `<a href="profile.html" title="الملف الشخصي" style="width:40px;height:40px;border-radius:50%;overflow:hidden;border:2px solid #f5c542;display:flex;align-items:center;justify-content:center;background:#1a1033;color:#f5c542;text-decoration:none;font-weight:bold;">${user.avatar ? `<img src="${escapeHTML(user.avatar)}" style="width:100%;height:100%;object-fit:cover;">` : escapeHTML((user.name || "U")[0])}</a>` : `<a href="auth.html" class="btn btn-gold" style="padding:7px 14px;font-size:13px;border-radius:12px;text-decoration:none;">دخول</a>`}
      </div>
    `;
    document.body.prepend(topbar);
  }

  if (!document.getElementById("eliteSidebar")) {
    const backdrop = document.createElement("div");
    backdrop.id = "sidebarBackdrop";
    backdrop.style.cssText = "position:fixed;inset:0;background:rgba(0,0,0,0.68);backdrop-filter:blur(4px);z-index:998;display:none;";

    const sidebar = document.createElement("aside");
    sidebar.id = "eliteSidebar";
    sidebar.style.cssText = "position:fixed;top:0;right:-290px;width:275px;height:100vh;background:linear-gradient(180deg,#0e0820 0%,#070410 100%);border-left:1px solid rgba(245,197,66,0.35);z-index:999;transition:right 0.24s cubic-bezier(0.22,1,0.36,1);overflow-y:auto;padding:18px 14px;box-sizing:border-box;";

    const links = [
      { id: "index", href: "index.html", label: "الشاشة الرئيسية", icon: "home" },
      { id: "ranks", href: "ranks.html", label: "الرتب", icon: "crown" },
      { id: "guilds", href: "guilds.html", label: "النقابات", icon: "shield" },
      { id: "news", href: "news.html", label: "الصحيفة", icon: "news" },
      { id: "chats", href: "chats.html", label: "المحادثات", icon: "chat" },
      { id: "admin", href: "admin.html", label: "الأدمن", icon: "admin" },
      { id: "bank", href: "bank.html", label: "البنك", icon: "bank" },
      { id: "forms", href: "forms.html", label: "الإستمارات", icon: "forms" },
      { id: "rules", href: "rules.html", label: "القوانين", icon: "rules" },
      { id: "profile", href: "profile.html", label: "الملف الشخصي", icon: "user" },
      { id: "settings", href: "settings.html", label: "الإعدادات", icon: "settings" }
    ];

    if (isEmperorOrVice(user)) {
      links.push({ id: "empire-panel", href: "empire-panel.html", label: "لوحة تحكم الإمبراطورية", icon: "crown" });
    }
    if (isDeveloper(user)) {
      links.push({ id: "bot-panel", href: "bot-panel.html", label: "لوحة تحكم البوت", icon: "bot" });
      links.push({ id: "dev-panel", href: "dev-panel.html", label: "لوحة تحكم المطور", icon: "dev" });
    }

    const navItemsHTML = links.map(item => {
      const isActive = activePage === item.id;
      return `
        <a href="${item.href}" style="display:flex;align-items:center;gap:12px;padding:11px 14px;margin-bottom:6px;border-radius:12px;text-decoration:none;color:${isActive ? "#f5c542" : "#e2e8f0"};background:${isActive ? "rgba(245,197,66,0.14)" : "rgba(255,255,255,0.03)"};border:1px solid ${isActive ? "rgba(245,197,66,0.45)" : "transparent"};font-weight:${isActive ? "700" : "500"};font-size:14px;">
          ${neonIcon(item.icon, 20)}
          <span>${item.label}</span>
        </a>
      `;
    }).join("");

    sidebar.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;padding-bottom:14px;margin-bottom:14px;border-bottom:1px solid rgba(245,197,66,0.2);">
        <div style="display:flex;align-items:center;gap:8px;">
          ${fleurSVG(26)}
          <span style="font-weight:900;font-size:18px;color:#f5c542;">ELITE EMPIRE</span>
        </div>
        <button id="closeSidebarBtn" style="background:none;border:none;color:#f5c542;font-size:22px;cursor:pointer;">✕</button>
      </div>
      ${user ? `
        <div style="padding:10px 12px;margin-bottom:14px;border-radius:12px;background:rgba(168,85,247,0.12);border:1px solid rgba(168,85,247,0.3);">
          <div style="font-weight:700;color:#fff;font-size:14px;">${escapeHTML(user.name || user.username)}</div>
          <div style="font-size:12px;color:#f5c542;margin-top:2px;">${escapeHTML(isDeveloper(user) ? "مطور الإمبراطورية" : (user.rank || "عضو"))}</div>
        </div>
      ` : ""}
      <nav>${navItemsHTML}</nav>
      <div style="margin-top:16px;padding-top:14px;border-top:1px solid rgba(255,255,255,0.1);display:flex;flex-direction:column;gap:8px;">
        <a id="downloadApkLink" href="#" style="display:flex;align-items:center;justify-content:center;gap:8px;padding:11px;border-radius:12px;background:linear-gradient(135deg,rgba(168,85,247,0.28),rgba(245,197,66,0.2));border:1px solid rgba(245,197,66,0.45);color:#f5c542;text-decoration:none;font-weight:700;font-size:13px;">📲 تثبيت التطبيق (APK)</a>
        ${user
          ? `<button id="sidebarLogoutBtn" style="width:100%;padding:10px;border-radius:12px;background:rgba(239,68,68,0.15);border:1px solid rgba(239,68,68,0.45);color:#fca5a5;font-weight:700;cursor:pointer;">تسجيل الخروج</button>`
          : `<a href="auth.html" style="display:block;text-align:center;padding:10px;border-radius:12px;background:linear-gradient(135deg,#f5c542,#d97706);color:#090514;font-weight:800;text-decoration:none;">تسجيل الدخول / إنشاء حساب</a>`
        }
      </div>
    `;

    document.body.appendChild(backdrop);
    document.body.appendChild(sidebar);

    const openMenu = () => {
      sidebar.style.right = "0";
      backdrop.style.display = "block";
    };
    const closeMenu = () => {
      sidebar.style.right = "-290px";
      backdrop.style.display = "none";
    };

    document.getElementById("menuToggleBtn")?.addEventListener("click", openMenu);
    document.getElementById("closeSidebarBtn")?.addEventListener("click", closeMenu);
    backdrop.addEventListener("click", closeMenu);

    document.getElementById("sidebarLogoutBtn")?.addEventListener("click", () => {
      setCurrentUser(null);
      window.location.href = "auth.html";
    });

    document.getElementById("downloadApkLink")?.addEventListener("click", async e => {
      e.preventDefault();
      const cfg = await ghGet("data/app_config.json", {});
      if (cfg && cfg.apkUrl) {
        window.open(cfg.apkUrl, "_blank");
      } else {
        alert("ملف التطبيق قيد التحديث من قبل المطور حالياً.");
      }
    });
  }

  const audioBtn = document.getElementById("audioToggleBtn");
  if (audioBtn) {
    const syncAudioIcon = () => {
      audioBtn.textContent = audio.paused ? "🔇" : "🔊";
    };
    syncAudioIcon();
    audioBtn.addEventListener("click", () => {
      if (audio.paused) {
        audio.play().then(() => {
          sessionStorage.setItem("elite_audio_playing", "true");
          syncAudioIcon();
        }).catch(() => {});
      } else {
        audio.pause();
        sessionStorage.setItem("elite_audio_playing", "false");
        syncAudioIcon();
      }
    });
  }
}

window.STORAGE_REPO = STORAGE_REPO;
window.FIREBASE_DB_URL = FIREBASE_DB_URL;
window.TELEGRAM_BOT_TOKEN = TELEGRAM_BOT_TOKEN;
window.DEVELOPER_PHONE = DEVELOPER_PHONE;
window.DEVELOPER_PASS = DEVELOPER_PASS;
window.RANKS_HIERARCHY = RANKS_HIERARCHY;
window.GUILD_RANKS = GUILD_RANKS;
window.getCachedToken = getCachedToken;
window.syncGithubTokenFromFirebase = syncGithubTokenFromFirebase;
window.saveGithubTokenToFirebase = saveGithubTokenToFirebase;
window.ghGet = ghGet;
window.ghSet = ghSet;
window.uploadToGitHubStorage = uploadToGitHubStorage;
window.clearEntireStorageSpace = clearEntireStorageSpace;
window.getCurrentUser = getCurrentUser;
window.setCurrentUser = setCurrentUser;
window.isDeveloper = isDeveloper;
window.isEmperorOrVice = isEmperorOrVice;
window.getRankIndex = getRankIndex;
window.hasRankOrHigher = hasRankOrHigher;
window.isRankedMember = isRankedMember;
window.applyThemeMode = applyThemeMode;
window.formatPresenceText = formatPresenceText;
window.fleurSVG = fleurSVG;
window.neonIcon = neonIcon;
window.escapeHTML = escapeHTML;
window.linkifyText = linkifyText;
window.buildLinkPreviewHTML = buildLinkPreviewHTML;
window.renderDesignMediaHTML = renderDesignMediaHTML;
window.initLayout = initLayout;

document.addEventListener("DOMContentLoaded", () => {
  if (!document.querySelector(".topbar")) {
    const page = (window.location.pathname.split("/").pop() || "index.html").replace(".html", "");
    initLayout(page);
  }
});
