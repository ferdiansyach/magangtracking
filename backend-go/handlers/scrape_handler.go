package handlers

import (
	"errors"
	"fmt"
	"net/http"
	"strconv"
	"time"

	"backend-go/config"
	"backend-go/dto"
	"backend-go/models"
	"backend-go/services"

	"github.com/gin-gonic/gin"
	"gorm.io/gorm"
)

var defaultProvinces = []models.ScrapeConfig{
	{KodeProvinsi: "ALL", NamaProvinsi: "Semua Provinsi (Nasional)", IsActive: true, DelaySeconds: 1.5, MaxPages: 50, ItemsPerPage: 20},
	{KodeProvinsi: "31", NamaProvinsi: "DKI Jakarta", IsActive: true, DelaySeconds: 1.5, MaxPages: 50, ItemsPerPage: 20},
	{KodeProvinsi: "32", NamaProvinsi: "Jawa Barat", IsActive: true, DelaySeconds: 1.5, MaxPages: 50, ItemsPerPage: 20},
	{KodeProvinsi: "33", NamaProvinsi: "Jawa Tengah", IsActive: true, DelaySeconds: 1.5, MaxPages: 50, ItemsPerPage: 20},
	{KodeProvinsi: "35", NamaProvinsi: "Jawa Timur", IsActive: true, DelaySeconds: 1.5, MaxPages: 50, ItemsPerPage: 20},
	{KodeProvinsi: "36", NamaProvinsi: "Banten", IsActive: true, DelaySeconds: 1.5, MaxPages: 50, ItemsPerPage: 20},
	{KodeProvinsi: "12", NamaProvinsi: "Sumatera Utara", IsActive: true, DelaySeconds: 1.5, MaxPages: 50, ItemsPerPage: 20},
	{KodeProvinsi: "51", NamaProvinsi: "Bali", IsActive: true, DelaySeconds: 1.5, MaxPages: 50, ItemsPerPage: 20},
	{KodeProvinsi: "63", NamaProvinsi: "Kalimantan Selatan", IsActive: true, DelaySeconds: 1.5, MaxPages: 50, ItemsPerPage: 20},
	{KodeProvinsi: "73", NamaProvinsi: "Sulawesi Selatan", IsActive: true, DelaySeconds: 1.5, MaxPages: 50, ItemsPerPage: 20},
}

// Seed only a new installation. Existing custom configurations are left intact.
func InitScrapeConfig(db *gorm.DB) error {
	var count int64
	if err := db.Model(&models.ScrapeConfig{}).Count(&count).Error; err != nil || count > 0 {
		return err
	}
	rows := append([]models.ScrapeConfig(nil), defaultProvinces...)
	return db.Create(&rows).Error
}

func GetScrapeConfig(c *gin.Context) {
	configs := make([]models.ScrapeConfig, 0)
	if err := config.DB.Order("id ASC").Find(&configs).Error; err != nil {
		dbError(c)
		return
	}
	c.JSON(200, configs)
}

func TriggerScrape(c *gin.Context) {
	var req dto.TriggerScrapeRequest
	if err := c.ShouldBindJSON(&req); err != nil || req.SourceType != "explorer" {
		c.JSON(400, gin.H{"detail": "Pilih sumber arsip yang tersedia."})
		return
	}
	id, err := services.StartImport(config.DB, req.KodeProvinsi)
	if errors.Is(err, services.ErrRateLimited) {
		c.JSON(http.StatusTooManyRequests, gin.H{"detail": err.Error()})
		return
	}
	if errors.Is(err, services.ErrUnavailable) {
		c.JSON(409, gin.H{"detail": err.Error()})
		return
	}
	if err != nil {
		dbError(c)
		return
	}
	c.JSON(http.StatusAccepted, gin.H{"message": "Impor arsip dimulai. Pantau hasil di riwayat.", "log_id": id})
}

func UpdateScrapeConfig(c *gin.Context) {
	updateConfigInternal(c, 0)
}

func UpdateScrapeConfigByID(c *gin.Context) {
	idStr := c.Param("id")
	id, err := strconv.ParseUint(idStr, 10, 32)
	if err != nil || id == 0 {
		c.JSON(400, gin.H{"detail": "ID tidak valid."})
		return
	}
	updateConfigInternal(c, uint(id))
}

