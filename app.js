const CONFIG = {
  owner: "zenon90",
  siteRepo: "elite",
  storageRepo: "elite.storage",
  branch: "main",
  firebaseDbUrl: "https://elite-20b16-default-rtdb.firebaseio.com",
  devPhone: "201117092028",
  devPass: "zenon909",
  telegramBotToken: "9068631897:AAFRSKxOZZS29lquSD9ACfzqaG4ZXNklIcc",
  telegramBotUser: "ELITE_EMPIRE_90_BOT",
  cacheVersion: "elite-v14"
};

const RANK_ORDER = [
  "إمبراطور",
  "نائب الإمبراطور",
  "وزير",
  "قائد أعلى",
  "مستشار",
  "حاكم",
  "مارشال",
  "جنرال",
  "لواء",
  "عميد",
  "عقيد",
  "مقدم",
  "رائد",
  "نقيب",
  "ملازم أول",
  "ملازم",
  "حامل بيرق",
  "فارس",
  "مقاتل",
  "عضو",
  "متدرب"
];

const RANK_GROUPS = [
  {
    id: "supreme",
    title: "الرتب العليا",
    subtitle: "قادة وأركان مملكة إيليت العليا",
    ranks: ["إمبراطور", "نائب الإمبراطور", "وزير", "قائد أعلى", "مستشار"]
  },
  {
    id: "gerousia",
    title: "الرتب الچيروسية",
    subtitle: "مجلس الشيوخ والقيادة الميدانية",
    ranks: ["حاكم", "مارشال", "جنرال", "لواء", "عميد"]
  },
  {
    id: "royal",
    title: "الرتب الملكية",
    subtitle: "نخبة الضباط وحراس المملكة",
    ranks: ["عقيد", "مقدم", "رائد", "نقيب", "ملازم أول", "ملازم"]
  },
  {
    id: "ducal",
    title: "الرتب الدوقية",
    subtitle: "فرسان ومقاتلو الصفوف الأمامية",
    ranks: ["حامل بيرق", "فارس", "مقاتل", "عضو", "متدرب"]
  }
];

const DEFAULT_GUILDS = [
  { id: "vanguard", name: "نقابة الطليعة", icon: "shield", desc: "خط الدفاع الأول وحماة حدود المملكة" },
  { id: "shadow", name: "نقابة الظلال", icon: "eye", desc: "الاستطلاع والمهام السرية الخاصة" },
  { id: "phoenix", name: "نقابة العنقاء", icon: "flame", desc: "نخبة الهجوم والعمليات الكبرى" },
  { id: "guardians", name: "نقابة الحراس", icon: "crown", desc: "حرس القصر الملكي والنظام العام" },
  { id: "scholars", name: "نقابة الحكماء", icon: "book", desc: "التخطيط الاستراتيجي والدعم المعرفي" }
];

const STATE = {
  token: localStorage.getItem("elite_gh_token") || "",
  tokenLoaded: false,
  cache: new Map(),
  audio: null,
  presenceTimer: null
};

function generateId(prefix = "id") {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

function escapeHtml(str) {
  if (str === null || str === undefined) return "";
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function escapeAttr(str) {
  return escapeHtml(str).replace(/`/g, "&#96;");
}

function formatTime(ts) {
  if (!ts) return "";
  const d = new Date(Number(ts));
  if (isNaN(d.getTime())) return "";
  return d.toLocaleString("ar-EG", {
    hour: "2-digit",
    minute: "2-digit",
    day: "numeric",
    month: "short"
  });
}

function linkifyText(text) {
  const safe = escapeHtml(text || "");
  return safe.replace(
    /(https?:\/\/[^\s<]+)/g,
    '<a href="$1" target="_blank" rel="noopener noreferrer" class="chat-link">$1</a>'
  );
}

function buildLinkPreviewHTML(text) {
  if (!text) return "";
  const match = String(text).match(/https?:\/\/[^\s<]+/);
  if (!match) return "";
  const url = match[0];
  try {
    const u = new URL(url);
    const domain = u.hostname.replace(/^www\./, "");
    const pathName = decodeURIComponent(u.pathname).replace(/^\/|\/$/g, "") || domain;
    const isYt = domain.includes("youtube.com") || domain.includes("youtu.be");
    let thumb = "";
    if (isYt) {
      const vidMatch = url.match(/(?:shorts\/|v=|youtu\.be\/)([a-zA-Z0-9_-]{6,})/);
      if (vidMatch) {
        thumb = `https://i.ytimg.com/vi/${vidMatch[1]}/hqdefault.jpg`;
      }
    }
    return `
      <a href="${escapeAttr(url)}" target="_blank" rel="noopener noreferrer" class="wa-link-preview">
        ${thumb ? `<img src="${escapeAttr(thumb)}" alt="preview" class="wa-preview-thumb" loading="lazy">` : ""}
        <div class="wa-preview-body">
          <div class="wa-preview-domain">${escapeHtml(domain)}</div>
          <div class="wa-preview-title">${escapeHtml(pathName.slice(0, 70))}</div>
          <div class="wa-preview-url">${escapeHtml(url.slice(0, 60))}</div>
        </div>
      </a>
    `;
  } catch (_) {
    return "";
  }
}

