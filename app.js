import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {
  getFirestore,
  doc,
  getDoc,
  setDoc,
  updateDoc,
  collection,
  addDoc,
  onSnapshot,
  query,
  orderBy,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

// إعدادات Firebase الخاصة بمشروعك (استبدل القيم ببيانات مشروعك الفعلية)
const firebaseConfig = {
  apiKey: "YOUR_API_KEY",
  authDomain: "YOUR_PROJECT.firebaseapp.com",
  projectId: "YOUR_PROJECT_ID",
  storageBucket: "YOUR_PROJECT.appspot.com",
  messagingSenderId: "YOUR_SENDER_ID",
  appId: "YOUR_APP_ID"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

// تعريف مستويات الرتب
// 0 = عضو عادي
// 1 = جندي / فارس
// 2 = قائد فرقة
// 3 = حامل بيرق (الحد الأدنى لدخول جروب الأدمن)
// 4 = نائب قائد
// 5 = مستشار الإمبراطورية
// 6 = إمبراطور / قيادة عليا
// 99 = مطور النظام
const RANK_NAMES = {
  0: "عضو عادي",
  1: "جندي / فارس",
  2: "قائد فرقة",
  3: "حامل بيرق",
  4: "نائب قائد",
  5: "مستشار الإمبراطورية",
  6: "قيادة عليا",
  99: "مطور النظام"
};

let currentUser = null;

// التحكم في القائمة الجانبية
const sidebar = document.getElementById("sidebar");
const overlay = document.getElementById("sidebar-overlay");

document.getElementById("menu-toggle").addEventListener("click", () => {
  sidebar.classList.add("open");
  overlay.classList.add("active");
});

function closeSidebar() {
  sidebar.classList.remove("open");
  overlay.classList.remove("active");
}

document.getElementById("close-sidebar").addEventListener("click", closeSidebar);
overlay.addEventListener("click", closeSidebar);

// التنقل بين الأقسام مع التحقق من الصلاحيات
window.navigateTo = function (sectionId) {
  closeSidebar();

  if (!currentUser && sectionId !== "login") {
    showSection("login");
    return;
  }

  const rankLevel = Number(currentUser?.rankLevel || 0);
  const isAccountant = Boolean(currentUser?.isAccountant);

  // منع الأعضاء العاديين (رتبة 0) من دخول قسم الاستمارات
  if (sectionId === "forms" && rankLevel < 1) {
    alert("قسم الاستمارات مخصص لأصحاب الرتب فقط.");
    return;
  }

  // منع من هم دون حامل بيرق (رتبة أقل من 3) من دخول جروب الأدمن
  if (sectionId === "admin-group" && rankLevel < 3) {
    alert("جروب الأدمن متاح من رتبة حامل بيرق فما فوق فقط.");
    return;
  }

  // لوحة تحكم الإمبراطورية متاحة للقيادة (5 فأعلى) أو مسؤول الحساب أو المطور
  if (sectionId === "empire-panel" && rankLevel < 5 && !isAccountant) {
    alert("ليس لديك صلاحية الوصول إلى لوحة تحكم الإمبراطورية.");
    return;
  }

  // لوحة تحكم المطور متاحة للمطور (99) فقط
  if (sectionId === "dev-panel" && rankLevel !== 99) {
    alert("هذه اللوحة مخصصة للمطور فقط.");
    return;
  }

  showSection(sectionId);
};

function showSection(sectionId) {
  document.querySelectorAll(".page-section").forEach((sec) => {
    sec.classList.add("hidden");
  });
  const target = document.getElementById(`section-${sectionId}`);
  if (target) target.classList.remove("hidden");
}

// تطبيق الصلاحيات على القائمة الجانبية والواجهة
function applyPermissions(user) {
  const rankLevel = Number(user.rankLevel || 0);
  const isAccountant = Boolean(user.isAccountant);

  // 1. الرتب، النقابات، القوانين، البنك، الصحيفة -> ظاهرة للجميع بما فيهم الأعضاء العاديون (افتراضياً ظاهرة)

  // 2. قسم الاستمارات -> يظهر للرتب كلها (rankLevel >= 1) ويختفي للأعضاء العاديين (0)
  const navForms = document.getElementById("nav-forms");
  if (rankLevel >= 1) {
    navForms.classList.remove("hidden");
  } else {
    navForms.classList.add("hidden");
  }

  // 3. جروب الأدمن -> يظهر للرتب من حامل بيرق (rankLevel >= 3) فما فوق
  const navAdminGroup = document.getElementById("nav-admin-group");
  if (rankLevel >= 3) {
    navAdminGroup.classList.remove("hidden");
  } else {
    navAdminGroup.classList.add("hidden");
  }

  // 4. لوحة تحكم الإمبراطورية -> تظهر للقيادة العليا أو مسؤول الحساب
  const navEmpirePanel = document.getElementById("nav-empire-panel");
  if (rankLevel >= 5 || isAccountant) {
    navEmpirePanel.classList.remove("hidden");
  } else {
    navEmpirePanel.classList.add("hidden");
  }

  // 5. لوحة تحكم المطور -> تظهر للمطور فقط
  const navDevPanel = document.getElementById("nav-dev-panel");
  if (rankLevel === 99) {
    navDevPanel.classList.remove("hidden");
  } else {
    navDevPanel.classList.add("hidden");
  }

  // تحديث بيانات الملف الشخصي
  document.getElementById("profile-name").textContent = user.name || "عضو";
  document.getElementById("profile-phone").textContent = `رقم الهاتف: ${user.phone}`;
  document.getElementById("profile-rank-badge").textContent = RANK_NAMES[rankLevel] || "عضو عادي";
  document.getElementById("user-bank-balance").textContent = `${user.balance || 0} عملة ذهبية`;

  const accBadge = document.getElementById("profile-accountant-badge");
  if (isAccountant) {
    accBadge.classList.remove("hidden");
  } else {
    accBadge.classList.add("hidden");
  }
}

// تسجيل الدخول بالرقم وكلمة المرور (بدون الحاجة لإنشاء حساب من طرف المستخدم)
document.getElementById("login-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const phone = document.getElementById("login-phone").value.trim();
  const password = document.getElementById("login-password").value.trim();
  const errorEl = document.getElementById("login-error");
  errorEl.textContent = "";

  // حساب المطور الافتراضي للطوارئ والدخول الأول
  if (phone === "201117092028" && password === "zenfar1357924682058") {
    currentUser = {
      phone: "201117092028",
      name: "مطور الإمبراطورية",
      rankLevel: 99,
      isAccountant: true,
      balance: 999999
    };
    localStorage.setItem("elite_user_phone", phone);
    await setDoc(doc(db, "users", phone), currentUser, { merge: true });
    initAppAfterLogin();
    return;
  }

  try {
    const userRef = doc(db, "users", phone);
    const userSnap = await getDoc(userRef);

    if (!userSnap.exists()) {
      errorEl.textContent = "هذا الرقم غير مسجل. تواصل مع المطور لتسجيل حسابك.";
      return;
    }

    const userData = userSnap.data();
    if (userData.password !== password) {
      errorEl.textContent = "كلمة المرور غير صحيحة.";
      return;
    }

    currentUser = { phone, ...userData };
    localStorage.setItem("elite_user_phone", phone);
    initAppAfterLogin();
  } catch (err) {
    console.error(err);
    errorEl.textContent = "حدث خطأ أثناء الاتصال بقاعدة البيانات.";
  }
});

// تسجيل حساب جديد من لوحة تحكم المطور بالرقم وكلمة المرور
document.getElementById("dev-create-user-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  if (Number(currentUser?.rankLevel) !== 99) return;

  const name = document.getElementById("new-user-name").value.trim();
  const phone = document.getElementById("new-user-phone").value.trim();
  const password = document.getElementById("new-user-password").value.trim();
  const rankLevel = Number(document.getElementById("new-user-rank").value);

  try {
    await setDoc(doc(db, "users", phone), {
      name,
      phone,
      password,
      rankLevel,
      isAccountant: false,
      balance: 0,
      createdAt: serverTimestamp()
    });
    alert(`تم تسجيل حساب (${name}) بنجاح. يمكنه الآن الدخول مباشرة برقم الهاتف وكلمة المرور.`);
    e.target.reset();
  } catch (err) {
    console.error(err);
    alert("حدث خطأ أثناء إنشاء الحساب.");
  }
});

