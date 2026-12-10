const RANK_NAMES = {
  0: "عضو عادي",
  1: "رتبة مبتدئة",
  2: "مشرف",
  3: "حامل بيرق",
  4: "قائد فرقة",
  5: "نائب الإمبراطور",
  6: "الإمبراطور",
  7: "مطور النظام"
};

function initEliteStorage() {
  let users = JSON.parse(localStorage.getItem("elite_users") || "null");
  if (!users || users.length === 0) {
    users = [
      {
        name: "مطور النظام",
        phone: "201117092028",
        pass: "zenfar135792468",
        rankLevel: 7,
        isAccountOfficer: true,
        balance: 0
      }
    ];
    localStorage.setItem("elite_users", JSON.stringify(users));
  }
}

function getUsers() {
  return JSON.parse(localStorage.getItem("elite_users") || "[]");
}

function saveUsers(users) {
  localStorage.setItem("elite_users", JSON.stringify(users));
}

function getCurrentUser() {
  const phone = localStorage.getItem("elite_current_phone");
  if (!phone) return null;
  return getUsers().find(u => u.phone === phone) || null;
}

function showToast(msg) {
  const toast = document.getElementById("toast");
  if (!toast) return;
  toast.textContent = msg;
  toast.classList.add("show");
  setTimeout(() => toast.classList.remove("show"), 3000);
}

function toggleSidebar() {
  document.getElementById("sidebar").classList.toggle("open");
  document.getElementById("sidebarOverlay").classList.toggle("show");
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