function renderDesignMediaHTML(mediaUrl, title = "تصميم") {
  if (!mediaUrl) return "";
  const url = String(mediaUrl).trim();
  const ytMatch = url.match(/(?:youtube\.com\/(?:shorts\/|watch\?v=|embed\/)|youtu\.be\/)([a-zA-Z0-9_-]{6,})/);
  if (ytMatch) {
    const vid = ytMatch[1];
    const embedSrc = `https://www.youtube.com/embed/${vid}?autoplay=1&loop=1&playlist=${vid}&rel=0&modestbranding=1`;
    return `
      <div class="design-media-wrap">
        <iframe src="${escapeAttr(embedSrc)}" title="${escapeAttr(title)}" frameborder="0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen class="design-iframe"></iframe>
      </div>
    `;
  }
  const cdnUrl = toFastCdnUrl(url);
  return `
    <div class="design-media-wrap">
      <video src="${escapeAttr(cdnUrl)}" controls autoplay loop playsinline preload="metadata" class="design-video"></video>
    </div>
  `;
}

function toFastCdnUrl(url) {
  if (!url) return "";
  if (url.startsWith("data:") || url.startsWith("blob:")) return url;
  const rawMatch = url.match(/^https:\/\/raw\.githubusercontent\.com\/([^/]+)\/([^/]+)\/([^/]+)\/(.+)$/);
  if (rawMatch) {
    return `https://cdn.jsdelivr.net/gh/${rawMatch[1]}/${rawMatch[2]}@${rawMatch[3]}/${rawMatch[4]}`;
  }
  return url;
}

function fleurSVG(size = 24, glow = true) {
  const uid = `fg_${Math.random().toString(36).slice(2, 7)}`;
  return `
    <svg width="${size}" height="${size}" viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" style="${glow ? "filter: drop-shadow(0 0 8px rgba(245, 200, 66, 0.85));" : ""}">
      <defs>
        <linearGradient id="${uid}" x1="12" y1="6" x2="52" y2="58" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#FFF3B0"/>
          <stop offset="45%" stop-color="#F5C842"/>
          <stop offset="100%" stop-color="#C88A04"/>
        </linearGradient>
      </defs>
      <path d="M32 5C28.5 12 26 20 27.5 29C28.2 33 29.5 36.5 30 40H34C34.5 36.5 35.8 33 36.5 29C38 20 35.5 12 32 5Z" fill="url(#${uid})"/>
      <path d="M27.5 34C22 25 12 23 8 29C5.5 33 7.5 39 13 40.5C17.5 41.8 22 39.5 25.5 37.5L27.5 34Z" fill="url(#${uid})"/>
      <path d="M36.5 34C42 25 52 23 56 29C58.5 33 56.5 39 51 40.5C46.5 41.8 42 39.5 38.5 37.5L36.5 34Z" fill="url(#${uid})"/>
      <rect x="17" y="40" width="30" height="4.5" rx="2.25" fill="url(#${uid})"/>
      <path d="M27 44.5H37L39.5 56L32 52L24.5 56L27 44.5Z" fill="url(#${uid})"/>
    </svg>
  `;
}

function blackHoleSVG(size = 38) {
  const uid = `bh_${Math.random().toString(36).slice(2, 7)}`;
  return `
    <svg width="${size}" height="${size}" viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" style="filter: drop-shadow(0 0 10px rgba(178, 75, 243, 0.9));">
      <defs>
        <radialGradient id="${uid}_core" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="#05020A"/>
          <stop offset="68%" stop-color="#140626"/>
          <stop offset="88%" stop-color="#B24BF3"/>
          <stop offset="100%" stop-color="#6A0DAD" stop-opacity="0"/>
        </radialGradient>
        <linearGradient id="${uid}_ring" x1="6" y1="20" x2="58" y2="44" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#D580FF"/>
          <stop offset="50%" stop-color="#9D00FF"/>
          <stop offset="100%" stop-color="#F5C842"/>
        </linearGradient>
      </defs>
      <circle cx="32" cy="32" r="22" fill="url(#${uid}_core)"/>
      <ellipse cx="32" cy="32" rx="28" ry="9" transform="rotate(-18 32 32)" stroke="url(#${uid}_ring)" stroke-width="2.6"/>
      <circle cx="32" cy="32" r="11" fill="#040108" stroke="#C77DFF" stroke-width="1.6"/>
    </svg>
  `;
}

