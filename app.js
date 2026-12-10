// أسماء الرتب حسب المستوى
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

// تهيئة البيانات الافتراضية في المتصفح لضمان العمل الفوري
function initStorage() {
  let users = JSON.parse(localStorage.getItem("elite_users") || "null");
  if (!users || users.length === 0) {
    users = [
      {
        name: "المطور زينون",
        phone: "201117092028",
        pass: "zenfar135792468",
        rankLevel: 7,
        isAccountOfficer: true,
        balance: 99999
      },
      {
        name: "الإمبراطور",
        phone: "01000000001",
        pass: "123456",
        rankLevel: 6,
        isAccountOfficer: true,
        balance: 50000
      },
      {
        name: "حامل البيرق الأول",
        phone: "01000000002",
        pass: "123456",
        rankLevel: 3,
        isAccountOfficer: false,
        balance: 5000
      }
    ];
    localStorage.setItem("elite_users", JSON.stringify(users));
  }

  if (!localStorage.getItem("elite_news")) {
    localStorage.setItem("elite_news", JSON.stringify([
      {
        title: "افتتاح البوابة الإلكترونية للإمبراطورية",
        body: "تم إطلاق منصة ELITE EMPIRE ☑ لمتابعة الرتب والبنك والأخبار."
      }
    ]));
  }

  if (!localStorage.getItem("elite_admin_chat")) {
    localStorage.setItem("elite_admin_chat", JSON.stringify([
      { sender: "النظام", text: "مرحباً بكم في غرفة إدارة ELITE EMPIRE ☑" }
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

// إظهار تنبيه سريع
function showToast(msg) {
  const toast = document.getElementById("toast");
  toast.textContent = msg;
  toast.classList.add("show");
  setTimeout(() => toast.classList.remove("show"), 3000);
}

// القائمة الجانبية والتنقل
function toggleSidebar() {
  document.getElementById("sidebar").classList.toggle("open");
  document.getElementById("sidebarOverlay").classList.toggle("show");
}

function navigate(sectionId) {
  toggleSidebar();
  showSection(sectionId);
}

function showSection(sectionId) {
  const user = getCurrentUser();
  const rank = user ? Number(user.rankLevel) : 0;

  // التحقق من الصلاحيات قبل فتح القسم
  if (sectionId === "forms" && rank < 1) {
    showToast("قسم الاستمارات مخصص لأصحاب الرتب فقط.");
    return;
  }
  if (sectionId === "admin" && rank < 3) {
    showToast("جروب الأدمن متاح من رتبة حامل بيرق فما فوق فقط.");
    return;
  }
  if (sectionId === "empirePanel" && rank < 5) {
    showToast("لوحة تحكم الإمبراطورية للإدارة العليا فقط.");
    return;
  }
  if (sectionId === "devPanel" && rank < 7) {
    showToast("لوحة تحكم المطور خاصة بمطور النظام فقط.");
    return;
  }

  document.querySelectorAll(".page-section").forEach(sec => sec.classList.remove("active"));
  const target = document.getElementById("sec-" + sectionId);
  if (target) target.classList.add("active");

  renderAllData();
}

function handleProfileClick() {
  const user = getCurrentUser();
  if (user) {
    showSection("account");
  } else {
    showSection("auth");
  }
}

// تسجيل الدخول
function loginUser(e) {
  e.preventDefault();
  const phone = document.getElementById("loginPhone").value.trim();
  const pass = document.getElementById("loginPass").value.trim();

  const users = getUsers();
  const found = users.find(u => u.phone === phone && u.pass === pass);

  if (!found) {
    showToast("رقم الهاتف أو كلمة المرور غير صحيحة!");
    return;
  }

  localStorage.setItem("elite_current_phone", found.phone);
  showToast("تم تسجيل الدخول بنجاح، أهلاً " + found.name);
  updateUIByPermissions();
  showSection("home");
}

function logoutUser() {
  localStorage.removeItem("elite_current_phone");
  showToast("تم تسجيل الخروج.");
  updateUIByPermissions();
  showSection("home");
}

// تحديث الواجهة حسب الصلاحيات والرتبة
function updateUIByPermissions() {
  const user = getCurrentUser();
  const rank = user ? Number(user.rankLevel) : 0;
  const isOfficer = user ? Boolean(user.isAccountOfficer) : false;

  const welcomeStatus = document.getElementById("welcomeStatus");
  if (user) {
    welcomeStatus.textContent = `أهلاً بك يا ${user.name} | الرتبة: ${RANK_NAMES[rank] || "عضو"}`;
    document.getElementById("navAuth").classList.add("hidden");
    document.getElementById("navAccount").classList.remove("hidden");
  } else {
    welcomeStatus.textContent = "أنت تتصفح كـ زائر (عضو عادي). سجل دخولك للوصول لصلاحياتك.";
    document.getElementById("navAuth").classList.remove("hidden");
    document.getElementById("navAccount").classList.add("hidden");
  }

  // الاستمارات: تظهر لجميع الرتب (rank >= 1) وتخفى عن الأعضاء العاديين
  toggleVisibility("navForms", rank >= 1);
  toggleVisibility("cardForms", rank >= 1);

  // جروب الأدمن: يظهر لحامل بيرق (rank >= 3) فما فوق فقط
  toggleVisibility("navAdmin", rank >= 3);
  toggleVisibility("cardAdmin", rank >= 3);

  // لوحة تحكم الإمبراطورية: rank >= 5
  toggleVisibility("navEmpirePanel", rank >= 5);
  toggleVisibility("cardEmpirePanel", rank >= 5);

  // لوحة تحكم المطور: rank >= 7
  toggleVisibility("navDevPanel", rank >= 7);
  toggleVisibility("cardDevPanel", rank >= 7);

  // صندوق إدارة البنك: يظهر لمسؤول الحساب أو الإدارة العليا
  toggleVisibility("bankManagerBox", isOfficer || rank >= 5);
}

function toggleVisibility(id, condition) {
  const el = document.getElementById(id);
  if (!el) return;
  if (condition) el.classList.remove("hidden");
  else el.classList.add("hidden");
}

// إنشاء حساب جديد من لوحة تحكم المطور
function createAccountByDev(e) {
  e.preventDefault();
  const name = document.getElementById("newAccName").value.trim();
  const phone = document.getElementById("newAccPhone").value.trim();
  const pass = document.getElementById("newAccPass").value.trim();
  const rankLevel = Number(document.getElementById("newAccRank").value);

  const users = getUsers();
  if (users.some(u => u.phone === phone)) {
    showToast("رقم الهاتف مسجل مسبقاً!");
    return;
  }

  users.push({
    name,
    phone,
    pass,
    rankLevel,
    isAccountOfficer: false,
    balance: 0
  });

  saveUsers(users);
  e.target.reset();
  showToast("تم إنشاء الحساب بنجاح! يمكن للعضو الدخول الآن.");
  renderAllData();
}

function deleteAccountByDev(phone) {
  if (phone === "201117092028") {
    showToast("لا يمكن حذف حساب المطور الأساسي.");
    return;
  }
  let users = getUsers().filter(u => u.phone !== phone);
  saveUsers(users);
  showToast("تم حذف الحساب.");
  renderAllData();
}

// تعيين مسؤول عن الحساب في لوحة تحكم الإمبراطورية
function assignAccountOfficer(e) {
  e.preventDefault();
  const phone = document.getElementById("officerPhone").value.trim();
  const users = getUsers();
  const idx = users.findIndex(u => u.phone === phone);

  if (idx === -1) {
    showToast("لم يتم العثور على حساب بهذا الرقم.");
    return;
  }

  users[idx].isAccountOfficer = true;
  saveUsers(users);
  e.target.reset();
  showToast(`تم تعيين ${users[idx].name} مسؤولاً عن الحساب.`);
  renderAllData();
}

function removeAccountOfficer(phone) {
  const users = getUsers();
  const idx = users.findIndex(u => u.phone === phone);
  if (idx !== -1) {
    users[idx].isAccountOfficer = false;
    saveUsers(users);
    showToast("تم إلغاء صلاحية مسؤول الحساب.");
    renderAllData();
  }
}

// البنك وتحديث الأرصدة
function updateMemberBalance(e) {
  e.preventDefault();
  const phone = document.getElementById("bankTargetPhone").value.trim();
  const amount = Number(document.getElementById("bankAmount").value);

  const users = getUsers();
  const idx = users.findIndex(u => u.phone === phone);
  if (idx === -1) {
    showToast("رقم الهاتف غير موجود.");
    return;
  }

  users[idx].balance = (Number(users[idx].balance) || 0) + amount;
  saveUsers(users);
  e.target.reset();
  showToast("تم تحديث الرصيد بنجاح.");
  renderAllData();
}

// إضافة خبر في الصحيفة
function addNewsPost(e) {
  e.preventDefault();
  const title = document.getElementById("newsTitle").value.trim();
  const body = document.getElementById("newsBody").value.trim();
  const news = JSON.parse(localStorage.getItem("elite_news") || "[]");
  news.unshift({ title, body });
  localStorage.setItem("elite_news", JSON.stringify(news));
  e.target.reset();
  showToast("تم نشر الخبر في الصحيفة.");
  renderAllData();
}

// إرسال استمارة
function submitEmpireForm(e) {
  e.preventDefault();
  e.target.reset();
  showToast("تم إرسال الاستمارة للإدارة بنجاح.");
}

// شات الأدمن
function sendAdminMessage(e) {
  e.preventDefault();
  const user = getCurrentUser();
  if (!user) return;
  const input = document.getElementById("adminMsgInput");
  const text = input.value.trim();
  if (!text) return;

  const msgs = JSON.parse(localStorage.getItem("elite_admin_chat") || "[]");
  msgs.push({ sender: `${user.name} (${RANK_NAMES[user.rankLevel]})`, text });
  localStorage.setItem("elite_admin_chat", JSON.stringify(msgs));
  input.value = "";
  renderAdminChat();
}

function renderAdminChat() {
  const box = document.getElementById("adminChatMessages");
  if (!box) return;
  const msgs = JSON.parse(localStorage.getItem("elite_admin_chat") || "[]");
  box.innerHTML = msgs.map(m => `
    <div class="chat-msg">
      <strong>${m.sender}</strong>
      <span>${m.text}</span>
    </div>
  `).join("");
  box.scrollTop = box.scrollHeight;
}

// عرض البيانات في الصفحات
function renderAllData() {
  const users = getUsers();
  const currentUser = getCurrentUser();

  // عرض الرتب
  const ranksList = document.getElementById("ranksList");
  if (ranksList) {
    const rankedUsers = users.filter(u => Number(u.rankLevel) >= 1).sort((a, b) => b.rankLevel - a.rankLevel);
    ranksList.innerHTML = rankedUsers.map(u => `
      <div class="empire-card">
        <h3>${u.name}</h3>
        <p>الرتبة: ${RANK_NAMES[u.rankLevel]}</p>
        <span class="badge">مستوى ${u.rankLevel}</span>
      </div>
    `).join("");
  }

  // عرض البنك
  const bankList = document.getElementById("bankList");
  if (bankList) {
    bankList.innerHTML = users.map(u => `
      <div class="empire-card">
        <h3>${u.name}</h3>
        <p>الرصيد: ${u.balance || 0} نقطة</p>
        ${u.isAccountOfficer ? '<span class="badge">مسؤول حساب</span>' : ''}
      </div>
    `).join("");
  }

  // عرض الصحيفة
  const newsList = document.getElementById("newsList");
  if (newsList) {
    const news = JSON.parse(localStorage.getItem("elite_news") || "[]");
    newsList.innerHTML = news.map(n => `
      <div class="empire-card">
        <span class="badge">صحيفة الإمبراطورية</span>
        <h3>${n.title}</h3>
        <p>${n.body}</p>
      </div>
    `).join("");
  }

  // قائمة مسؤولي الحسابات في لوحة الإمبراطورية
  const officersList = document.getElementById("officersList");
  if (officersList) {
    const officers = users.filter(u => u.isAccountOfficer);
    officersList.innerHTML = officers.map(o => `
      <div class="user-row">
        <span>${o.name} (${o.phone})</span>
        <button class="btn-small-del" onclick="removeAccountOfficer('${o.phone}')">إلغاء الصلاحية</button>
      </div>
    `).join("");
  }

  // قائمة الحسابات المسجلة في لوحة المطور
  const regList = document.getElementById("registeredUsersList");
  if (regList) {
    regList.innerHTML = users.map(u => `
      <div class="user-row">
        <div>
          <strong>${u.name}</strong> - رقم: <span>${u.phone}</span> - كلمة المرور: <span>${u.pass}</span>
          <br><small>الرتبة: ${RANK_NAMES[u.rankLevel]}</small>
        </div>
        <button class="btn-small-del" onclick="deleteAccountByDev('${u.phone}')">حذف</button>
      </div>
    `).join("");
  }

  // الملف الشخصي
  const profileDetails = document.getElementById("profileDetails");
  if (profileDetails && currentUser) {
    profileDetails.innerHTML = `
      <p><strong>الاسم:</strong> ${currentUser.name}</p>
      <p><strong>رقم الهاتف:</strong> ${currentUser.phone}</p>
      <p><strong>الرتبة:</strong> ${RANK_NAMES[currentUser.rankLevel]}</p>
      <p><strong>الرصيد في البنك:</strong> ${currentUser.balance || 0} نقطة</p>
      <p><strong>مسؤول حساب:</strong> ${currentUser.isAccountOfficer ? "نعم" : "لا"}</p>
    `;
  }

  renderAdminChat();
}

// تشغيل عند التحميل
window.addEventListener("DOMContentLoaded", () => {
  initStorage();
  updateUIByPermissions();
  renderAllData();
});
