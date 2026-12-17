// ELITE EMPIRE - Core GitHub Storage, Firebase Token Sync, Classic Neon Icons & Audio Continuity
const GH_OWNER = "zenon90";
const GH_REPO = "elite.N";
const GH_BRANCH = "main";
const FB_RTDB_URL = "https://elite-20b16-default-rtdb.firebaseio.com";

export const RANK_HIERARCHY = [
  "اللورد",
  "نواب اللورد",
  "بالاتينا",
  "نائب بالاتينا",
  "الماركيز",
  "نواب الماركيز",
  "المارشال",
  "المستشار",
  "نواب المستشار",
  "الچيروسي",
  "نواب الچيروسي",
  "الملك",
  "نواب الملك",
  "الدوق",
  "نواب الدوق",
  "الأدميرال",
  "نواب الأدميرال",
  "عميد",
  "تشيبوكاي",
  "ملازم",
  "حامل بيرق",
  "حامل راية",
  "متدرب"
];

export function hasRankOrAbove(userRank, minRank) {
  const userIdx = RANK_HIERARCHY.indexOf(userRank);
  const minIdx = RANK_HIERARCHY.indexOf(minRank);
  if (userIdx === -1) return false;
  return userIdx <= minIdx;
}

export function isDeveloperUser(user) {
  if (!user) return false;
  return user.role === "developer" || String(user.phone) === "201117092028";
}

export function getCurrentUser() {
  try {
    return JSON.parse(localStorage.getItem("elite_user")) || null;
  } catch {
    return null;
  }
}

export function setCurrentUser(userObj) {
  if (!userObj) {
    localStorage.removeItem("elite_user");
  } else {
    localStorage.setItem("elite_user", JSON.stringify(userObj));
  }
}

// Firebase Cloud Sync for GitHub Token (with resilient local fallback if RTDB rules are locked)
export async function syncGitHubTokenFromCloud() {
  try {
    const res = await fetch(`${FB_RTDB_URL}/config/githubToken.json?t=${Date.now()}`);
    if (res.ok) {
      const token = await res.json();
      if (token && typeof token === "string" && token.trim().length > 10) {
        localStorage.setItem("elite_gh_token", token.trim());
        return token.trim();
      }
    }
  } catch {}
  return localStorage.getItem("elite_gh_token") || "";
}

export async function saveGitHubTokenToCloud(token) {
  const clean = String(token || "").trim();
  if (!clean) throw new Error("يرجى إدخال مفتاح GitHub صحيح.");
  localStorage.setItem("elite_gh_token", clean);
  try {
    const res = await fetch(`${FB_RTDB_URL}/config/githubToken.json`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(clean)
    });
    if (!res.ok) {
      return { savedCloud: false, reason: "تم الحفظ محلياً (يرجى تفعيل قواعد الكتابة في Firebase لمزامنته لجميع الزوار)." };
    }
    return { savedCloud: true };
  } catch {
    return { savedCloud: false, reason: "تم الحفظ في المتصفح الحالي." };
  }
}

export async function deleteGitHubTokenFromCloud() {
  localStorage.removeItem("elite_gh_token");
  try {
    await fetch(`${FB_RTDB_URL}/config/githubToken.json`, { method: "DELETE" });
  } catch {}
}

export function getStoredGhToken() {
  return localStorage.getItem("elite_gh_token") || "";
}

// Extract YouTube ID (Supports youtube.com/shorts/ID, watch?v=ID, youtu.be/ID)
export function extractYouTubeId(url) {
  if (!url) return null;
  const s = String(url).trim();
  const patterns = [
    /youtube\.com\/shorts\/([a-zA-Z0-9_-]{11})/i,
    /youtube\.com\/watch\?v=([a-zA-Z0-9_-]{11})/i,
    /youtu\.be\/([a-zA-Z0-9_-]{11})/i,
    /youtube\.com\/embed\/([a-zA-Z0-9_-]{11})/i
  ];
  for (const p of patterns) {
    const m = s.match(p);
    if (m && m[1]) return m[1];
  }
  return null;
}

