import {
  api,
  clearAuthSession,
  getStoredToken,
  getStoredUser,
  saveAuthSession,
} from "./api.js";
import { icons } from "./icons.js";

const appRoot = document.getElementById("app");
const modalRoot = document.getElementById("modal-root");
const toastRoot = document.getElementById("toast-root");

const state = {
  searchTopbar: "",
  hewanFilter: { q: "", status: "Semua Status" },
  adopterFilter: { q: "" },
  adopsiFilter: { q: "", status: "Semua Status" },
  hewanList: [],
  adopterList: [],
  adopsiList: [],
  kpi: { totalHewan: 0, totalAdopter: 0, adopsiDisetujui: 0 },
};

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function showToast(message, type = "success") {
  const el = document.createElement("div");
  el.className = `toast ${type}`;
  el.textContent = message;
  toastRoot.appendChild(el);
  setTimeout(() => {
    el.remove();
  }, 3500);
}

function closeModal() {
  modalRoot.innerHTML = "";
}

function openModal({ title, bodyHtml, footerHtml, onMount }) {
  modalRoot.innerHTML = `
    <div class="modal-backdrop" id="modal-backdrop">
      <div class="modal-card" role="dialog" aria-modal="true" aria-labelledby="modal-title">
        <div class="modal-header">
          <h3 class="modal-title" id="modal-title">${escapeHtml(title)}</h3>
          <button type="button" class="btn-icon" id="modal-close-btn" aria-label="Tutup">${icons.close}</button>
        </div>
        <div class="modal-body">${bodyHtml}</div>
        ${footerHtml ? `<div class="modal-footer">${footerHtml}</div>` : ""}
      </div>
    </div>
  `;

  document.getElementById("modal-close-btn").addEventListener("click", closeModal);
  document.getElementById("modal-backdrop").addEventListener("click", (e) => {
    if (e.target.id === "modal-backdrop") closeModal();
  });
  if (onMount) onMount();
}

function getBadgeClass(status) {
  const normalized = String(status || "").toLowerCase();
  if (normalized === "tersedia") return "badge-tersedia";
  if (normalized === "diadopsi") return "badge-diadopsi";
  if (normalized === "menunggu") return "badge-menunggu";
  if (normalized === "disetujui") return "badge-disetujui";
  if (normalized === "dibatalkan") return "badge-dibatalkan";
  return "badge-aktif";
}

function renderBadge(status) {
  return `<span class="badge ${getBadgeClass(status)}">${escapeHtml(status)}</span>`;
}

function getCurrentRoute() {
  const path = window.location.pathname || "/";
  if (path === "/" || path === "") {
    return getStoredToken() ? "/dashboard" : "/login";
  }
  return path;
}

function navigate(path) {
  if (window.location.pathname !== path) {
    window.history.pushState({}, "", path);
  }
  renderRoute();
}

function requireAuth() {
  if (!getStoredToken()) {
    navigate("/login");
    return false;
  }
  return true;
}

function attachPasswordToggles(container) {
  container.querySelectorAll("[data-toggle-password]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const targetId = btn.getAttribute("data-toggle-password");
      const input = document.getElementById(targetId);
      if (!input) return;
      const isHidden = input.type === "password";
      input.type = isHidden ? "text" : "password";
      btn.innerHTML = isHidden ? icons.eyeOff : icons.eye;
    });
  });
}

