# PRD: MagangHub Tracker

**Author:** Ferdi
**Status:** Active Development (Fase 1 selesai, iterasi berlanjut)
**Terakhir diperbarui:** 1 Agustus 2026

---

## Daftar Isi

1. [Latar Belakang & Masalah](#1-latar-belakang--masalah)
2. [Tujuan (Goals)](#2-tujuan-goals)
3. [Target Pengguna](#3-target-pengguna)
4. [Status Implementasi Saat Ini](#4-status-implementasi-saat-ini)
5. [Fitur MVP (Fase 1)](#5-fitur-mvp-fase-1)
6. [Fitur Lanjutan (Fase 2)](#6-fitur-lanjutan-fase-2)
7. [Arsitektur Teknis](#7-arsitektur-teknis)
8. [Pertimbangan Legal & Etika](#8-pertimbangan-legal--etika)
9. [Metrik Keberhasilan](#9-metrik-keberhasilan)
10. [Risiko & Mitigasi](#10-risiko--mitigasi)
11. [Referensi](#11-referensi)

---

## 1. Latar Belakang & Masalah

MagangHub (Kemnaker) mempublikasikan ribuan lowongan magang/internship di seluruh Indonesia, tapi platform resminya tidak menyediakan:

- Filter lanjutan berdasarkan program studi, kabupaten, atau status instansi pemerintah
- Estimasi peluang lolos berdasarkan rasio kuota vs jumlah pendaftar
- Cara melacak status lamaran pribadi (dikirim, shortlist, ditolak) di satu tempat
- Notifikasi lowongan baru yang sesuai preferensi

Saat ini pencarian lowongan magang yang relevan (khususnya untuk bidang Sistem Informasi / Data Analyst) dilakukan manual lewat website resmi, tanpa alat bantu personalisasi atau tracking lamaran.

## 2. Tujuan (Goals)

- Menarik data lowongan MagangHub secara otomatis lewat **API publik resmi** (bukan scraping HTML mentah)
- Menyediakan filter cerdas (program studi, kabupaten, jenis instansi pemerintah/swasta, kata kunci posisi)
- Menghitung estimasi peluang lolos otomatis berdasarkan rasio kuota : pendaftar
- Melacak status lamaran pribadi (belum melamar, terkirim, shortlist, ditolak) beserta catatan pribadi
- Menyimpan riwayat data historis (snapshot per waktu scraping) untuk analisis tren
- Mendukung multi-user dengan isolasi data per akun (account linking via token)

### Non-Goals (di luar cakupan awal)

- Bukan platform publik berskala besar — fokus pemakaian pribadi / komunitas kecil
- Tidak melakukan otomasi pengiriman lamaran ke portal Kemnaker
- Tidak scraping platform lowongan kerja lain di luar MagangHub Kemnaker pada versi awal

## 3. Target Pengguna

Utamanya untuk penggunaan pribadi: mahasiswa/fresh graduate Sistem Informasi yang sedang mencari magang atau posisi entry-level (Data Analyst, dsb.), yang butuh cara efisien menyaring lowongan MagangHub yang relevan dengan latar belakang studi dan melacak progres lamaran di satu tempat.

**Target sekunder**: teman/sebatch yang ingin menggunakan tracker serupa dengan data terisolasi per akun.

## 4. Status Implementasi Saat Ini

| Komponen | Status | Keterangan |
|---|---|---|
| Backend API (Go + Gin + GORM) | ✅ Selesai | Lihat `backend-go/` |
| Frontend (Next.js 16 + Tailwind 4) | ✅ Selesai (Fase 1) | Lihat `frontend/src/` |
| Database SQLite lokal | ✅ Selesai | `maganghub.db` |
| Dashboard ringkasan | ✅ Selesai | `/api/dashboard` |
| Daftar lowongan + filter | ✅ Selesai | `/api/vacancies` |
| Detail lowongan | ✅ Selesai | `/api/vacancies/:id` |
| Tracking lamaran per-user | ✅ Selesai | `/api/applications/*` |
| Account linking (token sync) | ✅ Selesai | `/api/applications/connect-account` |
| Admin auth + session | ✅ Selesai | `/api/admin/*` |
| Super admin: scrape trigger | ✅ Selesai | `/api/scrape/trigger` |
| Super admin: scrape config & logs | ✅ Selesai | `/api/scrape/config`, `/api/scrape/logs` |
| Security headers + rate limiting | ✅ Selesai | Global 60/menit; login 5/menit |
| CORS + Cloudflare Access opsional | ✅ Selesai | Via env `ALLOWED_ORIGINS`, `ALLOWED_ADMIN_EMAIL` |
| Riwayat snapshot (tren pendaftar) | ⏳ Fase 2 | |
| Notifikasi lowongan baru | ⏳ Fase 2 | |
| Watchlist / favorit | ⏳ Fase 2 | |
| **Fitur 1: Analitik Filter Jurusan / Program Studi** | 🚀 Dalam Pengerjaan | Filter statistik khusus jurusan pengguna |
| **Fitur 2: Widget "Lowongan Peluang Emas"** | 🚀 Dalam Pengerjaan | Deteksi otomatis lowongan sepi pendaftar kuota besar |
| **Fitur 3: Top Perusahaan Pembuka Kuota** | 🚀 Dalam Pengerjaan | Top 5 instansi/perusahaan pembuka kuota terbanyak |
| **Fitur 4: Grafik Tren Lowongan & Persaingan** | 🚀 Dalam Pengerjaan | Visualisasi grafik tren publikasi & sebaran persaingan |
| SEO Next.js (SSR/SSG halaman publik) | ⏳ Fase 2 | Perhatikan catatan Next.js 16 |

## 5. Fitur MVP (Fase 1)

### 5.1 Dashboard Ringkasan ✅
- **Kartu Total Lowongan**: total lowongan tersimpan, total pendaftar, rata-rata rasio kuota/pendaftar.
- **Ringkasan Lamaran Pribadi**: distribusi status (Belum Melamar, Terkirim, Shortlist, Ditolak) per akun via `/api/applications/summary`.

### 5.2 Daftar & Filter Lowongan ✅
- **Tabel/Card Daftar Lowongan**: paginasi, logo instansi, posisi, kuota, jumlah pendaftar, aksi cepat.
- **Panel Filter**: provinsi, kabupaten/kota, jenis instansi (pemerintah/swasta), program studi, kata kunci posisi/perusahaan.
- **Pencarian Real-Time**: berbasis judul posisi, nama perusahaan, deskripsi.

### 5.3 Monitor Peluang Lolos ✅
- **Badge Peluang Lolos**: warna (Hijau ≥70%, Kuning 40–69%, Merah <40%) berdasarkan `min(1.0, kuota / (jumlah_pendaftar + 1))`.
- **Sorting Berdasarkan Peluang**: sortir dari peluang tertinggi ke terendah atau sebaliknya.

### 5.4 Pelacak Status Lamaran ✅
- **Ubah Status**: instan via PATCH (`BELUM_MELAMAR → TERKIRIM → SHORTLIST → DITOLAK`).
- **Catatan Pribadi**: field `catatan_pribadi` (tanggal interview, kontak HR, lampiran CV, dsb.).
- **Tanggal Melamar**: tersimpan otomatis saat status berubah ke `TERKIRIM`.
- **Filter Berdasarkan Status**: hanya tampilkan lamaran aktif/dilamar/shortlist.
- **Account Linking**: token-based agar data lamaran tetap terikat ke akun meskipun ganti device/browser.

### 5.5 Pengaturan Sumber Data (Super Admin) ✅
- **Pilihan Sumber**: API Resmi Kemnaker (`https://maganghub.kemnaker.go.id/be/v1/api`) atau API Wrapper Komunitas (`https://maganghub.ndav.my.id/api/scrape`).
- **Konfigurasi Delay & Limit**.
- **Trigger Manual**: tombol "Scrape Now" dari UI admin.
- **Log Scrape**: histori hasil scraping, error, durasi.

### 5.6 Keamanan & Operasional ✅
- **Security Headers** global.
- **Rate Limiting** global (60 req/menit/IP) + ketat untuk endpoint login (5 req/menit/IP).
- **CORS** dibatasi via env.
- **Admin Auth**: login PIN + session token ephemeral; dukungan opsional Cloudflare Zero Trust Access (`ALLOWED_ADMIN_EMAIL`).
- **Single-File SQLite DB**: `maganghub.db` untuk portability pribadi.

## 6. Fitur Lanjutan (Fase 2)

### 6.1 Notifikasi Lowongan Baru
- Subscribe berdasarkan filter (program studi, lokasi, kata kunci).
- Kanal: Email (SMTP), Telegram Bot, atau webhook.
- Trigger: setiap scrape berhasil, cocokkan lowongan baru dengan subscription user.

### 6.2 Watchlist / Favorit
- Tandai lowongan tanpa langsung melamar.
- Bandingkan & sortir dari watchlist berdasarkan peluang/recency.

### 6.3 Riwayat Snapshot & Tren
- Tabel `vacancy_snapshots(id, vacancy_id, jumlah_pendaftar, peluang_lolos, scraped_at)`.
- Grafik tren pendaftar per lowongan antar waktu.
- Deteksi lowongan "panas" (pendaftar naik signifikan dalam X jam).

### 6.4 SEO Next.js (Halaman Publik)
- SSR/SSG untuk halaman lowongan (`/vacancies/[id]`) agar ter-indeks Google.
- `JobPosting` JSON-LD per lowongan.
- **Catatan**: Next.js 16 memiliki breaking changes. Baca `node_modules/next/dist/docs/` sebelum implementasi.

### 6.5 Ekspor Data Pribadi
- Export lamaran (status + catatan) ke CSV/JSON.

### 6.6 Tema Terang/Gelap
- Toggle dark/light mode di frontend.

### 6.7 PWA (opsional)
- Pasang sebagai app di HP, akses cepat.

## 7. Arsitektur Teknis

### Stack Aktual
| Layer | Teknologi |
|---|---|
| Backend | Go 1.x, Gin, GORM |
| Database | SQLite (file `maganghub.db`) |
| Frontend | Next.js 16 (App Router), React 19, TypeScript |
| Styling | Tailwind CSS v4 |
| Scraper | Go client ke API publik MagangHub (parser diisolasi agar tahan terhadap perubahan struktur) |
| Auth | Session token ephemeral (admin) + User session token (account linking) |
| Deployment | Lokal (dev) — bisa dipindah ke VPS + Cloudflare (opsional) |

### Alur Data
1. Super Admin tekan "Scrape Now" (atau cron terjadwal di Fase 2)
2. Backend Go memanggil API MagangHub sesuai `scrape_config`
3. Response JSON di-parse → simpan/update tabel `vacancies`
4. Hitung field turunan (`peluang_lolos`) di transform layer
5. Frontend baca via REST API (`/api/vacancies`, `/api/dashboard`)
6. User actions (tambah/update lamaran) → tulis ke `applications` terikat `user_id`

### Struktur Direktori (aktual)
```
magangtracking/
├── backend-go/
│   ├── cmd/main.go              # entrypoint
│   ├── config/                  # env loader, DB init
│   ├── dto/                     # response/request shapes
│   ├── handlers/                # admin, application, dashboard, scrape, vacancy
│   ├── middleware/              # security headers, rate limiter
│   ├── models/                  # application.go, vacancy.go, scrape.go
│   └── router/router.go         # route + middleware wiring
├── frontend/
│   └── src/
│       ├── app/
│       │   ├── admin/           # halaman super admin (scrape, logs, config)
│       │   ├── applications/    # daftar lamaran pribadi
│       │   ├── vacancies/       # daftar & detail lowongan
│       │   ├── settings/        # pengaturan user
│       │   ├── layout.tsx
│       │   └── page.tsx         # dashboard
│       ├── components/          # Sidebar, CommandBar, VacancyCard, modals, badges
│       ├── lib/                 # API client helpers
│       └── types/               # TypeScript types
├── prd.md
└── maganghub.db
```

## 8. Pertimbangan Legal & Etika

- Gunakan API publik resmi MagangHub, bukan scraping HTML — lebih stabil dan sesuai cara data dipublikasikan
- Patuhi rate limit (delay antar request, retry dengan backoff)
- Cantumkan atribusi sumber data (Kementerian Ketenagakerjaan / MagangHub)
- Data lamaran pribadi disimpan lokal di SQLite — tidak dibagikan ke pihak ketiga
- Akses admin dilindungi (session token + optional Cloudflare Access) karena menyentuh data scrape global

## 9. Metrik Keberhasilan

- ⏱️ Waktu menemukan lowongan relevan berkurang signifikan dibanding pencarian manual di situs resmi
- 📋 Semua lamaran aktif tersimpan & statusnya ter-update di satu dashboard
- 🤖 Scraper berjalan otomatis tanpa intervensi (Fase 2) tanpa error/pemblokiran
- 🧮 Akurasi kalkulasi `peluang_lolos` diverifikasi terhadap hasil seleksi MagangHub (sampel kecil)

## 10. Risiko & Mitigasi

| Risiko | Mitigasi |
|---|---|
| Struktur API Kemnaker berubah | Parser diisolasi di layer client terpisah (`backend-go/config` + `models`) agar mudah di-update |
| Rate limiting / pemblokiran IP | Delay antar request, retry dengan backoff, jangan scrape terlalu sering |
| Data pendaftar tidak akurat/real-time | Tampilkan `scraped_at` agar jelas timestamp data |
| Next.js 16 breaking changes | Baca `node_modules/next/dist/docs/` sebelum tulis kode Next.js baru |
| SQLite single-file corruption risk | Backup berkala; pertimbangkan migrasi ke Postgres di Fase 3 |
| Token session bocor | Token ephemeral + strict rate limit di endpoint login |

## 11. Referensi

- `ridwaanhall/maganghub-filters` — pola scraping API publik, perhitungan peluang lolos, filter terstruktur
- `alfitranurr/Maganghub-Tracker` — pola UI tracking lamaran pribadi, CRUD status, statistik ringkasan
- Next.js 16 docs lokal: `frontend/node_modules/next/dist/docs/`
