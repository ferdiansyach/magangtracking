package handlers

import (
	"net/http"
	"strings"

	"backend-go/config"
	"backend-go/dto"
	"backend-go/models"

	"github.com/gin-gonic/gin"
)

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

	var totalVacancies, totalKuota, totalPendaftar int64
	var avgPeluang float64

	if strings.EqualFold(prodi, "Semua Jurusan") || strings.EqualFold(prodi, "Semua") {
		db.Model(&models.Vacancy{}).Count(&totalVacancies)
		db.Model(&models.Vacancy{}).Select("COALESCE(SUM(kuota), 0)").Scan(&totalKuota)
		db.Model(&models.Vacancy{}).Select("COALESCE(SUM(jumlah_pendaftar), 0)").Scan(&totalPendaftar)
		db.Model(&models.Vacancy{}).Select("COALESCE(AVG(peluang_lolos), 0)").Scan(&avgPeluang)
	} else {
		prodiPattern := "%" + prodi + "%"
		db.Model(&models.Vacancy{}).
			Where("program_studi LIKE ? OR posisi LIKE ? OR deskripsi_posisi LIKE ?", prodiPattern, prodiPattern, prodiPattern).
			Count(&totalVacancies)

		if totalVacancies == 0 {
			var keyword string
			if strings.Contains(strings.ToLower(prodi), "informasi") || strings.Contains(strings.ToLower(prodi), "komputer") {
				keyword = "%Informatika%"
			} else if strings.Contains(strings.ToLower(prodi), "manajemen") || strings.Contains(strings.ToLower(prodi), "bisnis") {
				keyword = "%Manajemen%"
			} else {
				keyword = "%Semua Jurusan%"
			}

			db.Model(&models.Vacancy{}).
				Where("program_studi LIKE ? OR posisi LIKE ? OR deskripsi_posisi LIKE ?", keyword, keyword, keyword).
				Count(&totalVacancies)

			db.Model(&models.Vacancy{}).
				Where("program_studi LIKE ? OR posisi LIKE ? OR deskripsi_posisi LIKE ?", keyword, keyword, keyword).
				Select("COALESCE(SUM(kuota), 0)").Scan(&totalKuota)

			db.Model(&models.Vacancy{}).
				Where("program_studi LIKE ? OR posisi LIKE ? OR deskripsi_posisi LIKE ?", keyword, keyword, keyword).
				Select("COALESCE(SUM(jumlah_pendaftar), 0)").Scan(&totalPendaftar)

			db.Model(&models.Vacancy{}).
				Where("program_studi LIKE ? OR posisi LIKE ? OR deskripsi_posisi LIKE ?", keyword, keyword, keyword).
				Select("COALESCE(AVG(peluang_lolos), 0)").Scan(&avgPeluang)
		} else {
			db.Model(&models.Vacancy{}).
				Where("program_studi LIKE ? OR posisi LIKE ? OR deskripsi_posisi LIKE ?", prodiPattern, prodiPattern, prodiPattern).
				Select("COALESCE(SUM(kuota), 0)").Scan(&totalKuota)

			db.Model(&models.Vacancy{}).
				Where("program_studi LIKE ? OR posisi LIKE ? OR deskripsi_posisi LIKE ?", prodiPattern, prodiPattern, prodiPattern).
				Select("COALESCE(SUM(jumlah_pendaftar), 0)").Scan(&totalPendaftar)

			db.Model(&models.Vacancy{}).
				Where("program_studi LIKE ? OR posisi LIKE ? OR deskripsi_posisi LIKE ?", prodiPattern, prodiPattern, prodiPattern).
				Select("COALESCE(AVG(peluang_lolos), 0)").Scan(&avgPeluang)
		}
	}

	majorStats.TotalVacancies = totalVacancies
	majorStats.TotalKuota = totalKuota
	majorStats.TotalPendaftar = totalPendaftar
	majorStats.AvgPeluang = avgPeluang

	// 2. Golden Opportunities (Peluang Emas)
	var goldenVacancies []models.Vacancy
	db.Model(&models.Vacancy{}).
		Where("kuota >= 2 AND (jumlah_pendaftar < kuota * 5 OR jumlah_pendaftar < 30)").
		Order("peluang_lolos DESC, kuota DESC").
		Limit(5).
		Find(&goldenVacancies)

	if len(goldenVacancies) == 0 {
		db.Model(&models.Vacancy{}).Order("peluang_lolos DESC").Limit(5).Find(&goldenVacancies)
	}

	// 3. Top Companies by Total Quota
	var topCompanies []dto.TopCompanyStat
	db.Table("vacancies").
		Select("nama_perusahaan, COUNT(*) as total_vacancies, COALESCE(SUM(kuota), 0) as total_kuota").
		Where("nama_perusahaan != ''").
		Group("nama_perusahaan").
		Order("total_kuota DESC").
		Limit(5).
		Scan(&topCompanies)

	// 4. Fetch Available Majors dynamically from Kemnaker DB
	var availableMajors []string
	db.Table("vacancies").
		Select("DISTINCT program_studi").
		Where("program_studi != ''").
		Limit(25).
		Pluck("program_studi", &availableMajors)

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