// ==================== PAGE 1: LOGIN ====================
function renderLoginPage() {
  appRoot.innerHTML = `
    <main class="auth-page">
      <section class="auth-card">
        <div class="auth-brand">
          <div class="auth-brand-icon">${icons.paw}</div>
          <div class="auth-brand-text">
            <span class="auth-brand-name">PawCloud</span>
            <span class="auth-brand-subtitle">Sistem Manajemen Adopsi Hewan</span>
          </div>
        </div>

        <h1 class="auth-heading">Masuk ke Akun</h1>

        <form class="auth-form" id="login-form">
          <div class="form-group">
            <label class="form-label" for="login-email">Email</label>
            <div class="input-wrapper">
              <span class="input-icon-left">${icons.mail}</span>
              <input
                id="login-email"
                name="email"
                type="email"
                class="form-input has-left-icon"
                placeholder="nama@email.com"
                required
              />
            </div>
          </div>

          <div class="form-group">
            <label class="form-label" for="login-password">Kata Sandi</label>
            <div class="input-wrapper">
              <span class="input-icon-left">${icons.lock}</span>
              <input
                id="login-password"
                name="kataSandi"
                type="password"
                class="form-input has-left-icon has-right-icon"
                placeholder="••••••••"
                required
              />
              <button
                type="button"
                class="input-toggle-btn"
                data-toggle-password="login-password"
                aria-label="Tampilkan kata sandi"
              >${icons.eye}</button>
            </div>
          </div>

          <div class="auth-options-row">
            <label class="checkbox-label">
              <input type="checkbox" id="login-remember" checked />
              <span>Ingat saya</span>
            </label>
            <a href="#lupa-sandi" id="forgot-password-link" class="forgot-link">Lupa kata sandi?</a>
          </div>

          <button type="submit" class="btn btn-primary btn-full" id="login-submit-btn">Masuk</button>
        </form>

        <div class="demo-hint">
          <span>Demo: <strong>admin@pawcloud.app</strong> / <strong>admin123</strong></span>
          <button type="button" class="btn btn-outline btn-sm" id="fill-demo-btn">Isi Demo</button>
        </div>

        <div class="auth-footer">
          Belum punya akun? <a href="/register" data-nav="/register">Daftar di sini</a>
        </div>
      </section>
    </main>
  `;

  attachPasswordToggles(appRoot);

  document.getElementById("fill-demo-btn").addEventListener("click", () => {
    document.getElementById("login-email").value = "admin@pawcloud.app";
    document.getElementById("login-password").value = "admin123";
  });

  document.getElementById("forgot-password-link").addEventListener("click", (e) => {
    e.preventDefault();
    showToast("Silakan hubungi Admin Shelter untuk mereset kata sandi akun Anda.", "warning");
  });

  appRoot.querySelector("[data-nav='/register']").addEventListener("click", (e) => {
    e.preventDefault();
    navigate("/register");
  });

  document.getElementById("login-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const btn = document.getElementById("login-submit-btn");
    const email = document.getElementById("login-email").value.trim();
    const kataSandi = document.getElementById("login-password").value;
    const remember = document.getElementById("login-remember").checked;

    btn.disabled = true;
    btn.textContent = "Memverifikasi...";
    try {
      const res = await api.login({ email, kataSandi });
      saveAuthSession(res.token, res.user, remember);
      showToast(`Selamat datang, ${res.user.namaLengkap}!`);
      navigate("/dashboard");
    } catch (err) {
      showToast(err.message, "error");
      btn.disabled = false;
      btn.textContent = "Masuk";
    }
  });
}

// ==================== PAGE 2: REGISTER ====================
function renderRegisterPage() {
  appRoot.innerHTML = `
    <main class="auth-page">
      <section class="auth-card">
        <div class="auth-brand">
          <div class="auth-brand-icon">${icons.paw}</div>
          <div class="auth-brand-text">
            <span class="auth-brand-name">PawCloud</span>
          </div>
        </div>

        <h1 class="auth-heading">Pendaftaran Akun</h1>
        <p class="auth-subheading">Silakan lengkapi data untuk membuat akun Anda.</p>

        <form class="auth-form" id="register-form">
          <div class="form-group">
            <label class="form-label" for="reg-nama">Nama Lengkap</label>
            <div class="input-wrapper">
              <span class="input-icon-left">${icons.user}</span>
              <input
                id="reg-nama"
                name="namaLengkap"
                type="text"
                class="form-input has-left-icon"
                placeholder="Masukkan nama lengkap Anda"
                required
              />
            </div>
          </div>

          <div class="form-group">
            <label class="form-label" for="reg-email">Email</label>
            <div class="input-wrapper">
              <span class="input-icon-left">${icons.mail}</span>
              <input
                id="reg-email"
                name="email"
                type="email"
                class="form-input has-left-icon"
                placeholder="contoh@email.com"
                required
              />
            </div>
          </div>

          <div class="form-group">
            <label class="form-label" for="reg-telp">Nomor Telepon</label>
            <div class="input-wrapper">
              <span class="input-icon-left">${icons.phone}</span>
              <input
                id="reg-telp"
                name="nomorTelepon"
                type="tel"
                class="form-input has-left-icon"
                placeholder="08xxxxxxxxxx"
                required
              />
            </div>
          </div>

          <div class="form-group">
            <label class="form-label" for="reg-peran">Peran</label>
            <div class="input-wrapper">
              <span class="input-icon-left">${icons.user}</span>
              <select id="reg-peran" name="peran" class="select-dropdown has-left-icon">
                <option value="Calon Adopter">Calon Adopter</option>
                <option value="Admin Shelter">Admin Shelter</option>
              </select>
            </div>
          </div>

          <div class="form-group">
            <label class="form-label" for="reg-password">Kata Sandi</label>
            <div class="input-wrapper">
              <span class="input-icon-left">${icons.lock}</span>
              <input
                id="reg-password"
                name="kataSandi"
                type="password"
                class="form-input has-left-icon has-right-icon"
                placeholder="Masukkan kata sandi"
                minlength="6"
                required
              />
              <button
                type="button"
                class="input-toggle-btn"
                data-toggle-password="reg-password"
                aria-label="Tampilkan kata sandi"
              >${icons.eye}</button>
            </div>
          </div>

          <button type="submit" class="btn btn-primary btn-full" id="reg-submit-btn">Daftar Sekarang</button>
        </form>

        <div class="auth-footer">
          Sudah punya akun? <a href="/login" data-nav="/login">Masuk</a>
        </div>
      </section>
    </main>
  `;

  attachPasswordToggles(appRoot);

  appRoot.querySelector("[data-nav='/login']").addEventListener("click", (e) => {
    e.preventDefault();
    navigate("/login");
  });

  document.getElementById("register-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const btn = document.getElementById("reg-submit-btn");
    const payload = {
      namaLengkap: document.getElementById("reg-nama").value.trim(),
      email: document.getElementById("reg-email").value.trim(),
      nomorTelepon: document.getElementById("reg-telp").value.trim(),
      peran: document.getElementById("reg-peran").value,
      kataSandi: document.getElementById("reg-password").value,
    };

    btn.disabled = true;
    btn.textContent = "Mendaftarkan...";
    try {
      await api.register(payload);
      showToast("Akun berhasil dibuat! Silakan masuk.");
      navigate("/login");
    } catch (err) {
      showToast(err.message, "error");
      btn.disabled = false;
      btn.textContent = "Daftar Sekarang";
    }
  });
}