export function renderDesignMediaHTML(videoUrl, fallbackAvatar = "") {
  if (videoUrl) {
    const ytId = extractYouTubeId(videoUrl);
    if (ytId) {
      return `<div style="position:relative; width:100%; padding-top:145%; max-height:380px; border-radius:12px; overflow:hidden; background:#000; border:1px solid var(--gold-main);">
        <iframe src="https://www.youtube.com/embed/${ytId}?autoplay=1&loop=1&playlist=${ytId}&rel=0"
          style="position:absolute; inset:0; width:100%; height:100%; border:0;"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowfullscreen></iframe>
      </div>`;
    }
    return `<video src="${videoUrl}" controls autoplay loop playsinline preload="metadata" style="width:100%; border-radius:12px; max-height:320px; background:#000; border:1px solid var(--gold-main);"></video>`;
  }
  if (fallbackAvatar) {
    return `<img src="${fallbackAvatar}" style="width:100%; border-radius:12px; max-height:260px; object-fit:cover; border:1px solid var(--gold-main);">`;
  }
  return "";
}

// Classic Drawn Neon SVG Icons & Fleur-de-lis Emblem
export function fleurSVG(cls = "fleur-emblem") {
  return `<svg class="${cls}" viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg">
    <path d="M32 6 C27 16, 25 26, 29 36 L35 36 C39 26, 37 16, 32 6 Z"/>
    <path d="M27 36 C19 26, 9 27, 10 37 C11 43, 18 44, 24 40 L27 36 Z"/>
    <path d="M37 36 C45 26, 55 27, 54 37 C53 43, 46 44, 40 40 L37 36 Z"/>
    <rect x="20" y="38" width="24" height="4" rx="2"/>
    <path d="M28 42 L25 56 L32 52 L39 56 L36 42 Z"/>
  </svg>`;
}

export function neonIcon(name, cls = "neon-icon") {
  const icons = {
    home: `<path d="M3 10.5L12 3l9 7.5"/><path d="M5 9.5V20h14V9.5"/><path d="M9.5 20v-6h5v6"/>`,
    crown: `<path d="M3 18h18l-1.5-10-4.5 4-3-6-3 6-4.5-4L3 18z"/><path d="M4 21h16"/>`,
    shield: `<path d="M12 3l7 3v6c0 5-3.5 8.5-7 9-3.5-.5-7-4-7-9V6l7-3z"/><path d="M9 12l2 2 4-4"/>`,
    news: `<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/>`,
    admin: `<path d="M12 2l3 6 6.5.9-4.7 4.6 1.1 6.5L12 17l-5.9 3 1.1-6.5L2.5 8.9 9 8l3-6z"/>`,
    chat: `<path d="M4 5h16a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H8l-4 3V7a2 2 0 0 1 2-2z"/><path d="M8 10h8M8 14h5"/>`,
    settings: `<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h.09a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v.09a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>`,
    forms: `<path d="M7 3h10a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z"/><path d="M9 8h6M9 12h6M9 16h4"/>`,
    rules: `<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>`,
    bank: `<path d="M3 10l9-6 9 6"/><path d="M5 10v8M9 10v8M15 10v8M19 10v8"/><path d="M3 20h18"/>`,
    empire: `<path d="M12 2L4 7v10l8 5 8-5V7l-8-5z"/><circle cx="12" cy="12" r="3"/>`,
    dev: `<polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/>`,
    bot: `<rect x="4" y="7" width="16" height="12" rx="3"/><path d="M12 3v4"/><circle cx="9" cy="13" r="1.2"/><circle cx="15" cy="13" r="1.2"/><path d="M9 16h6"/>`,
    apk: `<path d="M12 3v12"/><polyline points="7 10 12 15 17 10"/><path d="M5 20h14"/>`,
    logout: `<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/>`,
    login: `<path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"/><polyline points="10 17 15 12 10 7"/><line x1="15" y1="12" x2="3" y2="12"/>`,
    headphones: `<path d="M3 18v-6a9 9 0 0 1 18 0v6"/><path d="M21 19a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3zM3 19a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2H3z"/>`,
    menu: `<line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/>`,
    trash: `<polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6M14 11v6"/>`,
    user: `<circle cx="12" cy="8" r="4"/><path d="M4 20c1.5-4 5-6 8-6s6.5 2 8 6"/>`
  };
  return `<svg class="${cls}" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">${icons[name] || icons.crown}</svg>`;
}

