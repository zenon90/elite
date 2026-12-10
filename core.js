const RANK_NAMES = {
  0: "عضو عادي",
  1: "عضو مميز",
  2: "مشرف",
  3: "حامل بيرق",
  4: "قائد فرقة",
  5: "نائب الإمبراطور",
  6: "الإمبراطور",
  7: "مطور النظام"
};

function normalizePhone(p) {
  let s = String(p || "").trim();
  const arabicDigits = "٠١٢٣٤٥٦٧٨٩";
  s = s.replace(/[٠-٩]/g, d => arabicDigits.indexOf(d));
  s = s.replace(/[\s\-\+]/g, "");
  if (s === "01117092028") s = "201117092028";
  return s;
}

function initEliteStorage() {
  let users = [];
  try {
    users = JSON.parse(localStorage.getItem("elite_users") || "[]");
    if (!Array.isArray(users)) users = [];
  } catch (e) {
    users = [];
  }

  const devIdx = users.findIndex(u => normalizePhone(u.phone) === "201117092028");
  if (devIdx === -1) {
    users.unshift({
      name: "مطور النظام",
      phone: "201117092028",
      pass: "zenfar135792468",
      rankLevel: 7,
      isAccountOfficer: true,
      balance: 0
    });
  } else {
    users[devIdx].phone = "201117092028";
    users[devIdx].rankLevel = 7;
    users[devIdx].isAccountOfficer = true;
    if (!users[devIdx].pass) users[devIdx].pass = "zenfar135792468";
  }

  localStorage.setItem("elite_users", JSON.stringify(users));
}

function getUsers() {
  initEliteStorage();
  return JSON.parse(localStorage.getItem("elite_users") || "[]");
}

function saveUsers(users) {
  localStorage.setItem("elite_users", JSON.stringify(users));
}

function getCurrentUser() {
  const phone = normalizePhone(localStorage.getItem("elite_current_phone"));
  if (!phone) return null;
  return getUsers().find(u => normalizePhone(u.phone) === phone) || null;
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
  const rank = user ? Number(user.rankLevel) : 0;
  const page = document.body.getAttribute("data-page");

  if (page === "forms" && rank < 1) {
    window.location.href = "index.html";
    return;
  }
  if (page === "admin" && rank < 3) {
    window.location.href = "index.html";
    return;
  }
  if (page === "empire" && rank < 5) {
    window.location.href = "index.html";
    return;
  }
  if (page === "dev" && rank < 7) {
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

  showEl("sideForms", rank >= 1);
  showEl("homeCardForms", rank >= 1);

  showEl("sideAdmin", rank >= 3);
  showEl("homeCardAdmin", rank >= 3);

  showEl("sideEmpire", rank >= 5);
  showEl("homeCardEmpire", rank >= 5);

  showEl("sideDev", rank >= 7);
  showEl("homeCardDev", rank >= 7);

  if (user && user.avatar) {
    const navAvatar = document.getElementById("navAvatar");
    if (navAvatar) navAvatar.src = user.avatar;
  }

  const welcomeEl = document.getElementById("homeWelcome");
  if (welcomeEl) {
    if (user) {
      welcomeEl.textContent = `${user.name} — ${RANK_NAMES[rank] || "عضو"}`;
    } else {
      welcomeEl.textContent = "إمبراطورية إيليت";
    }
  }
}

window.addEventListener("DOMContentLoaded", () => {
  initEliteStorage();
  applyPagePermissions();
  if (typeof initPageLogic === "function") {
    initPageLogic();
  }
});
