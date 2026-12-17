package dto

import (
	"time"

	"backend-go/models"
)

type CatalogInfo struct {
	LatestObservation *time.Time `json:"latest_observation"`
	LastSuccess       *time.Time `json:"last_success"`
	ImportStatus      string     `json:"import_status"`
}

type VacancyListResponse struct {
	Items      []models.Vacancy       `json:"items"`
	Total      int64                  `json:"total"`
	Page       int                    `json:"page"`
	PerPage    int                    `json:"per_page"`
	TotalPages int                    `json:"total_pages"`
	Stats      MajorAnalyticsResponse `json:"stats"`
	Catalog    CatalogInfo            `json:"catalog"`
}

type ApplicationListResponse struct {
	Items []models.Application `json:"items"`
	Total int64                `json:"total"`
}

type ApplicationSummaryResponse struct {
	Total        int64   `json:"total"`
	BelumMelamar int64   `json:"belum_melamar"`
	Terkirim     int64   `json:"terkirim"`
	Shortlist    int64   `json:"shortlist"`
	Ditolak      int64   `json:"ditolak"`
	Dibatalkan   int64   `json:"dibatalkan"`
	AvgPeluang   float64 `json:"avg_peluang"`
}

type DashboardDataResponse struct {
	TrackerConnected   bool                       `json:"tracker_connected"`
	VacancyStats       VacancyStatsResponse       `json:"vacancy_stats"`
	ApplicationSummary ApplicationSummaryResponse `json:"application_summary"`
	RecentVacancies    []models.Vacancy           `json:"recent_vacancies"`
	LastScrape         *models.ScrapeLog          `json:"last_scrape"`
	Catalog            CatalogInfo                `json:"catalog"`
}

type VacancyStatsResponse struct {
	TotalVacancies  int64           `json:"total_vacancies"`
	TotalPerusahaan int64           `json:"total_perusahaan"`
	AvgPeluang      float64         `json:"avg_peluang"`
	TotalKuota      int64           `json:"total_kuota"`
	TotalPendaftar  int64           `json:"total_pendaftar"`
	ByProvinsi      []ProvinsiCount `json:"by_provinsi" gorm:"-"`
}

type ProvinsiCount struct {
	Kode           string  `json:"kode"`
	Nama           string  `json:"nama"`
	Count          int64   `json:"count"`
	TotalKuota     int64   `json:"total_kuota"`
	TotalPendaftar int64   `json:"total_pendaftar"`
	AvgPeluang     float64 `json:"avg_peluang"`
}

type CreateApplicationRequest struct {
	VacancyID uint                     `json:"vacancy_id" binding:"required"`
	Status    models.ApplicationStatus `json:"status" binding:"omitempty,oneof=BELUM_MELAMAR TERKIRIM SHORTLIST DITOLAK DIBATALKAN"`
}

type UpdateApplicationRequest struct {
	Status         *models.ApplicationStatus `json:"status" binding:"omitempty,oneof=BELUM_MELAMAR TERKIRIM SHORTLIST DITOLAK DIBATALKAN"`
	CatatanPribadi *string                   `json:"catatan_pribadi" binding:"omitempty,max=4000"`
}

type ConnectAccountRequest struct {
	Create     bool   `json:"create"`
	AccessCode string `json:"access_code"`
}

type SyncJsonRequest struct {
	JsonText string `json:"json_text" binding:"required"`
}

type TriggerScrapeRequest struct {
	KodeProvinsi string `json:"kode_provinsi"`
	SourceType   string `json:"source_type"`
}

type TopCompanyStat struct {
	NamaPerusahaan string `json:"nama_perusahaan"`
	TotalVacancies int64  `json:"total_vacancies"`
	TotalKuota     int64  `json:"total_kuota"`
}

type MajorAnalyticsResponse struct {
	Prodi          string  `json:"prodi"`
	TotalVacancies int64   `json:"total_vacancies"`
	TotalKuota     int64   `json:"total_kuota"`
	TotalPendaftar int64   `json:"total_pendaftar"`
	AvgPeluang     float64 `json:"avg_peluang"`
}

type AnalyticsDataResponse struct {
	MajorAnalytics      MajorAnalyticsResponse `json:"major_analytics"`
	GoldenOpportunities []models.Vacancy       `json:"golden_opportunities"`
	TopCompanies        []TopCompanyStat       `json:"top_companies"`
	AvailableMajors     []string               `json:"available_majors"`
	PopularMajors       []string               `json:"popular_majors"`
}

type ScrapeCleanupRequest struct {
	OlderThanDays   int  `json:"older_than_days"`
	KeepApplied     bool `json:"keep_applied"`
	DeleteVacancies bool `json:"delete_vacancies"`
	DeleteLogs      bool `json:"delete_logs"`
}

type ScrapeCleanupPreviewResponse struct {
	CutoffDate            string `json:"cutoff_date"`
	TotalVacanciesMatched int64  `json:"total_vacancies_matched"`
	ProtectedVacancies    int64  `json:"protected_vacancies"`
	VacanciesToDelete     int64  `json:"vacancies_to_delete"`
	LogsToDelete          int64  `json:"logs_to_delete"`
}

type ScrapeCleanupResponse struct {
	Message          string `json:"message"`
	VacanciesDeleted int64  `json:"vacancies_deleted"`
	LogsDeleted      int64  `json:"logs_deleted"`
}
