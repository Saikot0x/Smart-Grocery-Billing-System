/* ============================================================
   app.js — shared utilities used across every admin page
   ============================================================ */

// ---------- Toast ----------
function toast(message, type = "ok") {
  let stack = document.querySelector(".toast-stack");
  if (!stack) {
    stack = document.createElement("div");
    stack.className = "toast-stack";
    document.body.appendChild(stack);
  }
  const el = document.createElement("div");
  el.className = "toast" + (type === "error" ? " error" : "");
  el.textContent = message;
  stack.appendChild(el);
  setTimeout(() => el.remove(), 3200);
}

// ---------- Formatting ----------
function money(n) {
  const v = Number(n) || 0;
  return "৳" + v.toLocaleString("en-BD", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function formatDate(d) {
  const date = d instanceof Date ? d : new Date(d);
  return date.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
}

function formatDateTime(d) {
  const date = d instanceof Date ? d : new Date(d);
  return date.toLocaleString("en-GB", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

function todayStr() {
  return new Date().toISOString().slice(0, 10);
}

// ---------- Auth guard ----------
// Call on every protected page. Redirects to login.html if not signed in.
function requireAuth(onReady) {
  auth.onAuthStateChanged((user) => {
    if (!user) {
      window.location.href = "login.html";
      return;
    }
    const nameEl = document.getElementById("currentUserName");
    if (nameEl) nameEl.textContent = user.email;
    const avatarEl = document.getElementById("currentUserAvatar");
    if (avatarEl) avatarEl.textContent = user.email.charAt(0).toUpperCase();
    if (typeof onReady === "function") onReady(user);
  });
}

// Call on login.html — if already signed in, skip straight to dashboard.
function redirectIfLoggedIn() {
  auth.onAuthStateChanged((user) => {
    if (user) window.location.href = "dashboard.html";
  });
}

// ---------- Sidebar / nav wiring (runs on every page with .shell) ----------
document.addEventListener("DOMContentLoaded", () => {
  const toggle = document.getElementById("menuToggle");
  const sidebar = document.querySelector(".sidebar");
  if (toggle && sidebar) {
    toggle.addEventListener("click", () => sidebar.classList.toggle("open"));
  }

  const logoutBtn = document.getElementById("logoutBtn");
  if (logoutBtn) {
    logoutBtn.addEventListener("click", () => {
      auth.signOut().then(() => (window.location.href = "login.html"));
    });
  }

  // Mark active nav link based on current filename
  const current = window.location.pathname.split("/").pop() || "dashboard.html";
  document.querySelectorAll(".nav-link").forEach((link) => {
    if (link.getAttribute("href") === current) link.classList.add("active");
  });
});

// ---------- Small generic helpers ----------
function el(html) {
  const t = document.createElement("template");
  t.innerHTML = html.trim();
  return t.content.firstElementChild;
}

function openModal(id) {
  document.getElementById(id).classList.add("open");
}
function closeModal(id) {
  document.getElementById(id).classList.remove("open");
}

function escapeHtml(str) {
  const d = document.createElement("div");
  d.textContent = str == null ? "" : String(str);
  return d.innerHTML;
}

// Simple client-side search filter for tables: pass input id + row selector
function wireTableSearch(inputId, rowSelector, matchFn) {
  const input = document.getElementById(inputId);
  if (!input) return;
  input.addEventListener("input", () => {
    const q = input.value.trim().toLowerCase();
    document.querySelectorAll(rowSelector).forEach((row) => {
      const visible = matchFn(row, q);
      row.style.display = visible ? "" : "none";
    });
  });
}