// ==================== SHARED 2-COLUMN SHELL ====================
function renderAppShell({ activeNav, title, contentHtml, onTopbarSearch }) {
  const user = getStoredUser() || { namaLengkap: "Admin Shelter", peran: "Admin Shelter" };
  const initials = (user.namaLengkap || "AS")
    .split(" ")
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || "")
    .join("");

  const navItems = [
    { id: "/dashboard", label: "Dashboard", icon: icons.dashboard },
    { id: "/hewan", label: "Data Hewan", icon: icons.hewan },
    { id: "/adopter", label: "Data Adopter", icon: icons.adopter },
    { id: "/adopsi", label: "Transaksi Adopsi", icon: icons.adopsi },
  ];

  appRoot.innerHTML = `
    <div class="app-shell">
      <aside class="sidebar">
        <div class="sidebar-brand">
          ${icons.paw}
          <span class="sidebar-brand-name">PawCloud</span>
        </div>

        <nav class="sidebar-nav" aria-label="Menu Utama">
          ${navItems
            .map(
              (item) => `
              <button
                type="button"
                class="sidebar-link ${activeNav === item.id ? "active" : ""}"
                data-nav="${item.id}"
              >
                ${item.icon}
                <span>${item.label}</span>
              </button>
            `
            )
            .join("")}
        </nav>

        <div class="sidebar-footer">
          <button type="button" class="sidebar-link" id="logout-btn">
            ${icons.logout}
            <span>Keluar</span>
          </button>
        </div>
      </aside>

      <div class="main-area">
        <header class="topbar">
          <h1 class="topbar-title">${escapeHtml(title)}</h1>
          <div class="topbar-right">
            <div class="search-bar">
              <input
                type="search"
                id="topbar-search"
                placeholder="Search"
                value="${escapeHtml(state.searchTopbar)}"
                aria-label="Pencarian cepat"
              />
              <span class="search-icon">${icons.search}</span>
            </div>
            <div class="user-badge" title="${escapeHtml(user.email || "")}">
              <div class="user-avatar">${escapeHtml(initials)}</div>
              <span class="user-badge-text">${escapeHtml(user.namaLengkap || user.peran)}</span>
            </div>
          </div>
        </header>

        <main class="content-grid" id="page-content">
          ${contentHtml}
        </main>
      </div>
    </div>
  `;

  appRoot.querySelectorAll("[data-nav]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.searchTopbar = "";
      navigate(btn.getAttribute("data-nav"));
    });
  });

  document.getElementById("logout-btn").addEventListener("click", async () => {
    try {
      await api.logout();
    } catch {
      // tetap bersihkan sesi lokal jika server unreachable
    }
    clearAuthSession();
    showToast("Anda telah keluar dari sistem.");
    navigate("/login");
  });

  const topSearch = document.getElementById("topbar-search");
  topSearch.addEventListener("input", (e) => {
    state.searchTopbar = e.target.value;
    if (onTopbarSearch) onTopbarSearch(state.searchTopbar);
  });
}