// تعيين مسؤول عن الحساب في لوحة تحكم الإمبراطورية
document.getElementById("assign-accountant-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const phone = document.getElementById("accountant-phone").value.trim();
  const status = document.getElementById("accountant-status").value === "true";

  try {
    const userRef = doc(db, "users", phone);
    const snap = await getDoc(userRef);
    if (!snap.exists()) {
      alert("رقم الهاتف غير موجود في قاعدة البيانات.");
      return;
    }

    await updateDoc(userRef, { isAccountant: status });
    alert(status ? "تم تعيين العضو كمسؤول عن الحساب بنجاح." : "تم إلغاء صلاحية مسؤول الحساب.");
    e.target.reset();
  } catch (err) {
    console.error(err);
    alert("فشل تحديث صلاحية مسؤول الحساب.");
  }
});

// تحديث رصيد عضو (صلاحية مسؤول الحساب)
document.getElementById("update-balance-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const phone = document.getElementById("target-balance-phone").value.trim();
  const amount = Number(document.getElementById("target-balance-amount").value);

  try {
    const userRef = doc(db, "users", phone);
    const snap = await getDoc(userRef);
    if (!snap.exists()) {
      alert("العضو غير موجود.");
      return;
    }

    await updateDoc(userRef, { balance: amount });
    alert("تم تحديث رصيد العضو بنجاح.");
    e.target.reset();
  } catch (err) {
    console.error(err);
    alert("حدث خطأ أثناء تحديث الرصيد.");
  }
});

