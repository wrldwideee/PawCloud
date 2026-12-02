# PawCloud — Sistem Manajemen Adopsi Hewan

Aplikasi web **PawCloud** untuk Tugas 11 (Soal 2) mata kuliah **CAK3EAB3 Komputasi Awan dan Terdistribusi**, dibangun berdasarkan Design System dan High-Fidelity Wireframe dari Soal 1.

## Struktur Proyek

```text
PawCloud/
├── backend/                  # REST API Server (HTTP port 3001)
│   ├── data/db.json          # Penyimpanan data JSON & in-memory
│   ├── src/
│   │   ├── auth.js           # Hashing kata sandi (scrypt) & token sesi
│   │   ├── httpUtils.js      # Parser JSON, CORS headers, matcher rute
│   │   ├── router.js         # Endpoint /api/register, /api/login, CRUD
│   │   └── store.js          # Load/save state JSON + data awal
│   ├── tests/api.test.js     # Integration test HTTP API
│   ├── package.json
│   └── server.js
├── frontend/                 # Web App Client (HTTP port 3000)
│   ├── public/
│   │   ├── index.html
│   │   ├── styles.css        # Design System (#2D6A4F, #F4A261, Plus Jakarta Sans & Inter)
│   │   └── js/
│   │       ├── api.js        # Komunikasi HTTP (fetch) ke backend
│   │       ├── icons.js      # Ikon SVG reusable
│   │       └── app.js        # Router & halaman sesuai 6 wireframe
│   ├── package.json
│   └── server.js
├── scripts/dev.js            # Menjalankan frontend & backend bersamaan
├── package.json
└── README.md
```

## Komunikasi Protokol HTTP (Front-End ↔ Back-End)

- **Front-End Server** berjalan di `http://localhost:3000`
- **Back-End API Server** berjalan di `http://localhost:3001`
- Front-end berkomunikasi dengan back-end menggunakan protokol **HTTP** (`fetch` JSON + `Authorization: Bearer <token>` + CORS).

### Daftar Endpoint Back-End

| Method | Endpoint | Deskripsi |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Status kesehatan layanan backend |
| `POST` | `/api/register` | Pendaftaran akun baru (`Calon Adopter` / `Admin Shelter`) |
| `POST` | `/api/login` | Verifikasi kredensial dan menghasilkan token sesi |
| `POST` | `/api/logout` | Menghapus sesi aktif |
| `GET` | `/api/dashboard` | Ringkasan KPI (`Total Hewan`, `Calon Adopter`, `Adopsi Disetujui`) |
| `GET` | `/api/hewan` | Daftar hewan (mendukung query `?q=` dan `?status=`) |
| `POST` | `/api/hewan` | Tambah data hewan baru |
| `PUT` | `/api/hewan/:id` | Ubah data hewan |
| `DELETE` | `/api/hewan/:id` | Hapus data hewan |
| `GET` | `/api/adopter` | Daftar calon adopter (mendukung query `?q=`) |
| `POST` | `/api/adopter` | Tambah data calon adopter |
| `PUT` | `/api/adopter/:id` | Ubah data calon adopter |
| `DELETE` | `/api/adopter/:id` | Hapus data calon adopter |
| `GET` | `/api/adopsi` | Daftar pengajuan & transaksi adopsi (`?q=` & `?status=`) |
| `POST` | `/api/adopsi` | Ajukan transaksi adopsi baru |
| `PATCH` | `/api/adopsi/:id/status` | Ubah status transaksi (`Disetujui` / `Dibatalkan`) |

## Cara Menjalankan

Prasyarat: **Node.js** (v18+ disarankan, tanpa perlu `npm install` karena menggunakan modul bawaan Node.js).

1. Jalankan backend dan frontend sekaligus:
   ```bash
   npm start
   ```
2. Atau jalankan secara terpisah di dua terminal:
   - Terminal 1 (Backend): `npm run start:backend` (`http://localhost:3001`)
   - Terminal 2 (Frontend): `npm run start:frontend` (`http://localhost:3000`)
3. Buka browser dan akses `http://localhost:3000`.
4. Akun demo yang tersedia:
   - **Admin Shelter**: `admin@pawcloud.app` / `admin123`
   - **Calon Adopter**: `adopter@pawcloud.app` / `adopter123`

## Pengujian Otomatis

```bash
npm test
```