// ==================== MODALS: HEWAN & ADOPTER & ADOPSI ====================
function openHewanModal(existingPet = null, onSaved) {
  const isEdit = Boolean(existingPet);
  openModal({
    title: isEdit ? `Edit Data Hewan (${existingPet.id})` : "Tambah Hewan Baru",
    bodyHtml: `
      <form id="hewan-modal-form" class="auth-form" style="margin-top:0;">
        <div class="form-group">
          <label class="form-label" for="pet-nama">Nama Hewan</label>
          <input id="pet-nama" class="form-input" value="${escapeHtml(existingPet?.nama || "")}" placeholder="Contoh: Bella" required />
        </div>
        <div class="form-group">
          <label class="form-label" for="pet-jenis">Jenis</label>
          <select id="pet-jenis" class="select-dropdown">
            <option value="Kucing" ${existingPet?.jenis === "Kucing" ? "selected" : ""}>Kucing</option>
            <option value="Anjing" ${existingPet?.jenis === "Anjing" ? "selected" : ""}>Anjing</option>
            <option value="Kelinci" ${existingPet?.jenis === "Kelinci" ? "selected" : ""}>Kelinci</option>
            <option value="Lainnya" ${existingPet?.jenis === "Lainnya" ? "selected" : ""}>Lainnya</option>
          </select>
        </div>
        <div class="form-group">
          <label class="form-label" for="pet-usia">Usia</label>
          <input id="pet-usia" class="form-input" value="${escapeHtml(existingPet?.usia || "")}" placeholder="Contoh: 1 Tahun" required />
        </div>
        <div class="form-group">
          <label class="form-label" for="pet-status">Status</label>
          <select id="pet-status" class="select-dropdown">
            <option value="Tersedia" ${existingPet?.status !== "Diadopsi" ? "selected" : ""}>Tersedia</option>
            <option value="Diadopsi" ${existingPet?.status === "Diadopsi" ? "selected" : ""}>Diadopsi</option>
          </select>
        </div>
      </form>
    `,
    footerHtml: `
      <button type="button" class="btn btn-outline" id="cancel-hewan-btn">Batal</button>
      <button type="button" class="btn btn-primary" id="save-hewan-btn">Simpan</button>
    `,
    onMount: () => {
      document.getElementById("cancel-hewan-btn").addEventListener("click", closeModal);
      document.getElementById("save-hewan-btn").addEventListener("click", async () => {
        const payload = {
          nama: document.getElementById("pet-nama").value.trim(),
          jenis: document.getElementById("pet-jenis").value,
          usia: document.getElementById("pet-usia").value.trim(),
          status: document.getElementById("pet-status").value,
        };
        try {
          if (isEdit) {
            await api.updateHewan(existingPet.id, payload);
            showToast("Data hewan berhasil diperbarui.");
          } else {
            await api.createHewan(payload);
            showToast("Hewan baru berhasil ditambahkan.");
          }
          closeModal();
          if (onSaved) onSaved();
        } catch (err) {
          showToast(err.message, "error");
        }
      });
    },
  });
}

function openAdopterModal(existingAdopter = null, onSaved) {
  const isEdit = Boolean(existingAdopter);
  openModal({
    title: isEdit ? `Edit Calon Adopter (${existingAdopter.id})` : "Tambah Calon Adopter",
    bodyHtml: `
      <form id="adopter-modal-form" class="auth-form" style="margin-top:0;">
        <div class="form-group">
          <label class="form-label" for="adopter-nama">Nama Lengkap</label>
          <input id="adopter-nama" class="form-input" value="${escapeHtml(existingAdopter?.namaLengkap || "")}" placeholder="Contoh: Budi Santoso" required />
        </div>
        <div class="form-group">
          <label class="form-label" for="adopter-telp">No. Telepon</label>
          <input id="adopter-telp" class="form-input" value="${escapeHtml(existingAdopter?.noTelepon || "")}" placeholder="0812-3456-7890" required />
        </div>
        <div class="form-group">
          <label class="form-label" for="adopter-alamat">Alamat</label>
          <input id="adopter-alamat" class="form-input" value="${escapeHtml(existingAdopter?.alamat || "")}" placeholder="Contoh: Bandung" required />
        </div>
      </form>
    `,
    footerHtml: `
      <button type="button" class="btn btn-outline" id="cancel-adopter-btn">Batal</button>
      <button type="button" class="btn btn-primary" id="save-adopter-btn">Simpan</button>
    `,
    onMount: () => {
      document.getElementById("cancel-adopter-btn").addEventListener("click", closeModal);
      document.getElementById("save-adopter-btn").addEventListener("click", async () => {
        const payload = {
          namaLengkap: document.getElementById("adopter-nama").value.trim(),
          noTelepon: document.getElementById("adopter-telp").value.trim(),
          alamat: document.getElementById("adopter-alamat").value.trim(),
        };
        try {
          if (isEdit) {
            await api.updateAdopter(existingAdopter.id, payload);
            showToast("Data adopter berhasil diperbarui.");
          } else {
            await api.createAdopter(payload);
            showToast("Calon adopter berhasil ditambahkan.");
          }
          closeModal();
          if (onSaved) onSaved();
        } catch (err) {
          showToast(err.message, "error");
        }
      });
    },
  });
}

async function openAjukanAdopsiModal(onSaved) {
  try {
    const [hewanRes, adopterRes] = await Promise.all([api.getHewan(), api.getAdopter()]);
    const hewanTersedia = hewanRes.data.filter((h) => h.status === "Tersedia");
    const adopters = adopterRes.data;

    if (hewanTersedia.length === 0) {
      showToast("Tidak ada hewan berstatus Tersedia saat ini.", "warning");
      return;
    }
    if (adopters.length === 0) {
      showToast("Belum ada data calon adopter terdaftar.", "warning");
      return;
    }

    openModal({
      title: "Ajukan Transaksi Adopsi",
      bodyHtml: `
        <div class="auth-form" style="margin-top:0;">
          <div class="form-group">
            <label class="form-label" for="trx-hewan">Pilih Hewan (Tersedia)</label>
            <select id="trx-hewan" class="select-dropdown">
              ${hewanTersedia
                .map(
                  (h) =>
                    `<option value="${escapeHtml(h.id)}">${escapeHtml(h.id)} - ${escapeHtml(h.nama)} (${escapeHtml(h.jenis)})</option>`
                )
                .join("")}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label" for="trx-adopter">Pilih Calon Adopter</label>
            <select id="trx-adopter" class="select-dropdown">
              ${adopters
                .map(
                  (a) =>
                    `<option value="${escapeHtml(a.id)}">${escapeHtml(a.id)} - ${escapeHtml(a.namaLengkap)} (${escapeHtml(a.alamat)})</option>`
                )
                .join("")}
            </select>
          </div>
        </div>
      `,
      footerHtml: `
        <button type="button" class="btn btn-outline" id="cancel-trx-btn">Batal</button>
        <button type="button" class="btn btn-secondary" id="save-trx-btn">Ajukan Adopsi</button>
      `,
      onMount: () => {
        document.getElementById("cancel-trx-btn").addEventListener("click", closeModal);
        document.getElementById("save-trx-btn").addEventListener("click", async () => {
          const hewanId = document.getElementById("trx-hewan").value;
          const adopterId = document.getElementById("trx-adopter").value;
          try {
            await api.createAdopsi({ hewanId, adopterId });
            showToast("Pengajuan adopsi berhasil dibuat.");
            closeModal();
            if (onSaved) onSaved();
          } catch (err) {
            showToast(err.message, "error");
          }
        });
      },
    });
  } catch (err) {
    showToast(err.message, "error");
  }
}