func updateConfigInternal(c *gin.Context, pathID uint) {
	db := config.DB

	var input struct {
		ID           uint     `json:"id"`
		KodeProvinsi *string  `json:"kode_provinsi"`
		NamaProvinsi *string  `json:"nama_provinsi"`
		IsActive     *bool    `json:"is_active"`
		DelaySeconds *float64 `json:"delay_seconds"`
		MaxPages     *int     `json:"max_pages"`
	}

	if err := c.ShouldBindJSON(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"detail": err.Error()})
		return
	}

	targetID := pathID
	if targetID == 0 {
		targetID = input.ID
	}

	var cfg models.ScrapeConfig
	if targetID > 0 {
		if err := db.First(&cfg, targetID).Error; err != nil && !errors.Is(err, gorm.ErrRecordNotFound) {
			dbError(c)
			return
		}
	} else {
		c.JSON(400, gin.H{"detail": "ID konfigurasi wajib diisi."})
		return
	}

	if cfg.ID == 0 {
		c.JSON(http.StatusNotFound, gin.H{"detail": "Konfigurasi tidak ditemukan"})
		return
	}

	if input.IsActive != nil {
		cfg.IsActive = *input.IsActive
	}
	if input.DelaySeconds != nil {
		cfg.DelaySeconds = *input.DelaySeconds
	}
	if input.MaxPages != nil {
		cfg.MaxPages = *input.MaxPages
	}
	if input.KodeProvinsi != nil && *input.KodeProvinsi != "" {
		cfg.KodeProvinsi = *input.KodeProvinsi
	}
	if input.NamaProvinsi != nil && *input.NamaProvinsi != "" {
		cfg.NamaProvinsi = *input.NamaProvinsi
	}

	if cfg.MaxPages < 1 || cfg.MaxPages > 1000 || cfg.DelaySeconds < 1.1 || cfg.DelaySeconds > 60 {
		c.JSON(400, gin.H{"detail": "Gunakan 1–1000 halaman dan jeda 1,1–60 detik."})
		return
	}
	if err := db.Omit("NextPage", "CursorKey").Save(&cfg).Error; err != nil {
		dbError(c)
		return
	}
	c.JSON(http.StatusOK, cfg)
}

func GetScrapeLogs(c *gin.Context) {
	db := config.DB
	logs := make([]models.ScrapeLog, 0)
	if err := db.Order("id DESC").Limit(20).Find(&logs).Error; err != nil {
		dbError(c)
		return
	}
	c.JSON(http.StatusOK, logs)
}

func cleanupRequest(c *gin.Context) (dto.ScrapeCleanupRequest, bool) {
	var req dto.ScrapeCleanupRequest
	if err := c.ShouldBindJSON(&req); err != nil || req.OlderThanDays < 1 || req.OlderThanDays > 3650 || (!req.DeleteVacancies && !req.DeleteLogs) || (req.DeleteVacancies && !req.KeepApplied) {
		c.JSON(400, gin.H{"detail": "Pilih target dan retensi 1–3650 hari. Lowongan yang dilacak wajib dilindungi."})
		return req, false
	}
	return req, true
}

func oldVacancies(db *gorm.DB, cutoff time.Time) *gorm.DB {
	return db.Model(&models.Vacancy{}).Where("((scraped_at > '1970-01-01' AND scraped_at < ?) OR ((scraped_at <= '1970-01-01' OR scraped_at IS NULL) AND created_at < ?))", cutoff, cutoff)
}

func oldLogs(db *gorm.DB, cutoff time.Time) *gorm.DB {
	return db.Model(&models.ScrapeLog{}).Where("started_at < ? AND status <> ? AND (retry_at IS NULL OR retry_at <= ?)", cutoff, "RUNNING", time.Now().UTC())
}

const protectedVacancy = "EXISTS (SELECT 1 FROM applications WHERE applications.vacancy_id = vacancies.id)"

func PreviewScrapeCleanup(c *gin.Context) {
	req, ok := cleanupRequest(c)
	if !ok {
		return
	}
	cutoff := time.Now().AddDate(0, 0, -req.OlderThanDays)
	preview := dto.ScrapeCleanupPreviewResponse{CutoffDate: cutoff.Format(time.RFC3339)}
	db := config.DB
	if req.DeleteVacancies {
		if oldVacancies(db, cutoff).Count(&preview.TotalVacanciesMatched).Error != nil || oldVacancies(db, cutoff).Where(protectedVacancy).Count(&preview.ProtectedVacancies).Error != nil {
			dbError(c)
			return
		}
		preview.VacanciesToDelete = max(0, preview.TotalVacanciesMatched-preview.ProtectedVacancies)
	}
	if req.DeleteLogs && oldLogs(db, cutoff).Count(&preview.LogsToDelete).Error != nil {
		dbError(c)
		return
	}
	c.JSON(200, preview)
}

func ExecuteScrapeCleanup(c *gin.Context) {
	req, ok := cleanupRequest(c)
	if !ok {
		return
	}
	now := time.Now()
	cutoff := now.AddDate(0, 0, -req.OlderThanDays)
	var out dto.ScrapeCleanupResponse
	err := config.DB.Transaction(func(tx *gorm.DB) error {
		if req.DeleteVacancies {
			res := oldVacancies(tx, cutoff).Where("NOT " + protectedVacancy).Delete(&models.Vacancy{})
			if res.Error != nil {
				return res.Error
			}
			out.VacanciesDeleted = res.RowsAffected
		}
		if req.DeleteLogs {
			res := oldLogs(tx, cutoff).Delete(&models.ScrapeLog{})
			if res.Error != nil {
				return res.Error
			}
			out.LogsDeleted = res.RowsAffected
		}
		out.Message = fmt.Sprintf("%d lowongan dan %d log dihapus. Semua lamaran tetap tersimpan.", out.VacanciesDeleted, out.LogsDeleted)
		return tx.Create(&models.ScrapeLog{StartedAt: now, FinishedAt: &now, Status: "SUCCESS", KodeProvinsi: "CLEANUP", TotalVacancies: int(out.VacanciesDeleted), ErrorMessage: out.Message}).Error
	})
	if err != nil {
		dbError(c)
		return
	}
	c.JSON(200, out)
}
