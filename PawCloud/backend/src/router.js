const { URL } = require("node:url");
const {
  sendJson,
  sendError,
  parseJsonBody,
  matchRoute,
  setCorsHeaders,
} = require("./httpUtils");
const {
  hashPassword,
  verifyPassword,
  createToken,
  getSessionFromRequest,
  revokeToken,
  sanitizeUser,
} = require("./auth");

const VALID_PET_STATUSES = new Set(["Tersedia", "Diadopsi"]);
const VALID_ADOPTION_STATUSES = new Set(["Menunggu", "Disetujui", "Dibatalkan"]);
const VALID_ROLES = new Set(["Calon Adopter", "Admin Shelter"]);

function filterByQuery(items, query, fields) {
  if (!query) return items;
  const q = query.trim().toLowerCase();
  if (!q) return items;
  return items.filter((item) =>
    fields.some((field) => String(item[field] || "").toLowerCase().includes(q))
  );
}

function createRouter(store) {
  return async function handleRequest(req, res) {
    if (req.method === "OPTIONS") {
      setCorsHeaders(res);
      res.writeHead(204);
      res.end();
      return;
    }

    const reqUrl = new URL(req.url, `http://${req.headers.host || "localhost"}`);
    const pathname = reqUrl.pathname;
    const method = req.method;

    try {
      // 1. Health Check
      if (method === "GET" && pathname === "/api/health") {
        sendJson(res, 200, {
          success: true,
          status: "ok",
          service: "PawCloud HTTP API",
          timestamp: new Date().toISOString(),
        });
        return;
      }

      // 2. Register
      if (method === "POST" && pathname === "/api/register") {
        const body = await parseJsonBody(req);
        const namaLengkap = String(body.namaLengkap || "").trim();
        const email = String(body.email || "").trim().toLowerCase();
        const nomorTelepon = String(body.nomorTelepon || "").trim();
        const peran = String(body.peran || "Calon Adopter").trim();
        const kataSandi = String(body.kataSandi || "");

        if (!namaLengkap || !email || !nomorTelepon || !kataSandi) {
          sendError(res, 400, "Semua field pendaftaran wajib diisi.");
          return;
        }
        if (!email.includes("@")) {
          sendError(res, 400, "Format email tidak valid.");
          return;
        }
        if (kataSandi.length < 6) {
          sendError(res, 400, "Kata sandi minimal 6 karakter.");
          return;
        }
        if (!VALID_ROLES.has(peran)) {
          sendError(res, 400, "Peran tidak valid.");
          return;
        }
        const existing = store.data.users.find((u) => u.email === email);
        if (existing) {
          sendError(res, 409, "Email sudah terdaftar. Silakan gunakan email lain.");
          return;
        }

        const newUser = {
          id: store.nextId(store.data.users, "USR"),
          namaLengkap,
          email,
          nomorTelepon,
          peran,
          passwordHash: hashPassword(kataSandi),
          createdAt: new Date().toISOString(),
        };
        store.data.users.push(newUser);

        if (peran === "Calon Adopter") {
          store.data.adopters.push({
            id: store.nextId(store.data.adopters, "AD"),
            namaLengkap,
            noTelepon: nomorTelepon,
            alamat: String(body.alamat || "Belum diisi").trim() || "Belum diisi",
          });
        }

        store.save();
        sendJson(res, 201, {
          success: true,
          message: "Pendaftaran akun berhasil. Silakan masuk.",
          data: sanitizeUser(newUser),
        });
        return;
      }

      // 3. Login
      if (method === "POST" && pathname === "/api/login") {
        const body = await parseJsonBody(req);
        const email = String(body.email || "").trim().toLowerCase();
        const kataSandi = String(body.kataSandi || "");

        if (!email || !kataSandi) {
          sendError(res, 400, "Email dan kata sandi wajib diisi.");
          return;
        }

        const user = store.data.users.find((u) => u.email === email);
        if (!user || !verifyPassword(kataSandi, user.passwordHash)) {
          sendError(res, 401, "Email atau kata sandi salah.");
          return;
        }

        const token = createToken(user);
        sendJson(res, 200, {
          success: true,
          message: "Login berhasil.",
          token,
          user: sanitizeUser(user),
        });
        return;
      }

      // 4. Logout
      if (method === "POST" && pathname === "/api/logout") {
        revokeToken(req);
        sendJson(res, 200, {
          success: true,
          message: "Berhasil keluar dari sesi.",
        });
        return;
      }

      // Auth Guard for Protected Endpoints
      const session = getSessionFromRequest(req);
      if (!session) {
        sendError(res, 401, "Sesi tidak valid atau belum login. Silakan masuk terlebih dahulu.");
        return;
      }

      // 5. Current User
      if (method === "GET" && pathname === "/api/me") {
        const user = store.data.users.find((u) => u.id === session.userId);
        if (!user) {
          sendError(res, 404, "Pengguna tidak ditemukan.");
          return;
        }
        sendJson(res, 200, { success: true, data: sanitizeUser(user) });
        return;
      }

      // 6. Dashboard KPI & Summary
      if (method === "GET" && pathname === "/api/dashboard") {
        const totalHewan = store.data.hewan.length;
        const totalAdopter = store.data.adopters.length;
        const adopsiDisetujui = store.data.adopsi.filter((t) => t.status === "Disetujui").length;
        sendJson(res, 200, {
          success: true,
          data: {
            kpi: {
              totalHewan,
              totalAdopter,
              adopsiDisetujui,
            },
            hewanTerbaru: store.data.hewan.slice(0, 6),
          },
        });
        return;
      }

      // 7. Data Hewan CRUD
      if (method === "GET" && pathname === "/api/hewan") {
        const q = reqUrl.searchParams.get("q") || "";
        const status = reqUrl.searchParams.get("status") || "";
        let list = filterByQuery(store.data.hewan, q, ["id", "nama", "jenis", "usia"]);
        if (status && status !== "Semua Status") {
          list = list.filter((item) => item.status === status);
        }
        sendJson(res, 200, { success: true, data: list });
        return;
      }

      if (method === "POST" && pathname === "/api/hewan") {
        const body = await parseJsonBody(req);
        const nama = String(body.nama || "").trim();
        const jenis = String(body.jenis || "").trim();
        const usia = String(body.usia || "").trim();
        const status = String(body.status || "Tersedia").trim();

        if (!nama || !jenis || !usia) {
          sendError(res, 400, "Nama hewan, jenis, dan usia wajib diisi.");
          return;
        }
        if (!VALID_PET_STATUSES.has(status)) {
          sendError(res, 400, "Status hewan harus Tersedia atau Diadopsi.");
          return;
        }

        const newPet = {
          id: store.nextId(store.data.hewan, "HW"),
          nama,
          jenis,
          usia,
          status,
        };
        store.data.hewan.push(newPet);
        store.save();
        sendJson(res, 201, { success: true, message: "Data hewan ditambahkan.", data: newPet });
        return;
      }

      const hewanParams = matchRoute(pathname, "/api/hewan/:id");
      if (hewanParams && method === "PUT") {
        const pet = store.data.hewan.find((item) => item.id === hewanParams.id);
        if (!pet) {
          sendError(res, 404, "Data hewan tidak ditemukan.");
          return;
        }
        const body = await parseJsonBody(req);
        const nama = body.nama !== undefined ? String(body.nama).trim() : pet.nama;
        const jenis = body.jenis !== undefined ? String(body.jenis).trim() : pet.jenis;
        const usia = body.usia !== undefined ? String(body.usia).trim() : pet.usia;
        const status = body.status !== undefined ? String(body.status).trim() : pet.status;

        if (!nama || !jenis || !usia) {
          sendError(res, 400, "Nama hewan, jenis, dan usia tidak boleh kosong.");
          return;
        }
        if (!VALID_PET_STATUSES.has(status)) {
          sendError(res, 400, "Status hewan harus Tersedia atau Diadopsi.");
          return;
        }

        pet.nama = nama;
        pet.jenis = jenis;
        pet.usia = usia;
        pet.status = status;

        for (const trx of store.data.adopsi) {
          if (trx.hewanId === pet.id) trx.namaHewan = pet.nama;
        }

        store.save();
        sendJson(res, 200, { success: true, message: "Data hewan diperbarui.", data: pet });
        return;
      }

      if (hewanParams && method === "DELETE") {
        const idx = store.data.hewan.findIndex((item) => item.id === hewanParams.id);
        if (idx === -1) {
          sendError(res, 404, "Data hewan tidak ditemukan.");
          return;
        }
        const [removed] = store.data.hewan.splice(idx, 1);
        store.save();
        sendJson(res, 200, { success: true, message: "Data hewan dihapus.", data: removed });
        return;
      }

      // 8. Data Adopter CRUD
      if (method === "GET" && pathname === "/api/adopter") {
        const q = reqUrl.searchParams.get("q") || "";
        const list = filterByQuery(store.data.adopters, q, [
          "id",
          "namaLengkap",
          "noTelepon",
          "alamat",
        ]);
        sendJson(res, 200, { success: true, data: list });
        return;
      }

      if (method === "POST" && pathname === "/api/adopter") {
        const body = await parseJsonBody(req);
        const namaLengkap = String(body.namaLengkap || "").trim();
        const noTelepon = String(body.noTelepon || "").trim();
        const alamat = String(body.alamat || "").trim();

        if (!namaLengkap || !noTelepon || !alamat) {
          sendError(res, 400, "Nama lengkap, nomor telepon, dan alamat wajib diisi.");
          return;
        }

        const newAdopter = {
          id: store.nextId(store.data.adopters, "AD"),
          namaLengkap,
          noTelepon,
          alamat,
        };
        store.data.adopters.push(newAdopter);
        store.save();
        sendJson(res, 201, {
          success: true,
          message: "Data calon adopter ditambahkan.",
          data: newAdopter,
        });
        return;
      }

      const adopterParams = matchRoute(pathname, "/api/adopter/:id");
      if (adopterParams && method === "PUT") {
        const adopter = store.data.adopters.find((item) => item.id === adopterParams.id);
        if (!adopter) {
          sendError(res, 404, "Data adopter tidak ditemukan.");
          return;
        }
        const body = await parseJsonBody(req);
        const namaLengkap =
          body.namaLengkap !== undefined ? String(body.namaLengkap).trim() : adopter.namaLengkap;
        const noTelepon =
          body.noTelepon !== undefined ? String(body.noTelepon).trim() : adopter.noTelepon;
        const alamat = body.alamat !== undefined ? String(body.alamat).trim() : adopter.alamat;

        if (!namaLengkap || !noTelepon || !alamat) {
          sendError(res, 400, "Nama lengkap, nomor telepon, dan alamat tidak boleh kosong.");
          return;
        }

        adopter.namaLengkap = namaLengkap;
        adopter.noTelepon = noTelepon;
        adopter.alamat = alamat;

        for (const trx of store.data.adopsi) {
          if (trx.adopterId === adopter.id) trx.namaAdopter = adopter.namaLengkap;
        }

        store.save();
        sendJson(res, 200, {
          success: true,
          message: "Data calon adopter diperbarui.",
          data: adopter,
        });
        return;
      }

      if (adopterParams && method === "DELETE") {
        const idx = store.data.adopters.findIndex((item) => item.id === adopterParams.id);
        if (idx === -1) {
          sendError(res, 404, "Data adopter tidak ditemukan.");
          return;
        }
        const [removed] = store.data.adopters.splice(idx, 1);
        store.save();
        sendJson(res, 200, {
          success: true,
          message: "Data calon adopter dihapus.",
          data: removed,
        });
        return;
      }

      // 9. Transaksi Adopsi
      if (method === "GET" && pathname === "/api/adopsi") {
        const q = reqUrl.searchParams.get("q") || "";
        const status = reqUrl.searchParams.get("status") || "";
        let list = filterByQuery(store.data.adopsi, q, [
          "id",
          "namaHewan",
          "namaAdopter",
          "status",
        ]);
        if (status && status !== "Semua Status") {
          list = list.filter((item) => item.status === status);
        }
        sendJson(res, 200, { success: true, data: list });
        return;
      }

      if (method === "POST" && pathname === "/api/adopsi") {
        const body = await parseJsonBody(req);
        const hewanId = String(body.hewanId || "").trim();
        const adopterId = String(body.adopterId || "").trim();

        const pet = store.data.hewan.find((item) => item.id === hewanId);
        if (!pet) {
          sendError(res, 404, "Hewan yang dipilih tidak ditemukan.");
          return;
        }
        const adopter = store.data.adopters.find((item) => item.id === adopterId);
        if (!adopter) {
          sendError(res, 404, "Calon adopter yang dipilih tidak ditemukan.");
          return;
        }

        const newTrx = {
          id: store.nextId(store.data.adopsi, "#"),
          hewanId: pet.id,
          namaHewan: pet.nama,
          adopterId: adopter.id,
          namaAdopter: adopter.namaLengkap,
          status: "Menunggu",
          tanggalPengajuan: new Date().toISOString().slice(0, 10),
        };
        store.data.adopsi.push(newTrx);
        store.save();
        sendJson(res, 201, {
          success: true,
          message: "Pengajuan adopsi berhasil dibuat.",
          data: newTrx,
        });
        return;
      }

      const adopsiStatusParams = matchRoute(pathname, "/api/adopsi/:id/status");
      if (adopsiStatusParams && method === "PATCH") {
        const trx = store.data.adopsi.find((item) => item.id === adopsiStatusParams.id);
        if (!trx) {
          sendError(res, 404, "Transaksi adopsi tidak ditemukan.");
          return;
        }
        const body = await parseJsonBody(req);
        const status = String(body.status || "").trim();
        if (!VALID_ADOPTION_STATUSES.has(status)) {
          sendError(res, 400, "Status adopsi tidak valid.");
          return;
        }

        trx.status = status;

        const pet = store.data.hewan.find((h) => h.id === trx.hewanId);
        if (pet) {
          if (status === "Disetujui") {
            pet.status = "Diadopsi";
          } else if (status === "Dibatalkan") {
            const hasOtherApproved = store.data.adopsi.some(
              (other) => other.id !== trx.id && other.hewanId === pet.id && other.status === "Disetujui"
            );
            if (!hasOtherApproved) {
              pet.status = "Tersedia";
            }
          }
        }

        store.save();
        sendJson(res, 200, {
          success: true,
          message: `Status transaksi ${trx.id} diperbarui menjadi ${status}.`,
          data: trx,
        });
        return;
      }

      sendError(res, 404, `Endpoint ${method} ${pathname} tidak ditemukan.`);
    } catch (err) {
      const status = err.message === "Format JSON tidak valid" ? 400 : 500;
      sendError(res, status, err.message || "Terjadi kesalahan pada server.");
    }
  };
}

module.exports = { createRouter };
