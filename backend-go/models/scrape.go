package models

import "time"

type ScrapeConfig struct {
	ID           uint      `gorm:"primaryKey;autoIncrement" json:"id"`
	KodeProvinsi string    `gorm:"type:varchar(10);default:''" json:"kode_provinsi"`
	NamaProvinsi string    `gorm:"type:varchar(100);default:''" json:"nama_provinsi"`
	IsActive     bool      `gorm:"default:true" json:"is_active"`
	DelaySeconds float64   `gorm:"default:1.5" json:"delay_seconds"`
	MaxPages     int       `gorm:"default:50" json:"max_pages"`
	ItemsPerPage int       `gorm:"default:20" json:"items_per_page"`
	NextPage     int       `gorm:"default:1" json:"next_page"`
	CursorKey    string    `json:"-"`
	CreatedAt    time.Time `json:"created_at"`
	UpdatedAt    time.Time `json:"updated_at"`
}

type ScrapeLog struct {
	ID               uint       `gorm:"primaryKey;autoIncrement" json:"id"`
	StartedAt        time.Time  `json:"started_at"`
	FinishedAt       *time.Time `json:"finished_at"`
	Status           string     `gorm:"type:varchar(20);default:'RUNNING'" json:"status"`
	TotalPages       int        `gorm:"default:0" json:"total_pages"`
	TotalVacancies   int        `gorm:"default:0" json:"total_vacancies"`
	NewVacancies     int        `gorm:"default:0" json:"new_vacancies"`
	UpdatedVacancies int        `gorm:"default:0" json:"updated_vacancies"`
	KodeProvinsi     string     `gorm:"type:varchar(10)" json:"kode_provinsi"`
	ErrorMessage     string     `gorm:"type:text" json:"error_message"`
	RetryAt          *time.Time `json:"retry_at,omitempty"`
}