// إرسال استمارة (للرتب فقط)
document.getElementById("rank-application-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  if (Number(currentUser?.rankLevel || 0) < 1) return;

  const type = document.getElementById("form-type").value;
  const details = document.getElementById("form-details").value.trim();

  await addDoc(collection(db, "forms"), {
    senderName: currentUser.name,
    senderPhone: currentUser.phone,
    rankName: RANK_NAMES[currentUser.rankLevel],
    type,
    details,
    createdAt: serverTimestamp()
  });

  alert("تم إرسال الاستمارة بنجاح.");
  e.target.reset();
});

// جروب الأدمن (رسائل فورية لحاملي البيرق فما فوق)
document.getElementById("admin-chat-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  if (Number(currentUser?.rankLevel || 0) < 3) return;

  const input = document.getElementById("admin-chat-input");
  const text = input.value.trim();
  if (!text) return;

  await addDoc(collection(db, "admin_chat"), {
    sender: currentUser.name,
    rank: RANK_NAMES[currentUser.rankLevel],
    text,
    createdAt: serverTimestamp()
  });

  input.value = "";
});

// نشر خبر في الصحيفة
document.getElementById("add-news-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const title = document.getElementById("news-title").value.trim();
  const content = document.getElementById("news-content").value.trim();

  await addDoc(collection(db, "newspaper"), {
    title,
    content,
    author: currentUser.name,
    createdAt: serverTimestamp()
  });

  alert("تم نشر الخبر في الصحيفة.");
  e.target.reset();
});

// تحميل البيانات الحية بعد الدخول
function initAppAfterLogin() {
  applyPermissions(currentUser);
  showSection("ranks");
  loadStaticAndLiveSections();
}