function neonIcon(name, color = "#F5C842", size = 28) {
  const stroke = color;
  const glow = `style="filter: drop-shadow(0 0 7px ${color}99);"`;
  const icons = {
    crown: `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${stroke}" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" ${glow}><path d="M3 18h18M4 15l2-9 6 5 6-5 2 9H4z"/></svg>`,
    shield: `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${stroke}" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" ${glow}><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="M9 12l2 2 4-4"/></svg>`,
    news: `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${stroke}" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" ${glow}><rect x="3" y="4" width="18" height="16" rx="2"/><line x1="7" y1="8" x2="17" y2="8"/><line x1="7" y1="12" x2="17" y2="12"/><line x1="7" y1="16" x2="13" y2="16"/></svg>`,
    star: `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${stroke}" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" ${glow}><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>`,
    chat: `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${stroke}" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" ${glow}><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/><line x1="8" y1="9" x2="16" y2="9"/><line x1="8" y1="13" x2="13" y2="13"/></svg>`,
    forms: `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${stroke}" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" ${glow}><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="8" y1="13" x2="16" y2="13"/><line x1="8" y1="17" x2="14" y2="17"/></svg>`,
    rules: `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${stroke}" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" ${glow}><rect x="5" y="3" width="14" height="18" rx="2"/><line x1="9" y1="8" x2="15" y2="8"/><line x1="9" y1="12" x2="15" y2="12"/><line x1="9" y1="16" x2="13" y2="16"/></svg>`,
    bank: `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${stroke}" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" ${glow}><polygon points="12 2 2 7 22 7 12 2"/><line x1="6" y1="10" x2="6" y2="17"/><line x1="10" y1="10" x2="10" y2="17"/><line x1="14" y1="10" x2="14" y2="17"/><line x1="18" y1="10" x2="18" y2="17"/><rect x="3" y="17" width="18" height="3" rx="1"/></svg>`,
    settings: `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${stroke}" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" ${glow}><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.77 1.02 1.42 1.15H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>`,
    bot: `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${stroke}" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" ${glow}><rect x="4" y="8" width="16" height="12" rx="3"/><line x1="12" y1="3" x2="12" y2="8"/><circle cx="12" cy="2" r="1"/><circle cx="9" cy="13" r="1.3"/><circle cx="15" cy="13" r="1.3"/><line x1="9" y1="17" x2="15" y2="17"/></svg>`,
    user: `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${stroke}" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" ${glow}><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>`,
    bell: `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${stroke}" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" ${glow}><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>`,
    heart: `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${stroke}" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" ${glow}><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>`,
    download: `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${stroke}" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" ${glow}><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>`,
    trash: `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${stroke}" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" ${glow}><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>`,
    eye: `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${stroke}" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" ${glow}><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>`,
    flame: `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${stroke}" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" ${glow}><path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"/></svg>`,
    book: `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${stroke}" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" ${glow}><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>`
  };
  return icons[name] || icons.crown;
}