function confirmDelete(entityLabel, onConfirm) {
  openModal({
    title: "Konfirmasi Hapus",
    bodyHtml: `<p style="margin:0;color:var(--color-text-muted);">Apakah Anda yakin ingin menghapus <strong>${escapeHtml(entityLabel)}</strong>? Tindakan ini tidak dapat dibatalkan.</p>`,
    footerHtml: `
      <button type="button" class="btn btn-outline" id="cancel-del-btn">Batal</button>
      <button type="button" class="btn btn-danger" id="confirm-del-btn">Hapus</button>
    `,
    onMount: () => {
      document.getElementById("cancel-del-btn").addEventListener("click", closeModal);
      document.getElementById("confirm-del-btn").addEventListener("click", async () => {
        closeModal();
        await onConfirm();
      });
    },
  });
}

// ==================== PAGE 3: DASHBOARD ====================
async function renderDashboardPage() {
  if (!requireAuth()) return;

  renderAppShell({
    activeNav: "/dashboard",
    title: "Dashboard",
    contentHtml: `
      <section class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-top">
            <span class="kpi-label">Total Hewan</span>
            <span class="badge badge-aktif">Aktif</span>
          </div>
          <div class="kpi-value" id="kpi-total-hewan">-</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-top">
            <span class="kpi-label">Calon Adopter</span>
            <span class="badge badge-terdaftar">Terdaftar</span>
          </div>
          <div class="kpi-value" id="kpi-total-adopter">-</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-top">
            <span class="kpi-label">Adopsi Disetujui</span>
            <span class="badge badge-selesai">Selesai</span>
          </div>
          <div class="kpi-value" id="kpi-adopsi-disetujui">-</div>
        </div>
      </section>

      <section class="table-card">
        <div class="table-card-header">
          <h2 class="table-card-title">Daftar Hewan &amp; Status Adopsi</h2>
          <button type="button" class="btn btn-secondary" id="dash-add-hewan">
            ${icons.plus}
            <span>Tambah Hewan</span>
          </button>
        </div>
        <div class="table-responsive">
          <table class="data-table">
            <thead>
              <tr>
                <th>Nama Hewan</th>
                <th>Jenis</th>
                <th>Usia</th>
                <th>Status</th>
                <th>Aksi</th>
              </tr>
            </thead>
            <tbody id="dash-hewan-tbody">
              <tr><td colspan="5" class="empty-state">Memuat data...</td></tr>
            </tbody>
          </table>
        </div>
      </section>
    `,
    onTopbarSearch: () => renderDashboardRows(),
  });

  document.getElementById("dash-add-hewan").addEventListener("click", () => {
    openHewanModal(null, loadDashboardData);
  });

  async function loadDashboardData() {
    try {
      const [dashRes, hewanRes] = await Promise.all([api.getDashboard(), api.getHewan()]);
      state.kpi = dashRes.data.kpi;
      state.hewanList = hewanRes.data;

      document.getElementById("kpi-total-hewan").textContent = state.kpi.totalHewan;
      document.getElementById("kpi-total-adopter").textContent = state.kpi.totalAdopter;
      document.getElementById("kpi-adopsi-disetujui").textContent = state.kpi.adopsiDisetujui;
      renderDashboardRows();
    } catch (err) {
      if (err.status === 401) {
        navigate("/login");
        return;
      }
      showToast(err.message, "error");
    }
  }

  function renderDashboardRows() {
    const tbody = document.getElementById("dash-hewan-tbody");
    if (!tbody) return;
    const q = state.searchTopbar.trim().toLowerCase();
    const filtered = q
      ? state.hewanList.filter((h) =>
          [h.nama, h.jenis, h.usia, h.status].some((f) => String(f).toLowerCase().includes(q))
        )
      : state.hewanList;

    if (filtered.length === 0) {
      tbody.innerHTML = `<tr><td colspan="5" class="empty-state">Tidak ada data hewan.</td></tr>`;
      return;
    }

    tbody.innerHTML = filtered
      .map(
        (h) => `
        <tr>
          <td><strong>${escapeHtml(h.nama)}</strong></td>
          <td>${escapeHtml(h.jenis)}</td>
          <td>${escapeHtml(h.usia)}</td>
          <td>${renderBadge(h.status)}</td>
          <td>
            <div class="action-cell">
              <button type="button" class="btn-icon" data-edit-hewan="${escapeHtml(h.id)}" title="Edit">${icons.edit}</button>
              <button type="button" class="btn-icon delete" data-del-hewan="${escapeHtml(h.id)}" title="Hapus">${icons.trash}</button>
            </div>
          </td>
        </tr>
      `
      )
      .join("");

    tbody.querySelectorAll("[data-edit-hewan]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const pet = state.hewanList.find((x) => x.id === btn.getAttribute("data-edit-hewan"));
        if (pet) openHewanModal(pet, loadDashboardData);
      });
    });

    tbody.querySelectorAll("[data-del-hewan]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const pet = state.hewanList.find((x) => x.id === btn.getAttribute("data-del-hewan"));
        if (!pet) return;
        confirmDelete(`hewan "${pet.nama}"`, async () => {
          try {
            await api.deleteHewan(pet.id);
            showToast("Data hewan dihapus.");
            loadDashboardData();
          } catch (err) {
            showToast(err.message, "error");
          }
        });
      });
    });
  }

  await loadDashboardData();
}

