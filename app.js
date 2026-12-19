// ============================================================================
// ELITE EMPIRE - CORE APPLICATION ENGINE (OPTIMIZED & HIGH-SPEED SYNC)
// ============================================================================
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getAuth, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import {
  getDatabase, ref, set, get, update, push, remove,
  onValue, onDisconnect, serverTimestamp, query, limitToLast
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js";

// ----------------------------------------------------------------------------
// 1. CONFIGURATION & INITIALIZATION
// ----------------------------------------------------------------------------
const FIREBASE_CONFIG = window.ELITE_FIREBASE_CONFIG || {
  databaseURL: "https://zenon-84f1b-default-rtdb.firebaseio.com"
};

const GITHUB_CONFIG = {
  owner: "zenon90",
  repo: "elite.storage",
  branch: "main",
  token: localStorage.getItem("elite_gh_token") || window.ELITE_GH_TOKEN || ""
};

const app = initializeApp(FIREBASE_CONFIG);
const auth = getAuth(app);
const db = getDatabase(app);

// ----------------------------------------------------------------------------
// 2. MULTI-LAYER CACHE MANAGER (RAM + LOCALSTORAGE + FIREBASE RTDB)
// ----------------------------------------------------------------------------
class CacheManager {
  constructor() {
    this.ramCache = new Map();
    this.shaCache = new Map();
    this.pendingWrites = new Map();
    this.writeTimers = new Map();
    this.DEFAULT_TTL = 5 * 60 * 1000; // 5 minutes RAM/Local cache
  }

  _storageKey(key) {
    return `elite_cache_${key}`;
  }

  getLocal(key) {
    // 1. Fast RAM lookup
    const ramEntry = this.ramCache.get(key);
    if (ramEntry && Date.now() < ramEntry.expiresAt) {
      return ramEntry.data;
    }

    // 2. Persistent LocalStorage fallback
    try {
      const raw = localStorage.getItem(this._storageKey(key));
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (Date.now() < parsed.expiresAt) {
        this.ramCache.set(key, parsed);
        return parsed.data;
      }
      localStorage.removeItem(this._storageKey(key));
    } catch (e) {
      console.warn("[CacheManager] LocalStorage read error:", e);
    }
    return null;
  }

  setLocal(key, data, ttl = this.DEFAULT_TTL) {
    const entry = {
      data,
      updatedAt: Date.now(),
      expiresAt: Date.now() + ttl
    };
    this.ramCache.set(key, entry);
    try {
      localStorage.setItem(this._storageKey(key), JSON.stringify(entry));
    } catch (e) {
      // Handle quota exceeded by pruning expired entries
      this.pruneLocalStorage();
      try {
        localStorage.setItem(this._storageKey(key), JSON.stringify(entry));
      } catch (_) {}
    }
  }

  pruneLocalStorage() {
    const now = Date.now();
    for (let i = localStorage.length - 1; i >= 0; i--) {
      const k = localStorage.key(i);
      if (k && k.startsWith("elite_cache_")) {
        try {
          const item = JSON.parse(localStorage.getItem(k));
          if (!item || now >= item.expiresAt) {
            localStorage.removeItem(k);
          }
        } catch (_) {
          localStorage.removeItem(k);
        }
      }
    }
  }

  // Save short-term / real-time cache in Firebase RTDB cleanly without undefined values
  async saveFirebaseCache(path, payload) {
    if (!path) return false;
    const cleanData = this._sanitize(payload);
    try {
      await set(ref(db, `temp_cache/${path}`), {
        payload: cleanData,
        timestamp: serverTimestamp()
      });
      this.setLocal(`fb_${path}`, cleanData);
      return true;
    } catch (err) {
      console.error("[Firebase Cache] Failed to save:", err);
      return false;
    }
  }

  async getFirebaseCache(path, maxAgeMs = 10 * 60 * 1000) {
    const localHit = this.getLocal(`fb_${path}`);
    if (localHit !== null) return localHit;

    try {
      const snap = await get(ref(db, `temp_cache/${path}`));
      if (!snap.exists()) return null;
      const val = snap.val();
      if (val.timestamp && Date.now() - val.timestamp > maxAgeMs) {
        return null;
      }
      this.setLocal(`fb_${path}`, val.payload, maxAgeMs);
      return val.payload;
    } catch (err) {
      console.error("[Firebase Cache] Failed to read:", err);
      return null;
    }
  }

  _sanitize(obj) {
    return JSON.parse(JSON.stringify(obj === undefined ? null : obj));
  }
}

const cache = new CacheManager();

// ----------------------------------------------------------------------------
// 3. GITHUB LONG-TERM STORAGE ENGINE (UTF-8 SAFE, SHA-CACHED, QUEUED WRITES)
// ----------------------------------------------------------------------------
class GitHubStorageEngine {
  constructor(config) {
    this.config = config;
    this.writeQueues = new Map();
  }

  setToken(newToken) {
    this.config.token = (newToken || "").trim();
    if (this.config.token) {
      localStorage.setItem("elite_gh_token", this.config.token);
    }
  }

  _encodeBase64UTF8(str) {
    const bytes = new TextEncoder().encode(str);
    let binary = "";
    for (let i = 0; i < bytes.byteLength; i++) {
      binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary);
  }

  _decodeBase64UTF8(b64) {
    const cleanB64 = b64.replace(/\s/g, "");
    const binary = atob(cleanB64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return new TextDecoder().decode(bytes);
  }

  _apiUrl(filePath) {
    const cleanPath = filePath.replace(/^\/+/, "");
    return `https://api.github.com/repos/${this.config.owner}/${this.config.repo}/contents/${cleanPath}`;
  }

  _headers() {
    const headers = {
      "Accept": "application/vnd.github.v3+json",
      "Content-Type": "application/json"
    };
    if (this.config.token) {
      headers["Authorization"] = `Bearer ${this.config.token}`;
    }
    return headers;
  }

  // Ultra-fast read: Local Cache -> Raw CDN (zero API rate limit, instant) -> GitHub API fallback
  async readJSON(filePath, { forceFresh = false, ttl = 10 * 60 * 1000 } = {}) {
    const cacheKey = `gh_${filePath}`;

    if (!forceFresh) {
      const cached = cache.getLocal(cacheKey);
      if (cached !== null) return cached;
    }

    // Fast path: raw.githubusercontent.com with cache-busting query only when needed
    const rawUrl = `https://raw.githubusercontent.com/${this.config.owner}/${this.config.repo}/${this.config.branch}/${filePath.replace(/^\/+/, "")}${forceFresh ? `?t=${Date.now()}` : ""}`;

    try {
      const res = await fetch(rawUrl, { cache: forceFresh ? "no-store" : "default" });
      if (res.ok) {
        const data = await res.json();
        cache.setLocal(cacheKey, data, ttl);
        return data;
      }
    } catch (_) {
      // Fallback to authenticated API if repo is private or raw CDN hiccups
    }

    try {
      const apiRes = await fetch(`${this._apiUrl(filePath)}?ref=${this.config.branch}`, {
        headers: this._headers(),
        cache: "no-store"
      });
      if (apiRes.status === 404) return null;
      if (!apiRes.ok) throw new Error(`GitHub API Read Error: ${apiRes.status}`);

      const meta = await apiRes.json();
      if (meta.sha) cache.shaCache.set(filePath, meta.sha);

      const decoded = this._decodeBase64UTF8(meta.content);
      const parsed = JSON.parse(decoded);
      cache.setLocal(cacheKey, parsed, ttl);
      return parsed;
    } catch (err) {
      console.error(`[GitHubStorage] Read failed for ${filePath}:`, err);
      return cache.getLocal(cacheKey);
    }
  }

  // Sequential per-file write queue to eliminate 409 SHA conflicts
  async writeJSON(filePath, data, commitMessage = "Update long-term memory") {
    if (!this.config.token) {
      console.warn("[GitHubStorage] Missing GitHub token; saving to Firebase temp_cache as fallback.");
      await cache.saveFirebaseCache(`gh_fallback/${filePath.replace(/\./g, "_")}`, data);
      return false;
    }

    const previousTask = this.writeQueues.get(filePath) || Promise.resolve();
    const currentTask = previousTask.then(() => this._executeWrite(filePath, data, commitMessage));
    this.writeQueues.set(filePath, currentTask.catch(() => {}));
    return currentTask;
  }

  async _executeWrite(filePath, data, commitMessage, retryCount = 0) {
    try {
      let sha = cache.shaCache.get(filePath);

      // Fetch latest SHA only if not cached or retrying after conflict
      if (!sha || retryCount > 0) {
        const checkRes = await fetch(`${this._apiUrl(filePath)}?ref=${this.config.branch}`, {
          headers: this._headers(),
          cache: "no-store"
        });
        if (checkRes.ok) {
          const existing = await checkRes.json();
          sha = existing.sha;
          cache.shaCache.set(filePath, sha);
        } else if (checkRes.status === 404) {
          sha = null;
        }
      }

      const jsonString = JSON.stringify(data, null, 2);
      const body = {
        message: commitMessage,
        content: this._encodeBase64UTF8(jsonString),
        branch: this.config.branch
      };
      if (sha) body.sha = sha;

      const putRes = await fetch(this._apiUrl(filePath), {
        method: "PUT",
        headers: this._headers(),
        body: JSON.stringify(body)
      });

      // Handle 409 Conflict automatically by refreshing SHA once
      if (putRes.status === 409 && retryCount < 2) {
        cache.shaCache.delete(filePath);
        return this._executeWrite(filePath, data, commitMessage, retryCount + 1);
      }

      if (!putRes.ok) {
        const errText = await putRes.text();
        throw new Error(`GitHub PUT failed (${putRes.status}): ${errText}`);
      }

      const result = await putRes.json();
      if (result.content && result.content.sha) {
        cache.shaCache.set(filePath, result.content.sha);
      }

      // Immediately update local and Firebase mirror so reads are instant
      cache.setLocal(`gh_${filePath}`, data);
      await cache.saveFirebaseCache(`gh_mirror/${filePath.replace(/[.#$\[\]]/g, "_")}`, data);
      return true;
    } catch (err) {
      console.error(`[GitHubStorage] Write error on ${filePath}:`, err);
      return false;
    }
  }
}

const ghStorage = new GitHubStorageEngine(GITHUB_CONFIG);

// ----------------------------------------------------------------------------
// 4. HYBRID MEMORY SYNCHRONIZER (INSTANT FIREBASE + LONG-TERM GITHUB)
// ----------------------------------------------------------------------------
const MemorySync = {
  // Sync GitHub token from Firebase config if available
  async syncTokenFromFirebase() {
    if (GITHUB_CONFIG.token) return GITHUB_CONFIG.token;
    try {
      const snap = await get(ref(db, "system_config/github_token"));
      if (snap.exists() && snap.val()) {
        ghStorage.setToken(snap.val());
        return snap.val();
      }
    } catch (e) {
      console.warn("[MemorySync] Token fetch skipped:", e.message);
    }
    return "";
  },

  // Read with instant Firebase/Local cache first, background refresh from GitHub
  async loadMemory(key, ghFilePath) {
    const mirrorKey = `gh_mirror/${ghFilePath.replace(/[.#$\[\]]/g, "_")}`;

    // 1. Check instant local/Firebase cache first
    const fastData = await cache.getFirebaseCache(mirrorKey, 15 * 60 * 1000);
    if (fastData !== null) {
      // Refresh in background without blocking UI
      ghStorage.readJSON(ghFilePath, { forceFresh: true }).then((fresh) => {
        if (fresh !== null) {
          cache.saveFirebaseCache(mirrorKey, fresh);
        }
      });
      return fastData;
    }

    // 2. Fallback to direct GitHub read and populate caches
    const ghData = await ghStorage.readJSON(ghFilePath);
    if (ghData !== null) {
      await cache.saveFirebaseCache(mirrorKey, ghData);
    }
    return ghData;
  },

  // Write immediately to Firebase temporary cache, then persist to GitHub
  async saveMemory(key, ghFilePath, data, commitMessage) {
    const mirrorKey = `gh_mirror/${ghFilePath.replace(/[.#$\[\]]/g, "_")}`;
    await cache.saveFirebaseCache(mirrorKey, data);
    return await ghStorage.writeJSON(ghFilePath, data, commitMessage || `Sync ${key}`);
  }
};

// ----------------------------------------------------------------------------
// 5. PRESENCE, AUDIO, EXTENSIONLESS URLS & UI UTILITIES
// ----------------------------------------------------------------------------
function initPresence(user) {
  if (!user) return;
  const userStatusRef = ref(db, `presence/${user.uid}`);
  const connectedRef = ref(db, ".info/connected");

  onValue(connectedRef, (snap) => {
    if (snap.val() === false) return;
    onDisconnect(userStatusRef).set({
      online: false,
      lastSeen: serverTimestamp()
    }).then(() => {
      set(userStatusRef, {
        online: true,
        lastSeen: serverTimestamp(),
        name: user.displayName || "عضو إيليت"
      });
    });
  });
}

function initExtensionlessNavigation() {
  document.addEventListener("click", (e) => {
    const link = e.target.closest("a[href]");
    if (!link) return;
    const href = link.getAttribute("href");
    if (!href || href.startsWith("http") || href.startsWith("#") || href.startsWith("mailto:") || href.startsWith("tel:")) {
      return;
    }
    // Strip .html extension cleanly for internal navigation
    if (href.endsWith(".html")) {
      e.preventDefault();
      const cleanRoute = href.replace(/\.html$/, "");
      window.location.href = cleanRoute === "index" ? "/" : cleanRoute;
    }
  });
}

function initFloatingAudio() {
  const audioBtn = document.getElementById("floating-audio-btn") || document.querySelector("[data-audio-toggle]");
  const bgAudio = document.getElementById("bg-music") || document.querySelector("audio");
  if (!audioBtn || !bgAudio) return;

  const savedState = localStorage.getItem("elite_audio_playing") === "true";
  if (savedState) {
    bgAudio.play().catch(() => {});
  }

  audioBtn.addEventListener("click", () => {
    if (bgAudio.paused) {
      bgAudio.play().then(() => {
        localStorage.setItem("elite_audio_playing", "true");
        audioBtn.classList.add("playing");
      }).catch((err) => console.warn("[Audio] Playback blocked:", err));
    } else {
      bgAudio.pause();
      localStorage.setItem("elite_audio_playing", "false");
      audioBtn.classList.remove("playing");
    }
  });
}

// ----------------------------------------------------------------------------
// 6. BOOTSTRAP & GLOBAL EXPORTS
// ----------------------------------------------------------------------------
window.EliteCore = {
  app,
  auth,
  db,
  cache,
  ghStorage,
  MemorySync,
  saveTempCache: (path, data) => cache.saveFirebaseCache(path, data),
  getTempCache: (path, maxAge) => cache.getFirebaseCache(path, maxAge),
  saveLongTermMemory: (filePath, data, msg) => ghStorage.writeJSON(filePath, data, msg),
  loadLongTermMemory: (filePath, opts) => ghStorage.readJSON(filePath, opts),
  logout: () => signOut(auth)
};

document.addEventListener("DOMContentLoaded", async () => {
  initExtensionlessNavigation();
  initFloatingAudio();
  await MemorySync.syncTokenFromFirebase();

  onAuthStateChanged(auth, (user) => {
    window.currentEliteUser = user || null;
    if (user) {
      initPresence(user);
    }
    document.dispatchEvent(new CustomEvent("elite:auth-ready", { detail: { user } }));
  });
});