function getCurrentUser() {
  try {
    const raw = localStorage.getItem("elite_current_user");
    return raw ? JSON.parse(raw) : null;
  } catch (_) {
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

function getEffectiveRole(user = getCurrentUser()) {
  if (!user) return "visitor";
  if (user.phone === CONFIG.devPhone || user.role === "developer") return "developer";
  return user.rank || user.role || "عضو";
}

function showToast(msg, type = "info") {
  let box = document.getElementById("elite-toast");
  if (!box) {
    box = document.createElement("div");
    box.id = "elite-toast";
    box.className = "elite-toast";
    document.body.appendChild(box);
  }
  box.textContent = msg;
  box.dataset.type = type;
  box.classList.add("show");
  clearTimeout(box._t);
  box._t = setTimeout(() => box.classList.remove("show"), 3200);
}

function showConfirm(message) {
  return new Promise((resolve) => {
    const backdrop = document.createElement("div");
    backdrop.className = "modal-backdrop";
    backdrop.innerHTML = `
      <div class="modal-card" style="max-width: 380px; text-align: center;">
        <div style="margin-bottom: 12px;">${fleurSVG(36)}</div>
        <p style="color: #fff; font-size: 1rem; line-height: 1.6; margin-bottom: 20px;">${escapeHtml(message)}</p>
        <div style="display: flex; gap: 10px; justify-content: center;">
          <button type="button" class="btn-gold" id="cf-yes" style="flex:1;">تأكيد</button>
          <button type="button" class="btn-ghost" id="cf-no" style="flex:1;">إلغاء</button>
        </div>
      </div>
    `;
    document.body.appendChild(backdrop);
    backdrop.querySelector("#cf-yes").onclick = () => {
      backdrop.remove();
      resolve(true);
    };
    backdrop.querySelector("#cf-no").onclick = () => {
      backdrop.remove();
      resolve(false);
    };
  });
}

async function fetchGithubTokenFromCloud() {
  if (STATE.token) return STATE.token;
  try {
    const res = await fetch(`${CONFIG.firebaseDbUrl}/config/githubToken.json?t=${Date.now()}`);
    if (res.ok) {
      const val = await res.json();
      if (val && typeof val === "string") {
        STATE.token = val.trim();
        localStorage.setItem("elite_gh_token", STATE.token);
        return STATE.token;
      }
    }
  } catch (_) {}
  return STATE.token || "";
}

async function saveGithubTokenToCloud(token) {
  const clean = String(token || "").trim();
  STATE.token = clean;
  localStorage.setItem("elite_gh_token", clean);
  try {
    await fetch(`${CONFIG.firebaseDbUrl}/config/githubToken.json`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(clean)
    });
  } catch (_) {}
  return true;
}

async function deleteGithubTokenFromCloud() {
  STATE.token = "";
  localStorage.removeItem("elite_gh_token");
  try {
    await fetch(`${CONFIG.firebaseDbUrl}/config/githubToken.json`, {
      method: "DELETE"
    });
  } catch (_) {}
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
  const clean = b64.replace(/\s/g, "");
  const binary = atob(clean);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

async function ghGet(path, fallback = null, bypassCache = false) {
  const cleanPath = path.replace(/^\/+/, "");
  if (!bypassCache && STATE.cache.has(cleanPath)) {
    const entry = STATE.cache.get(cleanPath);
    if (Date.now() - entry.ts < 8000) return JSON.parse(JSON.stringify(entry.data));
  }

  const token = await fetchGithubTokenFromCloud();
  const apiUrl = `https://api.github.com/repos/${CONFIG.owner}/${CONFIG.storageRepo}/contents/${cleanPath}?ref=${CONFIG.branch}&t=${Date.now()}`;
  const headers = { Accept: "application/vnd.github+json" };
  if (token) headers.Authorization = `Bearer ${token}`;

  try {
    const res = await fetch(apiUrl, { headers, cache: "no-store" });
    if (res.status === 404) return fallback;
    if (res.ok) {
      const json = await res.json();
      if (json && json.content) {
        const text = base64ToUtf8(json.content);
        const parsed = JSON.parse(text);
        STATE.cache.set(cleanPath, { data: parsed, sha: json.sha, ts: Date.now() });
        return parsed;
      }
    }
  } catch (_) {}

  try {
    const rawUrl = `https://raw.githubusercontent.com/${CONFIG.owner}/${CONFIG.storageRepo}/${CONFIG.branch}/${cleanPath}?t=${Date.now()}`;
    const rawRes = await fetch(rawUrl, { cache: "no-store" });
    if (rawRes.ok) {
      const parsed = await rawRes.json();
      STATE.cache.set(cleanPath, { data: parsed, sha: null, ts: Date.now() });
      return parsed;
    }
  } catch (_) {}

  return fallback;
}

async function ghSet(path, data, message = "Update data") {
  const cleanPath = path.replace(/^\/+/, "");
  const token = await fetchGithubTokenFromCloud();
  if (!token) {
    throw new Error("لم يتم تفعيل مفتاح التخزين السحابي في لوحة تحكم المطور بعد.");
  }

  const apiUrl = `https://api.github.com/repos/${CONFIG.owner}/${CONFIG.storageRepo}/contents/${cleanPath}`;
  const headers = {
    Accept: "application/vnd.github+json",
    Authorization: `Bearer ${token}`,
    "Content-Type": "application/json"
  };

  for (let attempt = 0; attempt < 3; attempt++) {
    let sha = null;
    try {
      const check = await fetch(`${apiUrl}?ref=${CONFIG.branch}&t=${Date.now()}`, { headers, cache: "no-store" });
      if (check.ok) {
        const existing = await check.json();
        sha = existing.sha || null;
      }
    } catch (_) {}

    const contentB64 = utf8ToBase64(JSON.stringify(data, null, 2));
    const body = {
      message,
      content: contentB64,
      branch: CONFIG.branch
    };
    if (sha) body.sha = sha;

    const putRes = await fetch(apiUrl, {
      method: "PUT",
      headers,
      body: JSON.stringify(body)
    });

    if (putRes.ok) {
      const saved = await putRes.json();
      STATE.cache.set(cleanPath, {
        data: JSON.parse(JSON.stringify(data)),
        sha: saved?.content?.sha || null,
        ts: Date.now()
      });
      return true;
    }

    if (putRes.status === 409 && attempt < 2) {
      await new Promise((r) => setTimeout(r, 350));
      continue;
    }

    let errDetail = `خطأ في التخزين (${putRes.status})`;
    try {
      const errJson = await putRes.json();
      if (errJson && errJson.message) errDetail = errJson.message;
    } catch (_) {}
    throw new Error(errDetail);
  }
  return false;
}

function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(new Error("تعذر قراءة الملف"));
    reader.readAsDataURL(file);
  });
}

function compressImageFile(file, maxWidth = 1080, quality = 0.82) {
  return new Promise((resolve) => {
    if (!file || !file.type.startsWith("image/") || file.type === "image/gif") {
      fileToBase64(file).then(resolve).catch(() => resolve(""));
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
      resolve(canvas.toDataURL("image/jpeg", quality));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      fileToBase64(file).then(resolve).catch(() => resolve(""));
    };
    img.src = url;
  });
}