// ==================== PAGE 4: DATA HEWAN ====================
async function renderHewanPage() {
  if (!requireAuth()) return;

  renderAppShell({
    activeNav: "/hewan",
    title: "Data Hewan",
    contentHtml: `
      <div class="filter-toolbar">
        <div class="filter-controls">
          <div class="search-bar filter-search">
            <input type="search" id="hewan-search-input" placeholder="Cari Hewan..." value="${escapeHtml(state.hewanFilter.q)}" />
            <span class="search-icon">${icons.search}</span>
          </div>
          <select id="hewan-status-filter" class="select-dropdown filter-select">
            <option value="Semua Status" ${state.hewanFilter.status === "Semua Status" ? "selected" : ""}>Semua Status</option>
            <option value="Tersedia" ${state.hewanFilter.status === "Tersedia" ? "selected" : ""}>Tersedia</option>
            <option value="Diadopsi" ${state.hewanFilter.status === "Diadopsi" ? "selected" : ""}>Diadopsi</option>
          </select>
        </div>
        <button type="button" class="btn btn-secondary" id="hewan-add-btn">
          ${icons.plus}
          <span>Tambah Hewan</span>
        </button>
      </div>

      <section class="table-card">
        <div class="table-card-header">
          <h2 class="table-card-title">Daftar Hewan</h2>
        </div>
        <div class="table-responsive">
          <table class="data-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Nama Hewan</th>
                <th>Jenis</th>
                <th>Usia</th>
                <th>Status</th>
                <th>Aksi</th>
              </tr>
            </thead>
            <tbody id="hewan-tbody">
              <tr><td colspan="6" class="empty-state">Memuat data hewan...</td></tr>
            </tbody>
          </table>
        </div>
      </section>
    `,
    onTopbarSearch: (q) => {
      state.hewanFilter.q = q;
      const input = document.getElementById("hewan-search-input");
      if (input) input.value = q;
      loadHewan();
    },
  });

  document.getElementById("hewan-add-btn").addEventListener("click", () => {
    openHewanModal(null, loadHewan);
  });

  document.getElementById("hewan-search-input").addEventListener("input", (e) => {
    state.hewanFilter.q = e.target.value;
    loadHewan();
  });

  document.getElementById("hewan-status-filter").addEventListener("change", (e) => {
    state.hewanFilter.status = e.target.value;
    loadHewan();
  });

  async function loadHewan() {
    try {
      const res = await api.getHewan(state.hewanFilter.q, state.hewanFilter.status);
      state.hewanList = res.data;
      const tbody = document.getElementById("hewan-tbody");
      if (!tbody) return;

      if (state.hewanList.length === 0) {
        tbody.innerHTML = `<tr><td colspan="6" class="empty-state">Data hewan tidak ditemukan.</td></tr>`;
        return;
      }

      tbody.innerHTML = state.hewanList
        .map(
          (h) => `
          <tr>
            <td><strong>${escapeHtml(h.id)}</strong></td>
            <td>${escapeHtml(h.nama)}</td>
            <td>${escapeHtml(h.jenis)}</td>
            <td>${escapeHtml(h.usia)}</td>
            <td>${renderBadge(h.status)}</td>
            <td>
              <div class="action-cell">
                <button type="button" class="btn-icon" data-edit-hewan="${escapeHtml(h.id)}" title="Edit">${icons.edit}</button>
                <button type="button" class="btn-icon delete" data-del-hewan="${escapeHtml(h.id)}" title="Hapus">${icons.trash}</button>
              </div>
            </td>
          </tr>
        `
        )
        .join("");

      tbody.querySelectorAll("[data-edit-hewan]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const pet = state.hewanList.find((x) => x.id === btn.getAttribute("data-edit-hewan"));
          if (pet) openHewanModal(pet, loadHewan);
        });
      });

      tbody.querySelectorAll("[data-del-hewan]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const pet = state.hewanList.find((x) => x.id === btn.getAttribute("data-del-hewan"));
          if (!pet) return;
          confirmDelete(`hewan "${pet.nama}"`, async () => {
            try {
              await api.deleteHewan(pet.id);
              showToast("Data hewan dihapus.");
              loadHewan();
            } catch (err) {
              showToast(err.message, "error");
            }
          });
        });
      });
    } catch (err) {
      if (err.status === 401) {
        navigate("/login");
        return;
      }
      showToast(err.message, "error");
    }
  }

  await loadHewan();
}

