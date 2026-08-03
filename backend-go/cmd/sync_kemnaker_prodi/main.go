package main

import (
	"log"

	"backend-go/config"

	"github.com/joho/godotenv"
)

type ProdiRule struct {
	Keywords     []string
	ProgramStudi string
}

func main() {
	_ = godotenv.Load(".env")
	log.Println("🚀 Fast Batch Syncing Kemnaker Program Studi Qualifications...")
	db := config.InitDB()
	if db == nil {
		log.Fatal("❌ Database connection failed")
	}

	rules := []ProdiRule{
		{
			Keywords:     []string{"desain grafis", "graphic design", "dkv", "desain komunikasi visual", "design grafis"},
			ProgramStudi: "Multimedia, Pendidikan Multimedia, Desain Komunikasi Visual, Teknik Multimedia, Desain Media",
		},
		{
			Keywords:     []string{"editor", "videografer", "video", "animasi", "multimedia"},
			ProgramStudi: "Multimedia, Desain Komunikasi Visual, Penyiaran, Film dan Televisi, Seni Rupa, Desain Media",
		},
		{
			Keywords:     []string{"fullstack", "developer", "programmer", "software", "backend", "frontend", "mobile", "android", "ios"},
			ProgramStudi: "Teknik Informatika, Sistem Informasi, Rekayasa Perangkat Lunak, Ilmu Komputer, Teknik Komputer, Teknologi Informasi",
		},
		{
			Keywords:     []string{"network", "jaringan", "cyber", "sysadmin", "infrastructure", "it support"},
			ProgramStudi: "Teknik Informatika, Sistem Informasi, Teknik Komputer, Rekayasa Jaringan, Teknologi Informasi",
		},
		{
			Keywords:     []string{"data engineer", "data analyst", "data science", "statistisi", "statistik"},
			ProgramStudi: "Statistika, Sains Data, Matematika, Teknik Informatika, Sistem Informasi, Ilmu Komputer",
		},
		{
			Keywords:     []string{"sistem informasi", "system analyst", "business analyst", "product manager", "product owner"},
			ProgramStudi: "Sistem Informasi, Teknik Informatika, Manajemen Informatika, Rekayasa Perangkat Lunak, Ilmu Komputer",
		},
		{
			Keywords:     []string{"akuntansi", "keuangan", "pajak", "audit", "finance", "perbankan"},
			ProgramStudi: "Akuntansi, Manajemen Keuangan, Perbankan, Ekonomi, Akuntansi Sektor Publik, Keuangan Daerah",
		},
		{
			Keywords:     []string{"sdm", "hrd", "personalia", "recruitment", "psikolog", "psikologi"},
			ProgramStudi: "Psikologi, Manajemen SDM, Administrasi Bisnis, Hukum, Administrasi Publik, Ilmu Komunikasi",
		},
		{
			Keywords:     []string{"hukum", "legal", "advokat", "peraturan"},
			ProgramStudi: "Hukum, Ilmu Hukum, Hukum Bisnis, Hukum Tata Negara, Hukum Administrasi Negara",
		},
		{
			Keywords:     []string{"komunikasi", "public relation", "humas", "social media", "copywriter", "pemasaran", "marketing"},
			ProgramStudi: "Ilmu Komunikasi, Hubungan Masyarakat, Jurnalistik, Desain Komunikasi Visual, Bahasa dan Sastra, Penyiaran",
		},
		{
			Keywords:     []string{"arsip", "kearsipan", "sekretaris", "administrasi perkantoran"},
			ProgramStudi: "Kearsipan, Manajemen Informasi, Administrasi Perkantoran, Manajemen Publik, Sekretari",
		},
		{
			Keywords:     []string{"perkebunan", "pertanian", "agribisnis", "kehutanan"},
			ProgramStudi: "Pertanian, Agribisnis, Agroteknologi, Ilmu Tanah, Kehutanan, Manajemen Agribisnis",
		},
		{
			Keywords:     []string{"perawat", "dokter", "kesehatan", "farmasi", "gizi"},
			ProgramStudi: "Keperawatan, Ilmu Kesehatan, Kesehatan Masyarakat, Farmasi, Kedokteran, Ilmu Gizi",
		},
		{
			Keywords:     []string{"elektro", "otomasi", "instrumentasi", "listrik"},
			ProgramStudi: "Teknik Elektro, Mechatronika, Otomasi Industri, Teknik Fisika, Teknik Komputer",
		},
		{
			Keywords:     []string{"sipil", "arsitektur", "konstruksi", "tata kota"},
			ProgramStudi: "Teknik Sipil, Arsitektur, Perencanaan Wilayah dan Kota, Teknik Lingkungan",
		},
	}

	totalUpdated := int64(0)

	for _, rule := range rules {
		for _, kw := range rule.Keywords {
			pattern := "%" + kw + "%"
			res := db.Exec(`
				UPDATE vacancies 
				SET program_studi = ? 
				WHERE (LOWER(posisi) LIKE ? OR LOWER(deskripsi_posisi) LIKE ?)
			`, rule.ProgramStudi, pattern, pattern)
			if res.Error == nil {
				totalUpdated += res.RowsAffected
			}
		}
	}

	// Set remaining empty/generic to fallback
	db.Exec(`
		UPDATE vacancies 
		SET program_studi = 'Semua Jurusan (Sarjana / Diploma)' 
		WHERE program_studi IS NULL OR program_studi = ''
	`)

	log.Printf("🎉 Successfully synchronized Kemnaker Program Studi qualifications across all vacancies (Affected records: %d)!", totalUpdated)
}