export function infinityLoaderHTML(label = "") {
  return `<div class="infinity-loader-wrap">
    <div class="infinity-loader" aria-label="جاري التحميل">
      <span class="orb orb-gold"></span>
      <span class="orb orb-purple"></span>
    </div>
    ${label ? `<div style="margin-top:10px; font-size:13px; color:var(--text-muted);">${label}</div>` : ""}
  </div>`;
}

// GitHub Storage Engine (zenon90/elite.N)
const memCache = new Map();
const shaCache = new Map();
const CACHE_TTL = 3500;

function encodeBase64UTF8(str) {
  const bytes = new TextEncoder().encode(str);
  let bin = "";
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin);
}

function decodeBase64UTF8(b64) {
  const bin = atob(b64.replace(/\s/g, ""));
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new TextDecoder().decode(bytes);
}

export async function ghGet(path, forceFresh = false) {
  const cleanPath = `db/${path.replace(/^\/+|\/+$/g, "")}.json`;
  const cached = memCache.get(cleanPath);
  if (!forceFresh && cached && Date.now() - cached.time < CACHE_TTL) {
    return cached.data;
  }

  let token = getStoredGhToken();
  if (!token) token = await syncGitHubTokenFromCloud();

  const headers = { Accept: "application/vnd.github+json" };
  if (token) headers.Authorization = `Bearer ${token}`;

  try {
    const res = await fetch(`https://api.github.com/repos/${GH_OWNER}/${GH_REPO}/contents/${cleanPath}?ref=${GH_BRANCH}&t=${Date.now()}`, { headers });
    if (res.status === 404) {
      memCache.set(cleanPath, { data: null, time: Date.now() });
      return null;
    }
    if (!res.ok) {
      const localFallback = localStorage.getItem(`elite_cache_${cleanPath}`);
      return localFallback ? JSON.parse(localFallback) : null;
    }
    const json = await res.json();
    if (json.sha) shaCache.set(cleanPath, json.sha);
    const parsed = json.content ? JSON.parse(decodeBase64UTF8(json.content)) : null;
    memCache.set(cleanPath, { data: parsed, time: Date.now() });
    localStorage.setItem(`elite_cache_${cleanPath}`, JSON.stringify(parsed));
    return parsed;
  } catch {
    const localFallback = localStorage.getItem(`elite_cache_${cleanPath}`);
    return localFallback ? JSON.parse(localFallback) : null;
  }
}