// ==================== PAGE 5: DATA ADOPTER ====================
async function renderAdopterPage() {
  if (!requireAuth()) return;

  renderAppShell({
    activeNav: "/adopter",
    title: "Data Adopter",
    contentHtml: `
      <div class="filter-toolbar">
        <div class="filter-controls">
          <div class="search-bar filter-search">
            <input type="search" id="adopter-search-input" placeholder="Cari Calon Adopter..." value="${escapeHtml(state.adopterFilter.q)}" />
            <span class="search-icon">${icons.search}</span>
          </div>
        </div>
        <button type="button" class="btn btn-secondary" id="adopter-add-btn">
          ${icons.plus}
          <span>Tambah Adopter</span>
        </button>
      </div>

      <section class="table-card">
        <div class="table-card-header">
          <h2 class="table-card-title">Daftar Calon Adopter</h2>
        </div>
        <div class="table-responsive">
          <table class="data-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Nama Lengkap</th>
                <th>No. Telepon</th>
                <th>Alamat</th>
                <th>Aksi</th>
              </tr>
            </thead>
            <tbody id="adopter-tbody">
              <tr><td colspan="5" class="empty-state">Memuat data adopter...</td></tr>
            </tbody>
          </table>
        </div>
      </section>
    `,
    onTopbarSearch: (q) => {
      state.adopterFilter.q = q;
      const input = document.getElementById("adopter-search-input");
      if (input) input.value = q;
      loadAdopters();
    },
  });

  document.getElementById("adopter-add-btn").addEventListener("click", () => {
    openAdopterModal(null, loadAdopters);
  });

  document.getElementById("adopter-search-input").addEventListener("input", (e) => {
    state.adopterFilter.q = e.target.value;
    loadAdopters();
  });

  async function loadAdopters() {
    try {
      const res = await api.getAdopter(state.adopterFilter.q);
      state.adopterList = res.data;
      const tbody = document.getElementById("adopter-tbody");
      if (!tbody) return;

      if (state.adopterList.length === 0) {
        tbody.innerHTML = `<tr><td colspan="5" class="empty-state">Data calon adopter tidak ditemukan.</td></tr>`;
        return;
      }

      tbody.innerHTML = state.adopterList
        .map(
          (a) => `
          <tr>
            <td><strong>${escapeHtml(a.id)}</strong></td>
            <td>${escapeHtml(a.namaLengkap)}</td>
            <td>${escapeHtml(a.noTelepon)}</td>
            <td>${escapeHtml(a.alamat)}</td>
            <td>
              <div class="action-cell">
                <button type="button" class="btn-icon" data-edit-adopter="${escapeHtml(a.id)}" title="Edit">${icons.edit}</button>
                <button type="button" class="btn-icon delete" data-del-adopter="${escapeHtml(a.id)}" title="Hapus">${icons.trash}</button>
              </div>
            </td>
          </tr>
        `
        )
        .join("");

      tbody.querySelectorAll("[data-edit-adopter]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const item = state.adopterList.find((x) => x.id === btn.getAttribute("data-edit-adopter"));
          if (item) openAdopterModal(item, loadAdopters);
        });
      });

      tbody.querySelectorAll("[data-del-adopter]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const item = state.adopterList.find((x) => x.id === btn.getAttribute("data-del-adopter"));
          if (!item) return;
          confirmDelete(`adopter "${item.namaLengkap}"`, async () => {
            try {
              await api.deleteAdopter(item.id);
              showToast("Data adopter dihapus.");
              loadAdopters();
            } catch (err) {
              showToast(err.message, "error");
            }
          });
        });
      });
    } catch (err) {
      if (err.status === 401) {
        navigate("/login");
        return;
      }
      showToast(err.message, "error");
    }
  }

  await loadAdopters();
}

