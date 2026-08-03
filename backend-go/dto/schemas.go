package dto

import "backend-go/models"

type VacancyListResponse struct {
	Items      []models.Vacancy `json:"items"`
	Total      int64            `json:"total"`
	Page       int              `json:"page"`
	PerPage    int              `json:"per_page"`
	TotalPages int              `json:"total_pages"`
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
	VacancyStats       VacancyStatsResponse       `json:"vacancy_stats"`
	ApplicationSummary ApplicationSummaryResponse `json:"application_summary"`
	RecentVacancies    []models.Vacancy           `json:"recent_vacancies"`
	LastScrape         *models.ScrapeLog          `json:"last_scrape"`
}

type VacancyStatsResponse struct {
	TotalVacancies  int64           `json:"total_vacancies"`
	TotalPerusahaan int64           `json:"total_perusahaan"`
	AvgPeluang      float64         `json:"avg_peluang"`
	TotalKuota      int64           `json:"total_kuota"`
	TotalPendaftar  int64           `json:"total_pendaftar"`
	ByProvinsi      []ProvinsiCount `json:"by_provinsi"`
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
	Status    models.ApplicationStatus `json:"status"`
}

type UpdateApplicationRequest struct {
	Status         *models.ApplicationStatus `json:"status"`
	CatatanPribadi *string                   `json:"catatan_pribadi"`
}

type ConnectAccountRequest struct {
	Username string `json:"username" binding:"required"`
	Password string `json:"password" binding:"required"`
}

type SyncTokenRequest struct {
	Token string `json:"token" binding:"required"`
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

