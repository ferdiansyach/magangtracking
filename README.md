# MagangTracking

MagangTracking adalah pelacak lamaran independen untuk lowongan MagangHub. Aplikasi menggunakan Go, Gin, GORM, PostgreSQL atau SQLite, serta Next.js dengan React dan TypeScript.

## Menjalankan aplikasi

Gunakan versi Go di [go.mod](backend-go/go.mod), Node.js 22 dan npm. Salin [konfigurasi contoh](backend-go/.env.example) ke `backend-go/.env` jika belum ada. Periksa pengaturan database sebelum menyalakan server. Variabel proses mengalahkan nilai di berkas tersebut.

Di terminal pertama, jalankan API.

```sh
cd backend-go
go run ./cmd
```

Di terminal kedua, jalankan antarmuka.

```sh
cd frontend
npm ci
npm run dev
```

Buka [aplikasi lokal](http://localhost:3000). API lokal menggunakan port 8080. Instalasi SQLite baru memiliki katalog kosong. Atur `ADMIN_PIN` untuk mengaktifkan panel admin. Jangan menyimpan nilai rahasia di Git.

### Pemeriksaan koneksi Supabase

Dari direktori `backend-go`, jalankan `go run ./cmd/check_db`. Perintah membaca `SUPABASE_DB_URL`, membuka transaksi baca-saja dan mencocokkan nama tabel serta kolom dengan model Go. Perintah ini tidak melakukan migrasi atau membaca data pengguna. Kode keluar 1 berarti koneksi bermasalah atau skema belum lengkap.

- Jika muncul `tenant/user not found`, buka [Dashboard Supabase](https://supabase.com/dashboard) dan pastikan proyek aktif. Di **Connect**, pilih **Transaction pooler** dan salin seluruh URI ke `SUPABASE_DB_URL` dalam `backend-go/.env`. Ganti placeholder dengan sandi database yang sudah di-encode untuk URI. Host, indeks klaster, region, nama pengguna dan referensi proyek harus cocok. Ikuti [panduan pooler Supabase](https://supabase.com/kb/troubleshooting/tenant-or-user-not-found). Jangan kirim URI atau sandi ke chat, log, maupun Git.
- Jika koneksi berhasil dan ada tabel atau kolom yang hilang, ikuti prosedur migrasi di bagian rilis. Periksa lagi sebelum menjalankan server. Pemeriksaan ini tidak memvalidasi indeks, hak akses tulis, atau isi tabel.
- Untuk pengembangan PowerShell tanpa koneksi Supabase, jalankan perintah berikut dari `backend-go` di terminal baru. SQLite menggunakan berkas lokal terpisah. Variabel hanya berlaku di terminal tersebut.

```powershell
$env:USE_SUPABASE = "false"
$env:AUTO_SYNC = "false"
$env:SQLITE_DB_PATH = "../maganghub.db"
go run ./cmd
```

## Akun dan lamaran

1. Di **Pengaturan akun**, buat pelacak lalu simpan kode akses pribadi di pengelola kata sandi. Kode hanya muncul sekali. Siapa pun yang memegang kode dapat mengakses seluruh riwayat pelacak.
2. Gunakan kode yang sama di perangkat lain. Database menyimpan hash kode dan hash sesi terpisah. Sesi perangkat berlaku 30 hari. Keluar hanya mencabut sesi perangkat itu.
3. Buka detail lowongan dan pilih **Lacak lamaran**. Perbarui status dan catatan di **Lamaran saya**. Pendaftaran yang sebenarnya dilakukan di [MagangHub](https://maganghub.kemnaker.go.id/).
4. Untuk impor JSON, gunakan ID MagangHub yang sudah ada di katalog. Impor maksimal 500 baris dalam satu permintaan berukuran maksimal 1 MiB. Daftar dengan ID tidak dikenal, ID ganda, status tidak valid atau tanggal tidak valid ditolak seluruhnya. Catatan pribadi dipertahankan.

```json
[{"lowongan_id":"ID_MAGANGHUB","status":"TERKIRIM","tanggal_melamar":"2026-10-30"}]
```

Status pelacak meliputi `BELUM_MELAMAR`, `TERKIRIM`, `SHORTLIST`, `DITOLAK` dan `DIBATALKAN`. Tidak diperlukan kata sandi, cookie atau token Kemnaker.

## Katalog

Katalog menyimpan lowongan per periode, termasuk lowongan yang sudah ditutup. Periksa status pendaftaran di [MagangHub](https://maganghub.kemnaker.go.id/). Kemnaker membagi [Batch 3 tahun 2026 menjadi 3A dan 3B](https://kemnaker.go.id/news/detail/maganghub-batch-3a-resmi-dimulai-55364-peserta-siap-jalani-program-pemagangan).

### Sumber arsip 2026

| Batch | Sumber | Cakupan waktu |
| --- | --- | --- |
| 2 | [Arsip Raihly](https://magangtracker.raihly.com/arsip/batch-2) | Lowongan September. Sumber hanya mencantumkan tanggal tayang. Tanggal pengamatan pelamar dibiarkan kosong. |
| 3A | [MagangHub Explorer](https://maganghub.ngerti.in/api-docs) | Arsip dasar 31 Oktober, revisi 4766. Tanggal diambil dari `observedAt` atau, jika kosong, `snapshotDate`. |
| 3B | [Maganghub Tracker](https://maghubtracker.algazcompany.com/) | Lowongan yang [tayang 27 November](https://kemnaker.go.id/news/detail/rekrutmen-dan-pengusulan-peserta-maganghub-batch-3b-berlangsung-210-desember). Arsip 1 Desember bersifat parsial. Sebagian angka pelamar berasal dari pembaruan sebelumnya. |

### Impor dari panel admin

Tombol **Impor arsip** dan penjadwal hanya membaca Explorer. Impor Batch 2 dan 3B dilakukan terpisah. Filter batch menampilkan nilai yang tersedia di database. Jika periode belum terverifikasi, impor Explorer memakai label “Arsip” beserta tanggalnya. Lowongan tanpa nomor batch tidak otomatis masuk Batch 1.

- **Sumber dan izin.** Impor memakai API publik Explorer dalam mode `keyword`. Periksa izin penggunaan ulang sebelum memublikasikan data. Dokumentasi akses publik belum memastikan izin redistribusi. Hindari scraping portal resmi sesuai [ketentuan Kemnaker, bagian 3.2](https://kemnaker.go.id/information/terms).
- **Jadwal.** Pilih **Impor arsip** di panel admin atau aktifkan `AUTO_SYNC=true` pada satu proses backend. Impor otomatis pertama berjalan setelah satu jam. Setelan awal memuat maksimal 50 halaman × 20 entri per proses. Batas nasional mencakup seluruh wilayah. Nonaktifkan Nasional untuk menjalankan masing-masing provinsi aktif.
- **Kelanjutan.** Kolom **Halaman berikutnya** menunjukkan posisi impor per wilayah. Setelah halaman terakhir, proses berikutnya mulai dari awal. Perubahan arsip dasar, filter provinsi, atau ukuran halaman memulai pembacaan ulang. Jeda antarhalaman minimal 1,1 detik. Jika sumber membalas HTTP 429, impor berhenti dan menyimpan waktu coba ulang sesuai `Retry-After`.
- **Validasi.** Impor melewati lowongan dengan kuota nol dan mencatat jumlahnya di riwayat. Kuota negatif atau tidak tersedia membatalkan impor. Semua halaman dalam satu proses divalidasi sebelum transaksi. Batasnya 50.000 baris atau 64 MiB respons per proses. Jika satu halaman atau penulisan gagal, data, riwayat, dan posisi halaman tetap seperti sebelum proses.
- **Tanggal dan riwayat.** Katalog diurutkan menurut waktu pengamatan. Filter `GET /api/vacancies?observed_on=2026-11-03` menggunakan hari kalender WIB dan dapat digabungkan dengan `batch`. Tanggal impor dan pengamatan ditampilkan terpisah. Indikator lebih dari tujuh hari menandakan umur data. Status pendaftaran perlu dicek di portal resmi.
- **Perubahan.** ID MagangHub mencegah duplikasi. Data lama tidak menimpa pengamatan lebih baru. Detail lowongan menampilkan hingga 30 catatan terakhir dari `GET /api/vacancies/:id/history`. Riwayat dimulai dari angka yang tersedia ketika pencatatan dimulai dan bertambah saat kuota, pelamar, atau label batch berubah. Pembersihan lowongan juga menghapus riwayatnya. Impor selanjutnya dapat memuat kembali data yang masih tersedia di sumber.

Rasio peluang dihitung dengan `min(1, kuota / (pendaftar + 1))`. Ambang tinggi 70% dan sedang 40%. Rasio hanya menggambarkan persaingan berdasarkan data yang tersedia. Pembersihan manual selalu menjaga lowongan yang terkait lamaran. Server tidak menghapus katalog secara otomatis saat menyala.

### Draf permohonan akses data MagangHub

Gunakan [prosedur PPID Kemnaker](https://ppid.kemnaker.go.id/tatacara-permohonan-informasi) dan [formulir resmi](https://ppid.kemnaker.go.id/formulir_permohonan_informasi.pdf). Isi identitas dan tanda tangan langsung pada formulir di luar repositori.

**Rincian informasi yang dimohonkan**

Mohon informasi mengenai akses resmi ke katalog lowongan MagangHub melalui API atau berkas CSV/JSON per batch. Data yang dibutuhkan mencakup ID lowongan, batch, posisi, penyelenggara, wilayah, program studi, kuota, jumlah pelamar agregat, jadwal pendaftaran, waktu pembaruan, dan tautan lowongan. Kami tidak membutuhkan identitas atau dokumen pelamar.

Mohon penjelasan mengenai prosedur memperoleh akses, batas permintaan, frekuensi pembaruan, masa penyimpanan, kewajiban atribusi, serta izin untuk menampilkan kembali informasi tersebut dan riwayat jumlah pelamar pada aplikasi publik. Jika diperlukan persetujuan terpisah, mohon arahan ke unit yang berwenang.

**Tujuan penggunaan informasi**

MagangTracking adalah aplikasi independen untuk membantu pencari magang membandingkan lowongan dan mencatat lamaran mereka. Aplikasi akan menampilkan waktu pengamatan dan tautan resmi Kemnaker agar pengguna dapat memeriksa jadwal serta persyaratan sebelum melamar.

**Cara memperoleh informasi**

Salinan elektronik melalui surel atau tautan unduh resmi.

## Pemeriksaan sebelum push

```sh
cd backend-go
go mod verify
go vet ./...
go build ./...
go test -count=1 ./...
cd ../frontend
npm ci
npm audit
npm run lint
npm run typecheck
npm run build
npx playwright install chromium --only-shell
npm test
```

Playwright menjalankan server Next.js dan Go pada loopback port 3419 dan 8419. Fixture memakai SQLite di memori. Untuk build khusus tes, set `NEXT_PUBLIC_API_URL=http://127.0.0.1:8419` saat build. Jangan deploy hasil build khusus tes. Alur [GitHub Actions](.github/workflows/checks.yml) juga menjalankan race detector di Linux.

Untuk tes PostgreSQL, gunakan `TEST_POSTGRES_DSN` khusus server uji, lalu jalankan `go test -count=1 ./router ./services ./cmd/check_db` dari `backend-go`. Setiap tes memakai skema sementara yang dibuang sesudahnya. Jangan gunakan URL produksi atau pooler transaksi untuk tes ini. Tes dengan `TEST_PUBLIC_ARCHIVE=1 go test -count=1 ./services -run TestPublicArchiveSample` membaca lima lowongan publik dan memakai SQLite sementara.

## Rilis dan migrasi

- Cadangkan database terlebih dahulu. Uji pemulihan cadangan dan migrasi pada salinan staging. Jangan jalankan CLI `cmd/sync_kemnaker_prodi` sebagai bagian rilis karena perintah itu mengubah data prodi berdasarkan kata kunci.
- Untuk Supabase, set `USE_SUPABASE=true` dan `SUPABASE_DB_URL` melalui penyimpanan rahasia server. Untuk migrasi pertama jalankan satu instance dengan `AUTO_MIGRATE=true` dan `AUTO_SYNC=false`. Pastikan skema `tracker_accounts`, `user_session_dbs`, `admin_session_dbs` serta tabel aplikasi dan konfigurasi tersedia. Migrasi katalog menambah `vacancy_observations`, `vacancies.source`, `scrape_configs.next_page`, `scrape_configs.cursor_key` dan `scrape_logs.retry_at`. Jalankan `go run ./cmd/check_db` setelah migrasi. Matikan `AUTO_MIGRATE` setelah migrasi. Batasi akses tabel privat ke backend, termasuk di Supabase Data API.
- Sesi lama tidak lagi valid. Baris `applications` lama tidak dihapus atau ditautkan berdasarkan email, nomor telepon, atau token lama. Verifikasi kepemilikan secara terpisah sebelum migrasi. Periksa duplikasi dan kemungkinan data contoh bersama pemilik. Pindahkan hanya entri terkonfirmasi ke ID pelacak baru dalam transaksi dengan rekonsiliasi jumlah dan catatan. Tidak ada migrasi massal otomatis.
- Gunakan HTTPS. Isi `ALLOWED_ORIGINS` dengan origin frontend yang diizinkan. Isi `TRUSTED_PROXIES` hanya dengan alamat atau CIDR reverse proxy tepercaya. Jika memakai `ALLOWED_ADMIN_EMAIL`, daftarkan ingress di `TRUSTED_PROXIES`, batasi akses langsung ke origin dan pastikan gateway memvalidasi Cloudflare Access serta mengganti header identitas dari klien. PIN admin tetap wajib.
- Isi `NEXT_PUBLIC_API_URL` dengan origin API sebelum build frontend. Jika kosong pada build produksi, sediakan reverse proxy `/api/*` pada origin yang sama. Periksa `GET /health`, login, pelacakan lintas perangkat, keluar, dan impor kecil di staging sebelum mengalihkan trafik.
- `AUTO_SYNC` mati secara default. Aktifkan hanya pada satu proses yang berjalan terus-menerus setelah sumber dan batas halaman diverifikasi. Penjadwal berjalan setiap jam. Kunci impor berlaku per proses.
- Untuk rollback, hentikan impor dan pulihkan layanan dari versi yang sudah diuji dengan salinan database yang sesuai. Hindari mengaktifkan kembali jalur login lama yang tidak memverifikasi identitas.