async function compressVideoIfNeeded(file) {
  return fileToBase64(file);
}

async function uploadToGitHubStorage(fileOrDataUrl, folder = "media", customName = null) {
  const token = await fetchGithubTokenFromCloud();
  if (!token) {
    throw new Error("مفتاح التخزين السحابي غير مفعّل في لوحة المطور.");
  }

  let dataUrl = "";
  let ext = "bin";
  if (typeof fileOrDataUrl === "string") {
    dataUrl = fileOrDataUrl;
    const mimeMatch = dataUrl.match(/^data:([^;]+);base64,/);
    if (mimeMatch) {
      const mime = mimeMatch[1];
      if (mime.includes("jpeg") || mime.includes("jpg")) ext = "jpg";
      else if (mime.includes("png")) ext = "png";
      else if (mime.includes("webp")) ext = "webp";
      else if (mime.includes("mp4")) ext = "mp4";
      else if (mime.includes("webm")) ext = "webm";
      else if (mime.includes("ogg")) ext = "ogg";
      else if (mime.includes("mpeg") || mime.includes("mp3")) ext = "mp3";
    }
  } else if (fileOrDataUrl instanceof File || fileOrDataUrl instanceof Blob) {
    const origName = fileOrDataUrl.name || "";
    if (origName.includes(".")) ext = origName.split(".").pop().toLowerCase();
    dataUrl = fileOrDataUrl.type.startsWith("image/")
      ? await compressImageFile(fileOrDataUrl)
      : await fileToBase64(fileOrDataUrl);
  }

  const base64Content = dataUrl.includes(",") ? dataUrl.split(",")[1] : dataUrl;
  const fileName = customName || `${Date.now()}_${Math.random().toString(36).slice(2, 7)}.${ext}`;
  const fullPath = `${folder.replace(/^\/+|\/+$/g, "")}/${fileName}`;
  const apiUrl = `https://api.github.com/repos/${CONFIG.owner}/${CONFIG.storageRepo}/contents/${fullPath}`;

  const res = await fetch(apiUrl, {
    method: "PUT",
    headers: {
      Accept: "application/vnd.github+json",
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      message: `Upload ${fileName}`,
      content: base64Content,
      branch: CONFIG.branch
    })
  });

  if (!res.ok) {
    let msg = `فشل الرفع (${res.status})`;
    try {
      const j = await res.json();
      if (j && j.message) msg = j.message;
    } catch (_) {}
    throw new Error(msg);
  }

  return `https://cdn.jsdelivr.net/gh/${CONFIG.owner}/${CONFIG.storageRepo}@${CONFIG.branch}/${fullPath}`;
}

async function deleteFromGitHubStorage(fileUrlOrPath) {
  if (!fileUrlOrPath) return false;
  const token = await fetchGithubTokenFromCloud();
  if (!token) return false;

  let cleanPath = fileUrlOrPath;
  const cdnMatch = fileUrlOrPath.match(/cdn\.jsdelivr\.net\/gh\/[^/]+\/[^@]+@[^/]+\/(.+)$/);
  const rawMatch = fileUrlOrPath.match(/raw\.githubusercontent\.com\/[^/]+\/[^/]+\/[^/]+\/(.+)$/);
  if (cdnMatch) cleanPath = cdnMatch[1];
  else if (rawMatch) cleanPath = rawMatch[1];
  cleanPath = cleanPath.split("?")[0].replace(/^\/+/, "");

  const apiUrl = `https://api.github.com/repos/${CONFIG.owner}/${CONFIG.storageRepo}/contents/${cleanPath}`;
  const headers = {
    Accept: "application/vnd.github+json",
    Authorization: `Bearer ${token}`,
    "Content-Type": "application/json"
  };

  try {
    const check = await fetch(`${apiUrl}?ref=${CONFIG.branch}&t=${Date.now()}`, { headers });
    if (!check.ok) return false;
    const info = await check.json();
    if (!info.sha) return false;

    const delRes = await fetch(apiUrl, {
      method: "DELETE",
      headers,
      body: JSON.stringify({
        message: `Delete ${cleanPath}`,
        sha: info.sha,
        branch: CONFIG.branch
      })
    });
    STATE.cache.delete(cleanPath);
    return delRes.ok;
  } catch (_) {
    return false;
  }
}

