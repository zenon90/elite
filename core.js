const FIREBASE_RTDB_URL = "https://zenon90-20be5-default-rtdb.firebaseio.com";

const SYNC_KEYS = [
  "elite_users",
  "elite_ranks",
  "elite_guilds",
  "elite_rules",
  "elite_news",
  "elite_bans",
  "elite_forms",
  "elite_admin_posts",
  "elite_leaders",
  "elite_welcome_desc",
  "elite_bot_config"
];

const _origSetItem = localStorage.setItem.bind(localStorage);

async function pushKeyToCloud(key, rawValue) {
  if (!SYNC_KEYS.includes(key)) return;
  try {
    let parsed = rawValue;
    try { parsed = JSON.parse(rawValue); } catch (e) {}
    await fetch(`${FIREBASE_RTDB_URL}/elite_empire/${key}.json`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(parsed)
    });
  } catch (err) {
    console.error("Firebase sync push error:", err);
  }
}

localStorage.setItem = function(key, value) {
  _origSetItem(key, value);
  if (SYNC_KEYS.includes(key)) {
    pushKeyToCloud(key, value);
  }
};

async function pullAllFromCloud() {
  try {
    const res = await fetch(`${FIREBASE_RTDB_URL}/elite_empire.json`);
    if (!res.ok) return;
    const data = await res.json();
    if (data && typeof data === "object") {
      SYNC_KEYS.forEach(k => {
        if (data[k] !== undefined && data[k] !== null) {
          const valStr = typeof data[k] === "string" ? data[k] : JSON.stringify(data[k]);
          _origSetItem(k, valStr);
        }
      });
    }
  } catch (err) {
    console.error("Firebase sync pull error:", err);
  }
}

const ALL_RANKS = [
  { id: "member", name: "عضو عادي", group: "general", level: 0 },
  { id: "trainee", name: "متدرب", group: "guild", level: 1 },
  { id: "standard_bearer", name: "حامل راية", group: "guild", level: 2 },
  { id: "banner_bearer", name: "حامل بيرق", group: "guild", level: 3 },
  { id: "lieutenant", name: "ملازم", group: "guild", level: 4 },
  { id: "shichibukai", name: "تشيبوكاي", group: "guild", level: 5 },
  { id: "brigadier", name: "عميد", group: "guild", level: 6 },
  { id: "vice_admiral", name: "نواب الأدميرال", group: "guild", level: 7 },
  { id: "admiral", name: "الأدميرال", group: "guild", level: 8 },
  { id: "vice_duke", name: "نواب الدوق", group: "ducal", level: 9 },
  { id: "duke", name: "الدوق", group: "ducal", level: 10 },
  { id: "vice_king", name: "نواب الملك", group: "royal", level: 11 },
  { id: "king", name: "الملك", group: "royal", level: 12 },
  { id: "vice_gorosei", name: "نواب الچيروسي", group: "gorosei", level: 13 },
  { id: "gorosei", name: "الچيروسي", group: "gorosei", level: 14 },
  { id: "vice_advisor", name: "نواب المستشار", group: "high", level: 15 },
  { id: "advisor", name: "المستشار", group: "high", level: 16 },
  { id: "marshal", name: "المارشال", group: "high", level: 17 },
  { id: "vice_marquis", name: "نواب الماركيز", group: "high", level: 18 },
  { id: "marquis", name: "الماركيز", group: "high", level: 19 },
  { id: "vice_palatina", name: "نائب بالاتينا", group: "high", level: 20 },
  { id: "palatina", name: "بالاتينا", group: "high", level: 21 },
  { id: "vice_lord", name: "نواب اللورد", group: "high", level: 22 },
  { id: "lord", name: "اللورد", group: "high", level: 23 },
  { id: "deputy_emperor", name: "نائب الإمبراطور", group: "leadership", level: 24 },
  { id: "emperor", name: "الإمبراطور", group: "leadership", level: 25 },
  { id: "dev", name: "مطور النظام", group: "dev", level: 99 }
];

const RANK_GROUPS = {
  high: "الرتب العليا",
  gorosei: "الرتب الچيروسية",
  royal: "الرتب الملكية",
  ducal: "الرتب الدوقية",
  guild: "رتب النقابة"
};

function getRankById(id) {
  return ALL_RANKS.find(r => r.id === id) || ALL_RANKS[0];
}

function getRankLevel(user) {
  if (!user) return 0;
  if (user.rankId) return getRankById(user.rankId).level;
  return Number(user.rankLevel) || 0;
}

function getRankName(user) {
  if (!user) return "عضو عادي";
  if (user.rankId) return getRankById(user.rankId).name;
  return "عضو عادي";
}

function normalizePhone(p) {
  let s = String(p || "").trim();
  const arabicDigits = "٠١٢٣٤٥٦٧٨٩";
  s = s.replace(/[٠-٩]/g, d => arabicDigits.indexOf(d));
  s = s.replace(/[\s\-\+]/g, "");
  if (s === "01117092028") s = "201117092028";
  return s;
}

