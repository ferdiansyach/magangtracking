package handlers

import (
	"net/http"

	"backend-go/config"
	"backend-go/dto"
	"backend-go/middleware"
	"backend-go/models"

	"github.com/gin-gonic/gin"
	"gorm.io/gorm"
)

func GetDashboard(c *gin.Context) {
	db := config.DB
	var vacancyStats dto.VacancyStatsResponse
	if err := db.Table("vacancies").Select(`COUNT(*) AS total_vacancies, COUNT(DISTINCT NULLIF(nama_perusahaan,'')) AS total_perusahaan,
 COALESCE(SUM(kuota),0) AS total_kuota, COALESCE(SUM(jumlah_pendaftar),0) AS total_pendaftar,
 COALESCE(AVG(peluang_lolos),0) AS avg_peluang`).Scan(&vacancyStats).Error; err != nil {
		dbError(c)
		return
	}
	byProvinsi := make([]dto.ProvinsiCount, 0)
	if err := db.Table("vacancies").
		Select("kode_provinsi as kode, CASE WHEN nama_provinsi != '' THEN nama_provinsi ELSE nama_kabupaten END as nama, COUNT(*) as count, COALESCE(SUM(kuota), 0) as total_kuota, COALESCE(SUM(jumlah_pendaftar), 0) as total_pendaftar, COALESCE(AVG(peluang_lolos), 0) as avg_peluang").
		Where("nama_provinsi != '' OR nama_kabupaten != ''").
		Group("kode_provinsi, CASE WHEN nama_provinsi != '' THEN nama_provinsi ELSE nama_kabupaten END").
		Order("count DESC").
		Limit(15).
		Scan(&byProvinsi).Error; err != nil {
		dbError(c)
		return
	}
	vacancyStats.ByProvinsi = byProvinsi
	var appSummary dto.ApplicationSummaryResponse
	userSess, err := middleware.GetUserSession(c.GetHeader("X-User-Session"))
	if err != nil {
		dbError(c)
		return
	}
	if userSess != nil {
		appSummary, err = applicationSummary(db, userSess.UserID)
		if err != nil {
			dbError(c)
			return
		}
	}
	recentVacancies := make([]models.Vacancy, 0)
	if err := db.Order("scraped_at DESC NULLS LAST, id DESC").Limit(5).Find(&recentVacancies).Error; err != nil {
		dbError(c)
		return
	}
	catalog, err := catalogInfo(db, db.Model(&models.Vacancy{}))
	if err != nil {
		dbError(c)
		return
	}
	var lastScrapePtr *models.ScrapeLog
	if catalog.LastSuccess != nil {
		lastScrapePtr = &models.ScrapeLog{Status: "SUCCESS", FinishedAt: catalog.LastSuccess}
	}

	c.JSON(http.StatusOK, dto.DashboardDataResponse{
		TrackerConnected:   userSess != nil,
		VacancyStats:       vacancyStats,
		ApplicationSummary: appSummary,
		RecentVacancies:    recentVacancies,
		LastScrape:         lastScrapePtr,
		Catalog:            catalog,
	})
}

// The observation belongs to the selected results. Sync status concerns the entire catalog.
func catalogInfo(db, query *gorm.DB) (dto.CatalogInfo, error) {
	var out dto.CatalogInfo
	var latest models.Vacancy
	result := query.Select("scraped_at").Where("scraped_at > ?", "1970-01-01").Order("scraped_at DESC").Limit(1).Find(&latest)
	if result.Error != nil {
		return out, result.Error
	}
	if result.RowsAffected > 0 {
		out.LatestObservation = &latest.ScrapedAt
	}
	var job models.ScrapeLog
	if err := db.Select("status", "finished_at").Where("kode_provinsi <> ?", "CLEANUP").Order("id DESC").Limit(1).Find(&job).Error; err != nil {
		return out, err
	}
	out.ImportStatus = job.Status
	if job.Status != "SUCCESS" && job.Status != "" {
		var success models.ScrapeLog
		if err := db.Select("finished_at").Where("kode_provinsi <> ? AND status = ?", "CLEANUP", "SUCCESS").Order("id DESC").Limit(1).Find(&success).Error; err != nil {
			return out, err
		}
		out.LastSuccess = success.FinishedAt
	} else {
		out.LastSuccess = job.FinishedAt
	}
	return out, nil
}