async function clearEntireStorageSpace() {
  const token = await fetchGithubTokenFromCloud();
  if (!token) throw new Error("مفتاح التخزين السحابي غير مفعّل.");

  const headers = {
    Accept: "application/vnd.github+json",
    Authorization: `Bearer ${token}`,
    "Content-Type": "application/json"
  };

  const treeUrl = `https://api.github.com/repos/${CONFIG.owner}/${CONFIG.storageRepo}/git/trees/${CONFIG.branch}?recursive=1&t=${Date.now()}`;
  const res = await fetch(treeUrl, { headers });
  if (!res.ok) {
    if (res.status === 404 || res.status === 409) {
      STATE.cache.clear();
      return 0;
    }
    throw new Error("تعذر الوصول إلى شجرة ملفات المستودع.");
  }

  const treeData = await res.json();
  const blobs = (treeData.tree || []).filter((item) => item.type === "blob");
  let deletedCount = 0;

  for (const blob of blobs) {
    try {
      const delUrl = `https://api.github.com/repos/${CONFIG.owner}/${CONFIG.storageRepo}/contents/${blob.path}`;
      const dRes = await fetch(delUrl, {
        method: "DELETE",
        headers,
        body: JSON.stringify({
          message: `Clear storage: ${blob.path}`,
          sha: blob.sha,
          branch: CONFIG.branch
        })
      });
      if (dRes.ok) deletedCount++;
    } catch (_) {}
  }

  STATE.cache.clear();
  return deletedCount;
}

function formatPresenceText(user) {
  if (!user) return "غير متصل";
  if (user.hideOnline) return "آخر ظهور مخفي";
  const lastSeen = Number(user.lastSeen || 0);
  if (!lastSeen) return "غير متصل";
  const diff = Date.now() - lastSeen;
  if (diff < 90000) return "متصل الآن";
  const mins = Math.floor(diff / 60000);
  if (mins < 60) return `آخر ظهور منذ ${mins} دقيقة`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `آخر ظهور منذ ${hours} ساعة`;
  const days = Math.floor(hours / 24);
  return `آخر ظهور منذ ${days} يوم`;
}

function startPresenceHeartbeat() {
  if (STATE.presenceTimer) clearInterval(STATE.presenceTimer);
  const beat = async () => {
    const me = getCurrentUser();
    if (!me || !me.phone || me.hideOnline) return;
    try {
      const users = (await ghGet("data/users.json", {})) || {};
      if (users[me.phone]) {
        users[me.phone].lastSeen = Date.now();
        me.lastSeen = users[me.phone].lastSeen;
        setCurrentUser(me);
        await ghSet("data/users.json", users, "Presence heartbeat");
      }
    } catch (_) {}
  };
  beat();
  STATE.presenceTimer = setInterval(beat, 45000);
}

async function createNotification(targetPhone, title, body, link = "") {
  if (!targetPhone) return;
  try {
    const all = (await ghGet("data/notifications.json", {})) || {};
    if (!Array.isArray(all[targetPhone])) all[targetPhone] = [];
    all[targetPhone].unshift({
      id: generateId("notif"),
      title,
      body,
      link,
      read: false,
      createdAt: Date.now()
    });
    all[targetPhone] = all[targetPhone].slice(0, 50);
    await ghSet("data/notifications.json", all, "Add notification");
  } catch (_) {}
}

async function toggleFavorite(item) {
  const me = getCurrentUser();
  if (!me) {
    showToast("سجل الدخول أولاً لإضافة المفضلة");
    return false;
  }
  const favs = (await ghGet("data/favorites.json", {})) || {};
  if (!Array.isArray(favs[me.phone])) favs[me.phone] = [];
  const idx = favs[me.phone].findIndex((x) => x.id === item.id);
  let added = false;
  if (idx >= 0) {
    favs[me.phone].splice(idx, 1);
  } else {
    favs[me.phone].unshift({ ...item, savedAt: Date.now() });
    added = true;
  }
  await ghSet("data/favorites.json", favs, "Toggle favorite");
  showToast(added ? "تمت الإضافة إلى المفضلة" : "تمت الإزالة من المفضلة");
  return added;
}

function enforceDarkModeAlways() {
  document.documentElement.setAttribute("data-theme", "dark");
  document.body.classList.add("dark-mode");
  localStorage.setItem("elite_theme_mode", "dark");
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
  STATE.audio = audio;

  const savedTime = parseFloat(sessionStorage.getItem("elite_audio_time") || "0");
  const shouldPlay = sessionStorage.getItem("elite_audio_playing") === "1";

  if (!isNaN(savedTime) && savedTime > 0) {
    audio.addEventListener(
      "loadedmetadata",
      () => {
        try {
          if (savedTime < audio.duration) audio.currentTime = savedTime;
        } catch (_) {}
      },
      { once: true }
    );
  }

  setInterval(() => {
    if (!audio.paused) {
      sessionStorage.setItem("elite_audio_time", String(audio.currentTime || 0));
      sessionStorage.setItem("elite_audio_playing", "1");
    }
  }, 500);

  window.addEventListener("beforeunload", () => {
    sessionStorage.setItem("elite_audio_time", String(audio.currentTime || 0));
    sessionStorage.setItem("elite_audio_playing", audio.paused ? "0" : "1");
  });

  let btn = document.getElementById("elite-music-fab");
  if (!btn) {
    btn = document.createElement("button");
    btn.id = "elite-music-fab";
    btn.type = "button";
    btn.className = "music-fab";
    btn.title = "تشغيل / إيقاف الموسيقى";
    btn.innerHTML = `
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#F5C842" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <path d="M3 18v-6a9 9 0 0 1 18 0v6"/>
        <path d="M21 19a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3zM3 19a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2H3z"/>
      </svg>
    `;
    document.body.appendChild(btn);
  }

  const updateBtnState = () => {
    if (audio.paused) btn.classList.remove("playing");
    else btn.classList.add("playing");
  };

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

  if (shouldPlay) {
    audio.play().then(updateBtnState).catch(() => {
      const resumeOnTouch = () => {
        if (sessionStorage.getItem("elite_audio_playing") === "1" && audio.paused) {
          audio.play().then(updateBtnState).catch(() => {});
        }
        document.removeEventListener("pointerdown", resumeOnTouch);
      };
      document.addEventListener("pointerdown", resumeOnTouch, { once: true });
    });
  }
  updateBtnState();
}

