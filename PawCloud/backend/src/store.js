const fs = require("node:fs");
const path = require("node:path");
const { hashPassword } = require("./auth");

const DEFAULT_DB_PATH = path.join(__dirname, "..", "data", "db.json");

function createInitialData() {
  return {
    users: [
      {
        id: "USR001",
        namaLengkap: "Admin Shelter",
        email: "admin@pawcloud.app",
        nomorTelepon: "081200001111",
        peran: "Admin Shelter",
        passwordHash: hashPassword("admin123"),
        createdAt: "2026-04-01T08:00:00.000Z",
      },
      {
        id: "USR002",
        namaLengkap: "Budi Santoso",
        email: "adopter@pawcloud.app",
        nomorTelepon: "081234567890",
        peran: "Calon Adopter",
        passwordHash: hashPassword("adopter123"),
        createdAt: "2026-04-02T09:00:00.000Z",
      },
    ],
    hewan: [
      { id: "HW001", nama: "Bella", jenis: "Kucing", usia: "1 Tahun", status: "Tersedia" },
      { id: "HW002", nama: "Rocky", jenis: "Anjing", usia: "2 Tahun", status: "Diadopsi" },
      { id: "HW003", nama: "Luna", jenis: "Kucing", usia: "6 Bulan", status: "Tersedia" },
      { id: "HW004", nama: "Milo", jenis: "Kucing", usia: "8 Bulan", status: "Tersedia" },
    ],
    adopters: [
      { id: "AD001", namaLengkap: "Budi Santoso", noTelepon: "0812-3456-7890", alamat: "Bandung" },
      { id: "AD002", namaLengkap: "Siti Aminah", noTelepon: "0813-9876-5432", alamat: "Cimahi" },
      { id: "AD003", namaLengkap: "Andi Wijaya", noTelepon: "0856-1122-3344", alamat: "Bandung" },
      { id: "AD004", namaLengkap: "Rina Putri", noTelepon: "0878-5566-7788", alamat: "Sumedang" },
    ],
    adopsi: [
      {
        id: "#001",
        hewanId: "HW001",
        namaHewan: "Bella",
        adopterId: "AD003",
        namaAdopter: "Andi Wijaya",
        status: "Menunggu",
        tanggalPengajuan: "2026-04-10",
      },
      {
        id: "#002",
        hewanId: "HW002",
        namaHewan: "Rocky",
        adopterId: "AD001",
        namaAdopter: "Budi Santoso",
        status: "Disetujui",
        tanggalPengajuan: "2026-04-08",
      },
      {
        id: "#003",
        hewanId: "HW003",
        namaHewan: "Luna",
        adopterId: "AD002",
        namaAdopter: "Siti Aminah",
        status: "Dibatalkan",
        tanggalPengajuan: "2026-04-09",
      },
      {
        id: "#004",
        hewanId: "HW004",
        namaHewan: "Milo",
        adopterId: "AD004",
        namaAdopter: "Rina Putri",
        status: "Menunggu",
        tanggalPengajuan: "2026-04-11",
      },
    ],
  };
}

class DataStore {
  constructor(dbPath = DEFAULT_DB_PATH) {
    this.dbPath = dbPath;
    this.data = this.load();
  }

  load() {
    const dir = path.dirname(this.dbPath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    if (!fs.existsSync(this.dbPath)) {
      const initial = createInitialData();
      fs.writeFileSync(this.dbPath, JSON.stringify(initial, null, 2), "utf8");
      return initial;
    }
    const raw = fs.readFileSync(this.dbPath, "utf8");
    return JSON.parse(raw);
  }

  save() {
    fs.writeFileSync(this.dbPath, JSON.stringify(this.data, null, 2), "utf8");
  }

  nextId(items, prefix, padLength = 3) {
    let maxNum = 0;
    for (const item of items) {
      const match = String(item.id).match(/(\d+)$/);
      if (match) {
        const num = Number.parseInt(match[1], 10);
        if (num > maxNum) maxNum = num;
      }
    }
    return `${prefix}${String(maxNum + 1).padStart(padLength, "0")}`;
  }
}

module.exports = {
  DataStore,
  createInitialData,
};
