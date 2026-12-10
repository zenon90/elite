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
        balance: 99999
      },
      {
        name: "إمبراطور إيليت",
        phone: "01000000001",
        pass: "123456",
        rankLevel: 6,
        isAccountOfficer: true,
        balance: 50000
      },
      {
        name: "حامل البيرق",
        phone: "01000000002",
        pass: "123456",
        rankLevel: 3,
        isAccountOfficer: false,
        balance: 5000
      }
    ];
    localStorage.setItem("elite_users", JSON.stringify(users));
  }

  if (!localStorage.getItem("elite_ranks")) {
    localStorage.setItem("elite_ranks", JSON.stringify([
      {
        title: "الإمبراطور",
        holder: "إمبراطور إيليت",
        category: "leadership",
        categoryName: "القيادة العليا",
        desc: "الحاكم الأعلى لإمبراطورية إيليت وصاحب القرار النهائي.",
        img: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 400 240'%3E%3Crect width='400' height='240' fill='%23160f29'/%3E%3Ctext x='50%25' y='52%25' dominant-baseline='middle' text-anchor='middle' fill='%23d4af37' font-size='44'%3E⚜️ الإمبراطور%3C/text%3E%3C/svg%3E"
      },
      {
        title: "حامل بيرق إيليت",
        holder: "حامل البيرق",
        category: "banners",
        categoryName: "حاملو البيرق",
        desc: "يمثل راية إيليت ويدير شؤون الأعضاء والنقابات.",
        img: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 400 240'%3E%3Crect width='400' height='240' fill='%23160f29'/%3E%3Ctext x='50%25' y='52%25' dominant-baseline='middle' text-anchor='middle' fill='%23b84dff' font-size='38'%3E⚔️ حامل بيرق%3C/text%3E%3C/svg%3E"
      }
    ]));
  }

  if (!localStorage.getItem("elite_news")) {
    localStorage.setItem("elite_news", JSON.stringify([
      {
        title: "افتتاح البوابة الرسمية لإمبراطورية إيليت",
        body: "تم إطلاق موقع ELITE بنظام الصفحات المتعددة لخدمة جميع الأعضاء والرتب."
      }
    ]));
  }

  if (!localStorage.getItem("elite_admin_chat")) {
    localStorage.setItem("elite_admin_chat", JSON.stringify([
      { sender: "نظام إيليت", text: "أهلاً بكم في جروب الأدمن الخاص بحاملي البيرق والقيادة." }
    ]));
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

  // حماية الصفحات المقيدة بالرتبة
  if (page === "forms" && rank < 1) {
    alert("قسم الاستمارات مخصص لأصحاب الرتب فقط.");
    window.location.href = "index.html";
    return;
  }
  if (page === "admin" && rank < 3) {
    alert("جروب الأدمن متاح من رتبة حامل بيرق فما فوق فقط.");
    window.location.href = "index.html";
    return;
  }
  if (page === "empire" && rank < 5) {
    alert("لوحة تحكم الإمبراطورية للإدارة العليا فقط.");
    window.location.href = "index.html";
    return;
  }
  if (page === "dev" && rank < 7) {
    alert("لوحة تحكم المطور خاصة بمطور النظام فقط.");
    window.location.href = "index.html";
    return;
  }

  // إظهار الروابط في القائمة الجانبية والبطاقات حسب الرتبة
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
      welcomeEl.textContent = `مرحباً ${user.name} — رتبتك في إيليت: ${RANK_NAMES[rank] || "عضو"}`;
    } else {
      welcomeEl.textContent = "أهلاً بك في إمبراطورية إيليت. سجل دخولك من أيقونة الحساب باليمين.";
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