function unregisterOldServiceWorkers() {
  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.getRegistrations().then((regs) => {
      for (const reg of regs) {
        reg.update().catch(() => {});
      }
    }).catch(() => {});
  }
}

function hydrateInlineNeonIcons() {
  document.querySelectorAll("[data-neon-icon]").forEach((el) => {
    const name = el.getAttribute("data-neon-icon");
    const color = el.getAttribute("data-neon-color") || "#F5C842";
    const size = Number(el.getAttribute("data-neon-size") || 28);
    el.innerHTML = neonIcon(name, color, size);
  });
}

function buildTopbarAndDrawer() {
  const me = getCurrentUser();
  const role = getEffectiveRole(me);

  let topbar = document.querySelector(".topbar");
  if (!topbar) {
    topbar = document.createElement("header");
    topbar.className = "topbar";
    document.body.prepend(topbar);
  }

  const avatarHtml = me && me.avatar
    ? `<img src="${escapeAttr(toFastCdnUrl(me.avatar))}" alt="profile" class="topbar-avatar-img">`
    : fleurSVG(22);

  topbar.innerHTML = `
    <button type="button" class="topbar-icon-btn" id="elite-menu-btn" aria-label="القائمة">
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#F5C842" stroke-width="2.2" stroke-linecap="round">
        <line x1="4" y1="6" x2="20" y2="6"/>
        <line x1="4" y1="12" x2="20" y2="12"/>
        <line x1="4" y1="18" x2="20" y2="18"/>
      </svg>
    </button>
    <a href="index.html" class="topbar-brand">
      ${fleurSVG(20)}
      <span>ELITE</span>
      ${fleurSVG(20)}
    </a>
    <a href="${me ? "profile.html" : "auth.html"}" class="topbar-profile-btn" title="${me ? escapeAttr(me.name || "الملف الشخصي") : "تسجيل الدخول"}">
      ${avatarHtml}
    </a>
  `;

  let drawerBackdrop = document.getElementById("elite-drawer-backdrop");
  if (!drawerBackdrop) {
    drawerBackdrop = document.createElement("div");
    drawerBackdrop.id = "elite-drawer-backdrop";
    drawerBackdrop.className = "drawer-backdrop hidden";
    document.body.appendChild(drawerBackdrop);
  }

  let drawer = document.getElementById("elite-drawer");
  if (!drawer) {
    drawer = document.createElement("aside");
    drawer.id = "elite-drawer";
    drawer.className = "side-drawer";
    document.body.appendChild(drawer);
  }

  const isDev = role === "developer";
  const isEmpireLeader = isDev || role === "إمبراطور" || role === "نائب الإمبراطور";

  drawer.innerHTML = `
    <div class="drawer-header">
      <div style="display:flex;align-items:center;gap:10px;">
        ${fleurSVG(26)}
        <div>
          <div style="color:#F5C842;font-weight:800;font-size:1.05rem;">ELITE EMPIRE</div>
          <div style="color:#b8a9d6;font-size:0.78rem;">${me ? escapeHtml(me.name || me.username) + " • " + escapeHtml(role) : "زائر المملكة"}</div>
        </div>
      </div>
      <button type="button" class="topbar-icon-btn" id="elite-drawer-close">✕</button>
    </div>

    <nav class="drawer-nav">
      <a href="index.html" class="drawer-item">${neonIcon("crown", "#F5C842", 20)}<span>الشاشة الرئيسية</span></a>
      <a href="${me ? "profile.html" : "auth.html"}" class="drawer-item">${neonIcon("user", "#F5C842", 20)}<span>${me ? "الملف الشخصي" : "تسجيل الدخول / إنشاء حساب"}</span></a>
      <a href="ranks.html" class="drawer-item">${neonIcon("crown", "#F5C842", 20)}<span>الرتب</span></a>
      <a href="guilds.html" class="drawer-item">${neonIcon("shield", "#F5C842", 20)}<span>النقابات</span></a>
      <a href="news.html" class="drawer-item">${neonIcon("news", "#F5C842", 20)}<span>الصحيفة</span></a>
      <a href="admin.html" class="drawer-item">${neonIcon("star", "#F5C842", 20)}<span>الأدمن</span></a>
      <a href="chats.html" class="drawer-item">${neonIcon("chat", "#F5C842", 20)}<span>المحادثات</span></a>
      <a href="forms.html" class="drawer-item">${neonIcon("forms", "#F5C842", 20)}<span>الإستمارات</span></a>
      <a href="rules.html" class="drawer-item">${neonIcon("rules", "#F5C842", 20)}<span>القوانين</span></a>
      <a href="bank.html" class="drawer-item">${neonIcon("bank", "#F5C842", 20)}<span>البنك</span></a>
      <a href="settings.html" class="drawer-item">${neonIcon("settings", "#B24BF3", 20)}<span>الإعدادات</span></a>
      ${isEmpireLeader ? `<a href="empire-panel.html" class="drawer-item" style="border-color:rgba(245,200,66,0.45);">${neonIcon("crown", "#F5C842", 20)}<span>لوحة تحكم الإمبراطورية</span></a>` : ""}
      ${isDev ? `<a href="dev-panel.html" class="drawer-item" style="border-color:rgba(178,75,243,0.55);">${neonIcon("settings", "#B24BF3", 20)}<span>لوحة تحكم المطور</span></a>` : ""}
      ${isDev ? `<a href="bot-panel.html" class="drawer-item" style="border-color:rgba(178,75,243,0.55);">${neonIcon("bot", "#B24BF3", 20)}<span>لوحة تحكم البوت</span></a>` : ""}
      <a href="elite.apk" download="ELITE-EMPIRE.apk" class="drawer-item" style="background:linear-gradient(135deg,rgba(245,200,66,0.16),rgba(178,75,243,0.16));border-color:rgba(245,200,66,0.5);">
        ${neonIcon("download", "#F5C842", 20)}
        <span>تثبيت التطبيق (APK)</span>
      </a>
      ${me ? `<button type="button" id="elite-logout-btn" class="drawer-item" style="width:100%;text-align:right;color:#ff6b8b;border-color:rgba(255,107,139,0.35);"><span>تسجيل الخروج</span></button>` : ""}
    </nav>
  `;

  const openDrawer = () => {
    drawer.classList.add("open");
    drawerBackdrop.classList.remove("hidden");
  };
  const closeDrawer = () => {
    drawer.classList.remove("open");
    drawerBackdrop.classList.add("hidden");
  };

  topbar.querySelector("#elite-menu-btn").onclick = openDrawer;
  drawer.querySelector("#elite-drawer-close").onclick = closeDrawer;
  drawerBackdrop.onclick = closeDrawer;

  const logoutBtn = drawer.querySelector("#elite-logout-btn");
  if (logoutBtn) {
    logoutBtn.onclick = () => {
      setCurrentUser(null);
      showToast("تم تسجيل الخروج بنجاح");
      setTimeout(() => (window.location.href = "index.html"), 500);
    };
  }
}