function initEliteStorage(syncToCloud = false) {
  let users = [];
  try {
    users = JSON.parse(localStorage.getItem("elite_users") || "[]");
    if (!Array.isArray(users)) users = [];
  } catch (e) {
    users = [];
  }

  let changed = false;
  const devIdx = users.findIndex(u => normalizePhone(u.phone) === "201117092028");
  if (devIdx === -1) {
    users.unshift({
      name: "مطور النظام",
      phone: "201117092028",
      pass: "zenfar135792468",
      rankId: "dev",
      mods: { newspaper: true, admin: true, hisba: true, bank: true },
      banned: false,
      balance: 0
    });
    changed = true;
  } else {
    if (users[devIdx].rankId !== "dev") {
      users[devIdx].rankId = "dev";
      changed = true;
    }
    users[devIdx].phone = "201117092028";
    users[devIdx].banned = false;
    users[devIdx].mods = { newspaper: true, admin: true, hisba: true, bank: true };
    if (!users[devIdx].pass) {
      users[devIdx].pass = "zenfar135792468";
      changed = true;
    }
  }

  const serialized = JSON.stringify(users);
  if (syncToCloud && changed) {
    localStorage.setItem("elite_users", serialized);
  } else {
    _origSetItem("elite_users", serialized);
  }
}

function getUsers() {
  initEliteStorage(false);
  return JSON.parse(localStorage.getItem("elite_users") || "[]");
}

function saveUsers(users) {
  localStorage.setItem("elite_users", JSON.stringify(users));
}

function getCurrentUser() {
  const phone = normalizePhone(localStorage.getItem("elite_current_phone"));
  if (!phone) return null;
  const user = getUsers().find(u => normalizePhone(u.phone) === phone) || null;
  if (user && user.banned) {
    localStorage.removeItem("elite_current_phone");
    return null;
  }
  return user;
}

function hasMod(user, modKey) {
  if (!user) return false;
  if (getRankLevel(user) >= 24) return true;
  return Boolean(user.mods && user.mods[modKey]);
}

function canManageEmpire(user) {
  if (!user) return false;
  return getRankLevel(user) >= 24;
}

function confirmDelete(label) {
  return window.confirm("هل أنت متأكد من حذف " + label + "؟ لا يمكن التراجع عن هذا الإجراء.");
}

function showToast(msg) {
  const toast = document.getElementById("toast");
  if (!toast) return;
  toast.textContent = msg;
  toast.classList.add("show");
  setTimeout(() => toast.classList.remove("show"), 3200);
}

function toggleSidebar() {
  const sb = document.getElementById("sidebar");
  const ov = document.getElementById("sidebarOverlay");
  if (sb) sb.classList.toggle("open");
  if (ov) ov.classList.toggle("show");
}

function applyPagePermissions() {
  const user = getCurrentUser();
  const level = getRankLevel(user);
  const page = document.body.getAttribute("data-page");

  if (page === "forms" && level < 1) {
    window.location.href = "index.html";
    return;
  }
  if (page === "admin" && level < 3 && !hasMod(user, "admin")) {
    window.location.href = "index.html";
    return;
  }
  if (page === "empire" && !canManageEmpire(user)) {
    window.location.href = "index.html";
    return;
  }
  if (page === "dev" && level < 99) {
    window.location.href = "index.html";
    return;
  }

  const showEl = (id, cond) => {
    const el = document.getElementById(id);
    if (el) {
      if (cond) el.classList.remove("hidden");
      else el.classList.add("hidden");
    }
  };

  showEl("sideForms", level >= 1);
  showEl("homeCardForms", level >= 1);

  showEl("sideAdmin", level >= 3 || hasMod(user, "admin"));
  showEl("homeCardAdmin", level >= 3 || hasMod(user, "admin"));

  showEl("sideEmpire", canManageEmpire(user));
  showEl("homeCardEmpire", canManageEmpire(user));

  showEl("sideDev", level >= 99);
  showEl("homeCardDev", level >= 99);

  if (user && user.avatar) {
    const navAvatar = document.getElementById("navAvatar");
    if (navAvatar) navAvatar.src = user.avatar;
  }

  const welcomeEl = document.getElementById("homeWelcome");
  if (welcomeEl) {
    if (user) {
      welcomeEl.textContent = `${user.name} — ${getRankName(user)}`;
    } else {
      welcomeEl.textContent = "إمبراطورية إيليت";
    }
  }
}

window.addEventListener("DOMContentLoaded", async () => {
  initEliteStorage(false);
  applyPagePermissions();
  if (typeof initPageLogic === "function") {
    initPageLogic();
  }

  await pullAllFromCloud();
  initEliteStorage(true);
  applyPagePermissions();
  if (typeof initPageLogic === "function") {
    initPageLogic();
  }
});
