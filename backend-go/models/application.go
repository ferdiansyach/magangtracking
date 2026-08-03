package models

import "time"

type ApplicationStatus string

const (
	StatusBelumMelamar ApplicationStatus = "BELUM_MELAMAR"
	StatusTerkirim     ApplicationStatus = "TERKIRIM"
	StatusShortlist    ApplicationStatus = "SHORTLIST"
	StatusDitolak      ApplicationStatus = "DITOLAK"
	StatusDibatalkan   ApplicationStatus = "DIBATALKAN"
)

type Application struct {
	ID             uint              `gorm:"primaryKey;autoIncrement" json:"id"`
	UserID         string            `gorm:"type:varchar(255);index;default:''" json:"user_id"`
	VacancyID      uint              `gorm:"index" json:"vacancy_id"`
	Status         ApplicationStatus `gorm:"type:varchar(30);default:'BELUM_MELAMAR';index" json:"status"`
	CatatanPribadi string            `gorm:"type:text" json:"catatan_pribadi"`
	TanggalMelamar *time.Time        `json:"tanggal_melamar"`
	CreatedAt      time.Time         `json:"created_at"`
	UpdatedAt      time.Time         `json:"updated_at"`

	// Relations
	Vacancy *Vacancy `gorm:"foreignKey:VacancyID" json:"vacancy"`
}