function buildGlassFooter() {
  let footer = document.querySelector(".glass-footer");
  if (!footer) {
    footer = document.createElement("footer");
    footer.className = "glass-footer";
    document.body.appendChild(footer);
  }
  footer.innerHTML = `
    <a href="https://wa.me/${CONFIG.devPhone}" target="_blank" rel="noopener noreferrer" class="footer-dev-link" title="التواصل المباشر مع المطور">
      <div class="blackhole-wrap">${blackHoleSVG(42)}</div>
      <div class="footer-complaint-text">التواصل مع المطور للشكاوى و الإقتراحات</div>
    </a>
    <div class="footer-copy">جميع الحقوق محفوظة ELITE EMPIRE ☑</div>
  `;
}

async function initLayout(options = {}) {
  enforceDarkModeAlways();
  unregisterOldServiceWorkers();
  await fetchGithubTokenFromCloud();
  buildTopbarAndDrawer();
  if (!options.hideFooter) {
    buildGlassFooter();
  }
  hydrateInlineNeonIcons();
  setupPersistentAudio();
  if (getCurrentUser()) {
    startPresenceHeartbeat();
  }
}

export {
  CONFIG,
  RANK_ORDER,
  RANK_GROUPS,
  DEFAULT_GUILDS,
  initLayout,
  ghGet,
  ghSet,
  uploadToGitHubStorage,
  deleteFromGitHubStorage,
  clearEntireStorageSpace,
  neonIcon,
  fleurSVG,
  blackHoleSVG,
  renderDesignMediaHTML,
  buildLinkPreviewHTML,
  toFastCdnUrl,
  formatPresenceText,
  startPresenceHeartbeat,
  getCurrentUser,
  setCurrentUser,
  getEffectiveRole,
  compressImageFile,
  compressVideoIfNeeded,
  fileToBase64,
  showToast,
  showConfirm,
  toggleFavorite,
  createNotification,
  escapeHtml,
  escapeAttr,
  linkifyText,
  formatTime,
  generateId,
  fetchGithubTokenFromCloud,
  saveGithubTokenToCloud,
  deleteGithubTokenFromCloud
};
