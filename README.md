# 🎯 MagangTracking (MagangHub Tracker)

![Go](https://img.shields.io/badge/Go-1.22+-00ADD8?style=flat&logo=go)
![Next.js](https://img.shields.io/badge/Next.js-16-black?style=flat&logo=nextdotjs)
![Tailwind CSS](https://img.shields.io/badge/Tailwind-v4-38BDF8?style=flat&logo=tailwindcss)
![SQLite](https://img.shields.io/badge/SQLite-3-003B57?style=flat&logo=sqlite)
![License](https://img.shields.io/badge/License-MIT-green.svg)

**MagangTracking** adalah aplikasi *fullstack* (Go + Next.js) yang dirancang untuk membantu mahasiswa dan *fresh graduate* mencari, menyaring, menganalisis, serta melacak lamaran magang dari portal resmi **MagangHub Kemnaker**.

---

## 💡 Fitur Utama

- 🔍 **Filter Cerdas & Multi-Kriteria**: Filter lowongan berdasarkan Program Studi, Provinsi, Kabupaten/Kota, Jenis Instansi (Pemerintah/Swasta), dan Kata Kunci Posisi.
- 🧮 **Kalkulasi Peluang Lolos**: Indikator visual otomatis (Hijau ≥70%, Kuning 40–69%, Merah <40%) berbasis rasio Kuota vs Jumlah Pendaftar (`min(1.0, Kuota / (Pendaftar + 1))`).
- 📋 **Pelacak Status Lamaran (Personal Tracker)**: Kelola status lamaran Anda (`Belum Melamar` ➔ `Terkirim` ➔ `Shortlist` ➔ `Ditolak`) lengkap dengan catatan pribadi & tanggal melamar.
- 🔑 **Account Linking (Token Sync)**: Hubungkan data lamaran Anda secara aman antardepositori/browser tanpa perlu registrasi rumit.
- 📊 **Dashboard Analitik**: 
  - **Analitik Filter Jurusan**: Statistik khusus yang disesuaikan dengan program studi pengguna.
  - **Widget Peluang Emas**: Deteksi otomatis lowongan sepi pendaftar dengan kuota besar.
  - **Top Perusahaan**: Daftar 5 instansi/perusahaan pembuka kuota terbanyak.
- ⚙️ **Panel Super Admin**:
  - Pilihan Sumber Data: API Resmi Kemnaker atau API Wrapper Komunitas.
  - Fitur *Scrape Now* manual + Manajemen Konfigurasi Delay & Limit.
  - Log Scraping Real-time.
- 🛡️ **Operasional & Keamanan**:
  - Security Headers & Rate Limiting (60 req/menit global, 5 req/menit login).
  - Admin Session Auth + Opsional Cloudflare Zero Trust Access.

---

## 🏗️ Arsitektur Teknis

| Layer | Teknologi / Tool |
| :--- | :--- |
| **Backend** | Go (Gin Framework, GORM ORM) |
| **Database** | SQLite (`maganghub.db`) |
| **Frontend** | Next.js 16 (App Router), React 19, TypeScript |
| **Styling** | Tailwind CSS v4 |
| **Scraper** | Go Client ke API Publik MagangHub Kemnaker |
| **Auth** | Ephemeral Admin Session Token + User Sync Token |

---

## 📁 Struktur Direktori

```text
magangtracking/
├── backend-go/                # Backend API (Go + Gin)
│   ├── cmd/main.go            # Entrypoint utama server backend
│   ├── config/                # Environment loader & Inisialisasi Database
│   ├── dto/                   # Request & Response Data Transfer Objects
│   ├── handlers/              # Admin, Application, Dashboard, Scrape, & Vacancy handlers
│   ├── middleware/            # Security headers, User Auth, & Rate Limiter
│   ├── models/                # GORM Data Models (Application, Scrape, Vacancy)
│   └── router/                # Registrasi endpoint REST API
├── frontend/                  # Web Dashboard (Next.js 16 + Tailwind v4)
│   └── src/
│       ├── app/               # Next.js App Router (Admin, Applications, Vacancies, Settings)
│       ├── components/        # UI Components (Sidebar, Modals, Widgets, Badges)
│       ├── lib/               # Utility & API Client (Axios/Fetch wrappers)
│       └── types/             # Definitions type TypeScript
├── prd.md                     # Product Requirement Document
└── README.md                  # Dokumentasi Project
```

---

## 🚀 Panduan Jalankan Lokal

### Prasyarat

- **Go** (v1.22 atau lebih baru)
- **Node.js** (v20 atau lebih baru) & **npm**

### 1. Menjalankan Backend (Go)

```bash
cd backend-go

# Salin konfigurasi environment
cp .env.example .env

# Jalankan server Backend (Port 8080)
go run cmd/main.go
```

Backend REST API akan aktif di `http://localhost:8080`.

### 2. Menjalankan Frontend (Next.js)

```bash
cd frontend

# Install dependensi
npm install

# Jalankan dev server (Port 3000)
npm run dev
```

Buka browser Anda di `http://localhost:3000`.

---

## 📡 Ringkasan Endpoint API

| Method | Endpoint | Deskripsi |
| :--- | :--- | :--- |
| `GET` | `/api/dashboard` | Mendapatkan statistik ringkasan total lowongan & lamaran |
| `GET` | `/api/vacancies` | Mengambil daftar lowongan dengan filter & paginasi |
| `GET` | `/api/vacancies/:id` | Mengambil detail lowongan spesifik |
| `GET` | `/api/applications` | Mengambil daftar lamaran pengguna |
| `PATCH` | `/api/applications/:id` | Memperbarui status / catatan lamaran |
| `POST` | `/api/applications/connect-account` | Generasi / sinkronisasi token akun pengguna |
| `POST` | `/api/admin/login` | Login admin dengan PIN |
| `POST` | `/api/scrape/trigger` | Trigger scraping lowongan baru secara manual (Admin) |

---

## 🔒 Pertimbangan Etika & Atribusi Data

- **Sumber Data**: Data lowongan diperoleh melalui API publik resmi **MagangHub Kementerian Ketenagakerjaan (Kemnaker) Republik Indonesia**.
- **Atribusi**: Seluruh data nama instansi, deskripsi posisi, dan kuota milik Kementerian Ketenagakerjaan RI.
- **Privasi**: Data status & catatan lamaran pribadi Anda disimpan secara aman di database lokal SQLite dan tidak dikirimkan ke server pihak ketiga mana pun.

---

## 📜 Lisensi

Project ini dilisensikan di bawah [MIT License](LICENSE).