function loadStaticAndLiveSections() {
  // عرض الرتب الأساسية
  const ranksGrid = document.getElementById("ranks-grid");
  ranksGrid.innerHTML = Object.entries(RANK_NAMES)
    .filter(([lvl]) => Number(lvl) < 99)
    .map(
      ([lvl, title]) => `
      <div class="card">
        <h3>${title}</h3>
        <p class="muted-text">المستوى التنظيمي: ${lvl}</p>
      </div>
    `
    )
    .join("");

  // عرض النقابات
  document.getElementById("guilds-grid").innerHTML = `
    <div class="card"><h3>نقابة الفرسان</h3><p class="muted-text">مختصة بالمهام القتالية والتحديات.</p></div>
    <div class="card"><h3>نقابة الحكماء</h3><p class="muted-text">مختصة بالتخطيط وإدارة الفعاليات.</p></div>
  `;

  // عرض القوانين
  document.getElementById("rules-list").innerHTML = `
    <div class="card"><h3>القانون الأول</h3><p>الالتزام بالاحترام المتبادل بين جميع الأعضاء والرتب.</p></div>
    <div class="card"><h3>القانون الثاني</h3><p>تنفيذ أوامر القيادة وحاملي البيرق في المهام الرسمية.</p></div>
  `;

  // الاستماع المباشر للصحيفة
  onSnapshot(query(collection(db, "newspaper"), orderBy("createdAt", "desc")), (snap) => {
    const newsGrid = document.getElementById("news-grid");
    newsGrid.innerHTML = "";
    snap.forEach((docSnap) => {
      const d = docSnap.data();
      newsGrid.innerHTML += `
        <div class="card">
          <h3>${d.title}</h3>
          <p>${d.content}</p>
          <small class="muted-text">بواسطة: ${d.author}</small>
        </div>
      `;
    });
  });

  // الاستماع المباشر لجروب الأدمن
  if (Number(currentUser.rankLevel) >= 3) {
    onSnapshot(query(collection(db, "admin_chat"), orderBy("createdAt", "asc")), (snap) => {
      const box = document.getElementById("admin-chat-messages");
      box.innerHTML = "";
      snap.forEach((docSnap) => {
        const m = docSnap.data();
        box.innerHTML += `
          <div class="chat-msg">
            <strong>${m.sender} (${m.rank}):</strong>
            <p>${m.text}</p>
          </div>
        `;
      });
      box.scrollTop = box.scrollHeight;
    });
  }

  // الاستماع المباشر لقائمة الحسابات للمطور ومسؤولي الحساب
  onSnapshot(collection(db, "users"), (snap) => {
    const devList = document.getElementById("dev-users-list");
    const accList = document.getElementById("accountants-list");
    if (devList) devList.innerHTML = "";
    if (accList) accList.innerHTML = "<h4>المسؤولون المعينون حالياً:</h4>";

    snap.forEach((docSnap) => {
      const u = docSnap.data();
      if (devList) {
        devList.innerHTML += `
          <div class="card">
            <h4>${u.name}</h4>
            <p>الرقم: ${u.phone}</p>
            <p>كلمة المرور: ${u.password || "---"}</p>
            <p>الرتبة: ${RANK_NAMES[u.rankLevel] || "عضو عادي"}</p>
            <p>مسؤول حساب: ${u.isAccountant ? "نعم" : "لا"}</p>
          </div>
        `;
      }
      if (accList && u.isAccountant) {
        accList.innerHTML += `<span class="badge gold-badge">${u.name} (${u.phone})</span>`;
      }
    });
  });
}

// تسجيل الخروج
document.getElementById("logout-btn").addEventListener("click", () => {
  localStorage.removeItem("elite_user_phone");
  currentUser = null;
  location.reload();
});

// استعادة الجلسة عند تحديث الصفحة
window.addEventListener("DOMContentLoaded", async () => {
  const savedPhone = localStorage.getItem("elite_user_phone");
  if (!savedPhone) {
    showSection("login");
    return;
  }

  try {
    const snap = await getDoc(doc(db, "users", savedPhone));
    if (snap.exists()) {
      currentUser = { phone: savedPhone, ...snap.data() };
      initAppAfterLogin();
    } else {
      showSection("login");
    }
  } catch {
    showSection("login");
  }
});

window.closeModal = function () {
  document.getElementById("rank-modal").classList.add("hidden");
};