export async function ghSet(path, data) {
  const cleanPath = `db/${path.replace(/^\/+|\/+$/g, "")}.json`;
  memCache.set(cleanPath, { data, time: Date.now() });
  localStorage.setItem(`elite_cache_${cleanPath}`, JSON.stringify(data));

  let token = getStoredGhToken();
  if (!token) token = await syncGitHubTokenFromCloud();
  if (!token) throw new Error("يرجى إدخال مفتاح GitHub وتفعيله في لوحة تحكم المطور أولاً.");

  const headers = {
    Accept: "application/vnd.github+json",
    Authorization: `Bearer ${token}`,
    "Content-Type": "application/json"
  };

  let sha = shaCache.get(cleanPath);
  if (!sha) {
    const check = await fetch(`https://api.github.com/repos/${GH_OWNER}/${GH_REPO}/contents/${cleanPath}?ref=${GH_BRANCH}&t=${Date.now()}`, { headers });
    if (check.ok) {
      const info = await check.json();
      sha = info.sha;
    }
  }

  const body = {
    message: `Update ${cleanPath}`,
    content: encodeBase64UTF8(JSON.stringify(data, null, 2)),
    branch: GH_BRANCH
  };
  if (sha) body.sha = sha;

  let putRes = await fetch(`https://api.github.com/repos/${GH_OWNER}/${GH_REPO}/contents/${cleanPath}`, {
    method: "PUT",
    headers,
    body: JSON.stringify(body)
  });

  if (putRes.status === 409) {
    const recheck = await fetch(`https://api.github.com/repos/${GH_OWNER}/${GH_REPO}/contents/${cleanPath}?ref=${GH_BRANCH}&t=${Date.now()}`, { headers });
    if (recheck.ok) {
      const info = await recheck.json();
      body.sha = info.sha;
      putRes = await fetch(`https://api.github.com/repos/${GH_OWNER}/${GH_REPO}/contents/${cleanPath}`, {
        method: "PUT",
        headers,
        body: JSON.stringify(body)
      });
    }
  }

  if (!putRes.ok) {
    const errJson = await putRes.json().catch(() => ({}));
    throw new Error(errJson.message || `خطأ في الحفظ (${putRes.status})`);
  }

  const resJson = await putRes.json();
  if (resJson.content?.sha) shaCache.set(cleanPath, resJson.content.sha);
  return data;
}

export async function uploadMediaToGitHub(file, folder = "general") {
  let token = getStoredGhToken();
  if (!token) token = await syncGitHubTokenFromCloud();
  if (!token) throw new Error("يرجى إدخال مفتاح GitHub وتفعيله في لوحة تحكم المطور أولاً.");

  const ext = (file.name.split(".").pop() || "bin").toLowerCase();
  const safeName = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const fullPath = `media/${folder}/${safeName}`;

  const base64Content = await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(",")[1]);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });

  const res = await fetch(`https://api.github.com/repos/${GH_OWNER}/${GH_REPO}/contents/${fullPath}`, {
    method: "PUT",
    headers: {
      Accept: "application/vnd.github+json",
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      message: `Upload ${fullPath}`,
      content: base64Content,
      branch: GH_BRANCH
    })
  });

  if (!res.ok) {
    const errJson = await res.json().catch(() => ({}));
    throw new Error(errJson.message || `فشل رفع الملف (${res.status})`);
  }
  return `https://cdn.jsdelivr.net/gh/${GH_OWNER}/${GH_REPO}@${GH_BRANCH}/${fullPath}`;
}

export async function clearEntireStorageSpace() {
  let token = getStoredGhToken();
  if (!token) token = await syncGitHubTokenFromCloud();
  if (token) {
    const headers = {
      Accept: "application/vnd.github+json",
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json"
    };
    const treeRes = await fetch(`https://api.github.com/repos/${GH_OWNER}/${GH_REPO}/git/trees/${GH_BRANCH}?recursive=1`, { headers });
    if (treeRes.ok) {
      const treeData = await treeRes.json();
      const files = (treeData.tree || []).filter(item => item.type === "blob" && (item.path.startsWith("db/") || item.path.startsWith("media/")));
      for (const file of files) {
        await fetch(`https://api.github.com/repos/${GH_OWNER}/${GH_REPO}/contents/${file.path}`, {
          method: "DELETE",
          headers,
          body: JSON.stringify({
            message: `Clear storage ${file.path}`,
            sha: file.sha,
            branch: GH_BRANCH
          })
        });
      }
    }
  }
  memCache.clear();
  shaCache.clear();
  const keysToRemove = [];
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    if (k && k.startsWith("elite_cache_")) keysToRemove.push(k);
  }
  keysToRemove.forEach(k => localStorage.removeItem(k));
}

// WhatsApp-Style Link Preview Generator
const previewCache = new Map();

