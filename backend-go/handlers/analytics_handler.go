package handlers

import (
	"net/http"
	"strings"

	"backend-go/config"
	"backend-go/dto"
	"backend-go/models"

	"github.com/gin-gonic/gin"
)

const aggregateColumns = `COUNT(*) AS total_vacancies, COALESCE(SUM(kuota),0) AS total_kuota,
 COALESCE(SUM(jumlah_pendaftar),0) AS total_pendaftar, COALESCE(AVG(peluang_lolos),0) AS avg_peluang`

// GetDashboardAnalytics handles GET /api/dashboard/analytics
func GetDashboardAnalytics(c *gin.Context) {
	db := config.DB
	if db == nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Database tidak terhubung"})
		return
	}

	prodi := strings.TrimSpace(c.Query("prodi"))
	if prodi == "" {
		prodi = "Semua Jurusan"
	}

	// 1. Major Analytics
	var majorStats dto.MajorAnalyticsResponse
	majorStats.Prodi = prodi

	filter := prodi
	if strings.EqualFold(prodi, "Semua Jurusan") || strings.EqualFold(prodi, "Semua") {
		filter = ""
	}
	if err := buildVacancyQuery(db, "", "", filter, "", "", "", "").Select(aggregateColumns).Scan(&majorStats).Error; err != nil {
		dbError(c)
		return
	}

	var goldenVacancies []models.Vacancy
	if err := db.Where("kuota >= 2 AND peluang_lolos >= ?", 0.7).Order("peluang_lolos DESC, kuota DESC, id DESC").Limit(5).Find(&goldenVacancies).Error; err != nil {
		dbError(c)
		return
	}

	// 3. Top Companies by Total Quota
	var topCompanies []dto.TopCompanyStat
	if err := db.Table("vacancies").
		Select("nama_perusahaan, COUNT(*) as total_vacancies, COALESCE(SUM(kuota), 0) as total_kuota").
		Where("nama_perusahaan != ''").
		Group("nama_perusahaan").
		Order("total_kuota DESC").
		Limit(5).
		Scan(&topCompanies).Error; err != nil {
		dbError(c)
		return
	}

	// 4. Fetch Available Majors dynamically from Kemnaker DB
	var availableMajors []string
	if err := db.Table("vacancies").
		Select("DISTINCT program_studi").
		Where("program_studi != ''").
		Limit(25).
		Pluck("program_studi", &availableMajors).Error; err != nil {
		dbError(c)
		return
	}

	popularMajors := []string{
		"Semua Jurusan",
		"Sistem Informasi",
		"Teknik Informatika",
		"Manajemen",
		"Desain Grafis",
		"Akuntansi",
		"Ilmu Komunikasi",
		"Teknik Elektro",
	}

	response := dto.AnalyticsDataResponse{
		MajorAnalytics:      majorStats,
		GoldenOpportunities: goldenVacancies,
		TopCompanies:        topCompanies,
		AvailableMajors:     availableMajors,
		PopularMajors:       popularMajors,
	}

	c.JSON(http.StatusOK, response)
}
