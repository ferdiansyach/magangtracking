package models

import "time"

type Vacancy struct {
	ID              uint      `gorm:"primaryKey;autoIncrement" json:"id"`
	MaganghubID     string    `gorm:"uniqueIndex;type:varchar(64)" json:"maganghub_id"`
	NamaPerusahaan  string    `gorm:"type:varchar(255);index" json:"nama_perusahaan"`
	Posisi          string    `gorm:"type:varchar(255);index" json:"posisi"`
	DeskripsiPosisi string    `gorm:"type:text" json:"deskripsi_posisi"`
	NamaKabupaten   string    `gorm:"type:varchar(100);index" json:"nama_kabupaten"`
	KodeProvinsi    string    `gorm:"type:varchar(10)" json:"kode_provinsi"`
	NamaProvinsi    string    `gorm:"type:varchar(100)" json:"nama_provinsi"`
	ProgramStudi    string    `gorm:"type:text" json:"program_studi"`
	Kuota           int       `gorm:"default:1" json:"kuota"`
	JumlahPendaftar int       `gorm:"default:0" json:"jumlah_pendaftar"`
	IsPemerintah    bool      `gorm:"default:false" json:"is_pemerintah"`
	TanggalMulai    string    `gorm:"type:varchar(50)" json:"tanggal_mulai"`
	TanggalSelesai  string    `gorm:"type:varchar(50)" json:"tanggal_selesai"`
	PeluangLolos    float64   `gorm:"type:decimal(5,4);default:1.0" json:"peluang_lolos"`
	Batch           string    `gorm:"type:varchar(50);default:'Batch 1 2026';index" json:"batch"`
	Tahun           int       `gorm:"default:2026;index" json:"tahun"`
	LogoURL         string    `gorm:"type:text" json:"logo_url"`
	DetailURL       string    `gorm:"type:text" json:"detail_url"`
	ScrapedAt       time.Time `json:"scraped_at"`
	CreatedAt       time.Time `json:"created_at"`
	UpdatedAt       time.Time `json:"updated_at"`

	// Transient computed field for user status
	ApplicationStatus *string `gorm:"-" json:"application_status"`
}