export function extractFirstUrl(text) {
  if (!text) return null;
  const match = String(text).match(/https?:\/\/[^\s<>"']+/i);
  return match ? match[0] : null;
}

export async function buildLinkPreviewHTML(text) {
  const url = extractFirstUrl(text);
  if (!url) return "";

  let meta = previewCache.get(url);
  if (!meta) {
    try {
      const res = await fetch(`https://api.microlink.io/?url=${encodeURIComponent(url)}`);
      if (res.ok) {
        const json = await res.json();
        if (json.status === "success" && json.data) {
          meta = {
            title: json.data.title || new URL(url).hostname,
            description: json.data.description || url,
            image: json.data.image?.url || json.data.logo?.url || "",
            domain: new URL(url).hostname
          };
        }
      }
    } catch {}
    if (!meta) {
      try {
        const u = new URL(url);
        meta = { title: u.hostname, description: url, image: "", domain: u.hostname };
      } catch {
        return "";
      }
    }
    previewCache.set(url, meta);
  }

  return `<a href="${url}" target="_blank" rel="noopener" class="link-preview-card">
    ${meta.image ? `<img src="${meta.image}" class="link-preview-img" alt="preview" loading="lazy">` : ""}
    <div class="link-preview-body">
      <div class="link-preview-domain">${meta.domain}</div>
      <div class="link-preview-title">${meta.title}</div>
      <div class="link-preview-desc">${meta.description}</div>
    </div>
  </a>`;
}

// Presence System
export function formatPresenceText(userObj, viewerIsPrivileged = false) {
  if (!userObj) return "";
  if (userObj.hidePresence && !viewerIsPrivileged) return "";
  const lastSeen = Number(userObj.lastSeen || 0);
  if (!lastSeen) return "غير متصل";
  if (Date.now() - lastSeen <= 45000) return "متصل الآن";
  const d = new Date(lastSeen);
  const timeStr = d.toLocaleTimeString("ar-EG", { hour: "2-digit", minute: "2-digit" });
  const dateStr = d.toLocaleDateString("ar-EG", { month: "short", day: "numeric" });
  return `آخر ظهور ${dateStr} الساعة ${timeStr}`;
}

function startPresenceHeartbeat() {
  const user = getCurrentUser();
  if (!user || !user.phone) return;
  const beat = async () => {
    try {
      const users = (await ghGet("users")) || {};
      if (users[user.phone]) {
        users[user.phone].lastSeen = Date.now();
        await ghSet("users", users);
      }
    } catch {}
  };
  beat();
  setInterval(beat, 30000);
}

// Permanent Dark Mode Enforcement
export function applyThemeMode() {
  document.body.classList.remove("light-mode");
  localStorage.setItem("elite_theme_mode", "dark");
}

function applyFavicon() {
  let link = document.querySelector("link[rel~='icon']");
  if (!link) {
    link = document.createElement("link");
    link.rel = "icon";
    document.head.appendChild(link);
  }
  const svgIcon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="16" fill="#090512"/><path d="M32 6 C27 16, 25 26, 29 36 L35 36 C39 26, 37 16, 32 6 Z M27 36 C19 26, 9 27, 10 37 C11 43, 18 44, 24 40 Z M37 36 C45 26, 55 27, 54 37 C53 43, 46 44, 40 40 Z M20 38 H44 V42 H20 Z M28 42 L25 56 L32 52 L39 56 L36 42 Z" fill="#ffd700"/></svg>`;
  link.href = `data:image/svg+xml,${encodeURIComponent(svgIcon)}`;
}

function initFloatingAudio() {
  const audio = new Audio("audio.mp3");
  audio.loop = true;
  const savedTime = parseFloat(sessionStorage.getItem("elite_audio_time") || "0");
  const isPaused = localStorage.getItem("elite_audio_paused") === "true";
  if (savedTime > 0) audio.currentTime = savedTime;

  const btn = document.createElement("button");
  btn.className = "floating-audio-btn";
  btn.title = "تشغيل / إيقاف الموسيقى";
  btn.innerHTML = neonIcon("headphones", "neon-icon");
  document.body.appendChild(btn);

  const updateState = () => {
    if (!audio.paused) {
      btn.classList.add("playing");
      btn.style.opacity = "1";
    } else {
      btn.classList.remove("playing");
      btn.style.opacity = "0.65";
    }
  };

  if (!isPaused) {
    audio.play().then(updateState).catch(() => {
      const unlock = () => {
        if (localStorage.getItem("elite_audio_paused") !== "true") {
          audio.play().then(updateState).catch(() => {});
        }
        document.removeEventListener("click", unlock);
      };
      document.addEventListener("click", unlock, { once: true });
    });
  }

  btn.addEventListener("click", (e) => {
    e.stopPropagation();
    if (audio.paused) {
      localStorage.setItem("elite_audio_paused", "false");
      audio.play().then(updateState).catch(() => {});
    } else {
      localStorage.setItem("elite_audio_paused", "true");
      audio.pause();
      updateState();
    }
  });

  window.addEventListener("beforeunload", () => {
    sessionStorage.setItem("elite_audio_time", String(audio.currentTime || 0));
  });
}

export function initLayout(activePage = "") {
  applyThemeMode();
  applyFavicon();
  syncGitHubTokenFromCloud();

  const user = getCurrentUser();
  const isDev = isDeveloperUser(user);
  const isEmpireLeader = user && (isDev || user.isEmperor || user.isViceEmperor);
  const isRanked = user && user.rank && RANK_HIERARCHY.includes(user.rank);
  const isBannerOrAbove = isDev || isEmpireLeader || (user && hasRankOrAbove(user.rank, "حامل بيرق"));

  const topbarHTML = `
    <header class="topbar">
      <button class="menu-btn" id="openSidebarBtn" aria-label="القائمة">${neonIcon("menu", "neon-icon")}</button>
      <a href="index.html" class="brand-center">
        ${fleurSVG("fleur-emblem")}
        <span>ELITE</span>
        ${fleurSVG("fleur-emblem")}
      </a>
      <a href="${user ? "profile.html" : "auth.html"}" class="profile-avatar-btn" title="الملف الشخصي">
        ${user && user.avatar ? `<img src="${user.avatar}" alt="avatar">` : fleurSVG("fleur-emblem")}
      </a>
    </header>
    <div class="sidebar-overlay" id="sidebarOverlay"></div>
    <aside class="sidebar" id="sidebarDrawer">
      <div class="sidebar-header">
        ${fleurSVG("fleur-emblem")}
        <span>قائمة ELITE</span>
        ${fleurSVG("fleur-emblem")}
      </div>
      <a href="index.html" class="nav-item ${activePage === "index" ? "active" : ""}">
        <span class="nav-item-label">${neonIcon("home")} الشاشة الرئيسية</span>
      </a>
      <a href="ranks.html" class="nav-item ${activePage === "ranks" ? "active" : ""}">
        <span class="nav-item-label">${neonIcon("crown")} الرتب</span>
      </a>
      <a href="guilds.html" class="nav-item ${activePage === "guilds" ? "active" : ""}">
        <span class="nav-item-label">${neonIcon("shield")} النقابات</span>
      </a>
      <a href="news.html" class="nav-item ${activePage === "news" ? "active" : ""}">
        <span class="nav-item-label">${neonIcon("news")} الصحيفة</span>
        <span class="unread-badge hidden" id="navNewsBadge">0</span>
      </a>
      ${isBannerOrAbove ? `<a href="admin.html" class="nav-item ${activePage === "admin" ? "active" : ""}">
        <span class="nav-item-label">${neonIcon("admin")} الأدمن</span>
        <span class="unread-badge hidden" id="navAdminBadge">0</span>
      </a>` : ""}
      <a href="chats.html" class="nav-item ${activePage === "chats" ? "active" : ""}">
        <span class="nav-item-label">${neonIcon("chat")} المحادثات</span>
        <span class="unread-badge hidden" id="navChatsBadge">0</span>
      </a>
      <a href="settings.html" class="nav-item ${activePage === "settings" ? "active" : ""}">
        <span class="nav-item-label">${neonIcon("settings")} الإعدادات</span>
      </a>
      ${(isRanked || isDev || isEmpireLeader) ? `<a href="forms.html" class="nav-item ${activePage === "forms" ? "active" : ""}">
        <span class="nav-item-label">${neonIcon("forms")} الإستمارات</span>
      </a>` : ""}
      <a href="rules.html" class="nav-item ${activePage === "rules" ? "active" : ""}">
        <span class="nav-item-label">${neonIcon("rules")} القوانين</span>
      </a>
      <a href="bank.html" class="nav-item ${activePage === "bank" ? "active" : ""}">
        <span class="nav-item-label">${neonIcon("bank")} البنك</span>
      </a>
      ${isEmpireLeader ? `<a href="empire-panel.html" class="nav-item ${activePage === "empire-panel" ? "active" : ""}">
        <span class="nav-item-label">${neonIcon("empire")} لوحة تحكم الإمبراطورية</span>
      </a>` : ""}
      ${isDev ? `<a href="dev-panel.html" class="nav-item ${activePage === "dev-panel" ? "active" : ""}">
        <span class="nav-item-label">${neonIcon("dev")} لوحة تحكم المطور</span>
      </a>` : ""}
      ${isDev ? `<a href="bot-panel.html" class="nav-item ${activePage === "bot-panel" ? "active" : ""}">
        <span class="nav-item-label">${neonIcon("bot")} لوحة تحكم البوت</span>
      </a>` : ""}
      <a href="#" id="downloadApkBtn" class="nav-item">
        <span class="nav-item-label">${neonIcon("apk")} تحميل التطبيق (APK)</span>
      </a>
      ${user ? `<a href="#" id="logoutBtn" class="nav-item" style="color:#ff6b6b;">
        <span class="nav-item-label">${neonIcon("logout")} تسجيل الخروج</span>
      </a>` : `<a href="auth.html" class="nav-item">
        <span class="nav-item-label">${neonIcon("login")} تسجيل الدخول</span>
      </a>`}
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

  document.body.insertAdjacentHTML("afterbegin", topbarHTML);
  document.body.insertAdjacentHTML("beforeend", footerHTML);

  const openBtn = document.getElementById("openSidebarBtn");
  const overlay = document.getElementById("sidebarOverlay");
  const drawer = document.getElementById("sidebarDrawer");

  openBtn?.addEventListener("click", () => {
    drawer.classList.add("open");
    overlay.classList.add("active");
  });

  overlay?.addEventListener("click", () => {
    drawer.classList.remove("open");
    overlay.classList.remove("active");
  });

  document.getElementById("logoutBtn")?.addEventListener("click", (e) => {
    e.preventDefault();
    localStorage.removeItem("elite_user");
    window.location.href = "auth.html";
  });

  document.getElementById("downloadApkBtn")?.addEventListener("click", async (e) => {
    e.preventDefault();
    const apkData = await ghGet("settings/apkFile");
    if (apkData && apkData.url) {
      const a = document.createElement("a");
      a.href = apkData.url;
      a.download = apkData.name || "ELITE_EMPIRE.apk";
      a.target = "_blank";
      a.click();
    } else {
      alert("لم يتم رفع ملف التطبيق APK بعد من قبل المطور.");
    }
  });

  initFloatingAudio();
  startPresenceHeartbeat();
  updateUnreadBadges();
}

export async function updateUnreadBadges() {
  const user = getCurrentUser();
  if (!user) return;
  try {
    const chats = (await ghGet("chats")) || {};
    let unreadMsgs = 0;
    for (const roomId of Object.keys(chats)) {
      if (!roomId.includes(user.phone)) continue;
      const msgs = chats[roomId]?.messages || {};
      for (const m of Object.values(msgs)) {
        if (m.senderPhone !== user.phone && !m.read) unreadMsgs++;
      }
    }
    [document.getElementById("navChatsBadge"), document.getElementById("homeChatsBadge")].forEach(el => {
      if (!el) return;
      if (unreadMsgs > 0) {
        el.textContent = String(unreadMsgs);
        el.classList.remove("hidden");
      } else {
        el.classList.add("hidden");
      }
    });
  } catch {}
}
