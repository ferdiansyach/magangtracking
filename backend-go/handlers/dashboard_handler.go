package handlers

import (
	"net/http"
	"sync"
	"time"

	"backend-go/config"
	"backend-go/dto"
	"backend-go/middleware"
	"backend-go/models"

	"github.com/gin-gonic/gin"
)

var (
	dashboardCacheMutex sync.RWMutex
	cachedVacancyStats  *dto.VacancyStatsResponse
	cacheLastUpdated    time.Time
	cacheTTL            = 30 * time.Second
)

func GetDashboard(c *gin.Context) {
	db := config.DB

	// 1. Check In-Memory Cache for Vacancy Stats
	dashboardCacheMutex.RLock()
	var vacancyStats dto.VacancyStatsResponse
	useCache := cachedVacancyStats != nil && time.Since(cacheLastUpdated) < cacheTTL
	if useCache {
		vacancyStats = *cachedVacancyStats
	}
	dashboardCacheMutex.RUnlock()

	if !useCache {
		var totalVacancies, totalPerusahaan, totalKuota, totalPendaftar int64
		var avgPeluang float64

		db.Model(&models.Vacancy{}).Count(&totalVacancies)
		db.Table("vacancies").Select("COUNT(DISTINCT nama_perusahaan)").Scan(&totalPerusahaan)
		db.Model(&models.Vacancy{}).Select("COALESCE(SUM(kuota), 0)").Scan(&totalKuota)
		db.Model(&models.Vacancy{}).Select("COALESCE(SUM(jumlah_pendaftar), 0)").Scan(&totalPendaftar)
		db.Model(&models.Vacancy{}).Select("COALESCE(AVG(peluang_lolos), 0)").Scan(&avgPeluang)

		byProvinsi := make([]dto.ProvinsiCount, 0)
		db.Table("vacancies").
			Select("kode_provinsi as kode, CASE WHEN nama_provinsi != '' THEN nama_provinsi ELSE nama_kabupaten END as nama, COUNT(*) as count, COALESCE(SUM(kuota), 0) as total_kuota, COALESCE(SUM(jumlah_pendaftar), 0) as total_pendaftar, COALESCE(AVG(peluang_lolos), 0) as avg_peluang").
			Where("nama_provinsi != '' OR nama_kabupaten != ''").
			Group("kode_provinsi, CASE WHEN nama_provinsi != '' THEN nama_provinsi ELSE nama_kabupaten END").
			Order("count DESC").
			Limit(15).
			Scan(&byProvinsi)

		vacancyStats = dto.VacancyStatsResponse{
			TotalVacancies:  totalVacancies,
			TotalPerusahaan: totalPerusahaan,
			AvgPeluang:      avgPeluang,
			TotalKuota:      totalKuota,
			TotalPendaftar:  totalPendaftar,
			ByProvinsi:      byProvinsi,
		}

		dashboardCacheMutex.Lock()
		cachedVacancyStats = &vacancyStats
		cacheLastUpdated = time.Now()
		dashboardCacheMutex.Unlock()
	}

	// 2. Application Summary (Only calculate for logged-in user session, return 0 if logged out)
	var totalApp, belum, terkirim, shortlist, ditolak, dibatalkan int64
	var avgAppPeluang float64

	userSessionToken := c.GetHeader("X-User-Session")
	userSess := middleware.GetUserSession(userSessionToken)

	if userSess != nil {
		userID := userSess.UserID
		db.Model(&models.Application{}).Where("user_id = ?", userID).Count(&totalApp)
		db.Model(&models.Application{}).Where("user_id = ? AND status = ?", userID, models.StatusBelumMelamar).Count(&belum)
		db.Model(&models.Application{}).Where("user_id = ? AND status = ?", userID, models.StatusTerkirim).Count(&terkirim)
		db.Model(&models.Application{}).Where("user_id = ? AND status = ?", userID, models.StatusShortlist).Count(&shortlist)
		db.Model(&models.Application{}).Where("user_id = ? AND status = ?", userID, models.StatusDitolak).Count(&ditolak)
		db.Model(&models.Application{}).Where("user_id = ? AND status = ?", userID, models.StatusDibatalkan).Count(&dibatalkan)
		db.Raw("SELECT COALESCE(AVG(v.peluang_lolos), 0) FROM applications a JOIN vacancies v ON a.vacancy_id = v.id WHERE a.user_id = ?", userID).Scan(&avgAppPeluang)
	}

	appSummary := dto.ApplicationSummaryResponse{
		Total:        totalApp,
		BelumMelamar: belum,
		Terkirim:     terkirim,
		Shortlist:    shortlist,
		Ditolak:      ditolak,
		Dibatalkan:   dibatalkan,
		AvgPeluang:   avgAppPeluang,
	}

	// 3. Recent Vacancies
	recentVacancies := make([]models.Vacancy, 0)
	db.Order("id DESC").Limit(5).Find(&recentVacancies)

	// 4. Last Scrape Log
	var lastScrape models.ScrapeLog
	var lastScrapePtr *models.ScrapeLog
	if err := db.Order("id DESC").First(&lastScrape).Error; err == nil {
		lastScrapePtr = &lastScrape
	}

	c.JSON(http.StatusOK, dto.DashboardDataResponse{
		VacancyStats:       vacancyStats,
		ApplicationSummary: appSummary,
		RecentVacancies:    recentVacancies,
		LastScrape:         lastScrapePtr,
	})
}