// ==================== PAGE 6: TRANSAKSI ADOPSI ====================
async function renderAdopsiPage() {
  if (!requireAuth()) return;

  renderAppShell({
    activeNav: "/adopsi",
    title: "Transaksi Adopsi",
    contentHtml: `
      <div class="filter-toolbar">
        <div class="filter-controls">
          <div class="search-bar filter-search">
            <input type="search" id="adopsi-search-input" placeholder="Cari Transaksi..." value="${escapeHtml(state.adopsiFilter.q)}" />
            <span class="search-icon">${icons.search}</span>
          </div>
          <select id="adopsi-status-filter" class="select-dropdown filter-select">
            <option value="Semua Status" ${state.adopsiFilter.status === "Semua Status" ? "selected" : ""}>Semua Status</option>
            <option value="Menunggu" ${state.adopsiFilter.status === "Menunggu" ? "selected" : ""}>Menunggu</option>
            <option value="Disetujui" ${state.adopsiFilter.status === "Disetujui" ? "selected" : ""}>Disetujui</option>
            <option value="Dibatalkan" ${state.adopsiFilter.status === "Dibatalkan" ? "selected" : ""}>Dibatalkan</option>
          </select>
        </div>
        <button type="button" class="btn btn-secondary" id="adopsi-add-btn">
          ${icons.plus}
          <span>Ajukan Adopsi</span>
        </button>
      </div>

      <section class="table-card">
        <div class="table-card-header">
          <h2 class="table-card-title">Daftar Pengajuan &amp; Transaksi Adopsi</h2>
        </div>
        <div class="table-responsive">
          <table class="data-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Nama Hewan</th>
                <th>Nama Adopter</th>
                <th>Status</th>
                <th>Aksi</th>
              </tr>
            </thead>
            <tbody id="adopsi-tbody">
              <tr><td colspan="5" class="empty-state">Memuat transaksi adopsi...</td></tr>
            </tbody>
          </table>
        </div>
      </section>
    `,
    onTopbarSearch: (q) => {
      state.adopsiFilter.q = q;
      const input = document.getElementById("adopsi-search-input");
      if (input) input.value = q;
      loadAdopsi();
    },
  });

  document.getElementById("adopsi-add-btn").addEventListener("click", () => {
    openAjukanAdopsiModal(loadAdopsi);
  });

  document.getElementById("adopsi-search-input").addEventListener("input", (e) => {
    state.adopsiFilter.q = e.target.value;
    loadAdopsi();
  });

  document.getElementById("adopsi-status-filter").addEventListener("change", (e) => {
    state.adopsiFilter.status = e.target.value;
    loadAdopsi();
  });

  async function loadAdopsi() {
    try {
      const res = await api.getAdopsi(state.adopsiFilter.q, state.adopsiFilter.status);
      state.adopsiList = res.data;
      const tbody = document.getElementById("adopsi-tbody");
      if (!tbody) return;

      if (state.adopsiList.length === 0) {
        tbody.innerHTML = `<tr><td colspan="5" class="empty-state">Transaksi adopsi tidak ditemukan.</td></tr>`;
        return;
      }

      tbody.innerHTML = state.adopsiList
        .map(
          (t) => `
          <tr>
            <td><strong>${escapeHtml(t.id)}</strong></td>
            <td>${escapeHtml(t.namaHewan)}</td>
            <td>${escapeHtml(t.namaAdopter)}</td>
            <td>${renderBadge(t.status)}</td>
            <td>
              <div class="action-cell">
                <button
                  type="button"
                  class="btn btn-primary btn-sm"
                  data-approve-trx="${escapeHtml(t.id)}"
                  ${t.status === "Disetujui" ? "disabled style='opacity:0.55;cursor:not-allowed;'" : ""}
                >Setujui</button>
                <button
                  type="button"
                  class="btn btn-outline btn-sm"
                  data-cancel-trx="${escapeHtml(t.id)}"
                  ${t.status === "Dibatalkan" ? "disabled style='opacity:0.55;cursor:not-allowed;'" : ""}
                >Batalkan</button>
              </div>
            </td>
          </tr>
        `
        )
        .join("");

      tbody.querySelectorAll("[data-approve-trx]").forEach((btn) => {
        btn.addEventListener("click", async () => {
          const id = btn.getAttribute("data-approve-trx");
          try {
            await api.updateAdopsiStatus(id, "Disetujui");
            showToast(`Transaksi ${id} disetujui.`);
            loadAdopsi();
          } catch (err) {
            showToast(err.message, "error");
          }
        });
      });

      tbody.querySelectorAll("[data-cancel-trx]").forEach((btn) => {
        btn.addEventListener("click", async () => {
          const id = btn.getAttribute("data-cancel-trx");
          try {
            await api.updateAdopsiStatus(id, "Dibatalkan");
            showToast(`Transaksi ${id} dibatalkan.`, "warning");
            loadAdopsi();
          } catch (err) {
            showToast(err.message, "error");
          }
        });
      });
    } catch (err) {
      if (err.status === 401) {
        navigate("/login");
        return;
      }
      showToast(err.message, "error");
    }
  }

  await loadAdopsi();
}

// ==================== ROUTER ====================
function renderRoute() {
  const path = getCurrentRoute();
  if (path === "/register") {
    renderRegisterPage();
    return;
  }
  if (path === "/login") {
    renderLoginPage();
    return;
  }
  if (path === "/hewan") {
    renderHewanPage();
    return;
  }
  if (path === "/adopter") {
    renderAdopterPage();
    return;
  }
  if (path === "/adopsi") {
    renderAdopsiPage();
    return;
  }
  renderDashboardPage();
}

window.addEventListener("popstate", renderRoute);
renderRoute();
