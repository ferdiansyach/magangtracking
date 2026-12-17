package handlers

import (
	"errors"
	"net/http"
	"strconv"
	"strings"
	"time"

	"backend-go/config"
	"backend-go/dto"
	"backend-go/middleware"
	"backend-go/models"
	"backend-go/services"

	"github.com/gin-gonic/gin"
	"gorm.io/gorm"
	"gorm.io/gorm/clause"
)

func GetApplications(c *gin.Context) {
	db := config.DB
	status := c.Query("status")
	userID := c.GetString("user_id")
	if userID == "" {
		c.JSON(http.StatusUnauthorized, gin.H{"detail": "Akses Ditolak: Sesi Pengguna wajib diisi."})
		return
	}

	query := db.Model(&models.Application{}).Preload("Vacancy").Where("user_id = ?", userID)

	if status != "" {
		query = query.Where("status = ?", status)
	}

	items := make([]models.Application, 0)
	if err := query.Order("updated_at DESC, id DESC").Find(&items).Error; err != nil {
		dbError(c)
		return
	}

	c.JSON(http.StatusOK, dto.ApplicationListResponse{
		Items: items,
		Total: int64(len(items)),
	})
}

func CreateApplication(c *gin.Context) {
	db := config.DB
	userID := c.GetString("user_id")
	if userID == "" {
		c.JSON(http.StatusUnauthorized, gin.H{"detail": "Akses Ditolak: Sesi Pengguna wajib diisi."})
		return
	}

	var req dto.CreateApplicationRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"detail": "Periksa format dan nilai data lamaran."})
		return
	}

	var vacancy models.Vacancy
	status := req.Status
	if status == "" {
		status = models.StatusBelumMelamar
	}

	now := time.Now()
	app := models.Application{
		UserID:    userID,
		VacancyID: req.VacancyID,
		Status:    status,
		CreatedAt: now,
		UpdatedAt: now,
	}

	if status == models.StatusTerkirim {
		app.TanggalMelamar = &now
	}

	err := db.Transaction(func(tx *gorm.DB) error {
		// Lock the vacancy in PostgreSQL so concurrent requests cannot create duplicates.
		if err := tx.Clauses(clause.Locking{Strength: "UPDATE"}).First(&vacancy, req.VacancyID).Error; err != nil {
			return err
		}
		var count int64
		if err := tx.Model(&models.Application{}).Where("user_id = ? AND vacancy_id = ?", userID, req.VacancyID).Count(&count).Error; err != nil {
			return err
		}
		if count != 0 {
			return gorm.ErrDuplicatedKey
		}
		return tx.Create(&app).Error
	})
	if errors.Is(err, gorm.ErrRecordNotFound) {
		c.JSON(404, gin.H{"detail": "Lowongan tidak ditemukan."})
		return
	}
	if errors.Is(err, gorm.ErrDuplicatedKey) {
		c.JSON(409, gin.H{"detail": "Lowongan sudah ada di pelacak."})
		return
	}
	if err != nil {
		dbError(c)
		return
	}
	app.Vacancy = &vacancy
	c.JSON(http.StatusCreated, app)
}

func UpdateApplication(c *gin.Context) {
	db := config.DB
	userID := c.GetString("user_id")
	if userID == "" {
		c.JSON(http.StatusUnauthorized, gin.H{"detail": "Akses Ditolak: Sesi Pengguna wajib diisi."})
		return
	}

	idStr := c.Param("id")
	id, err := strconv.ParseUint(idStr, 10, 32)
	if err != nil || id == 0 {
		c.JSON(http.StatusBadRequest, gin.H{"detail": "ID tidak valid"})
		return
	}

	var app models.Application
	if err := db.Preload("Vacancy").Where("user_id = ?", userID).First(&app, id).Error; err != nil {
		if !errors.Is(err, gorm.ErrRecordNotFound) {
			dbError(c)
			return
		}
		c.JSON(http.StatusNotFound, gin.H{"detail": "Lamaran tidak ditemukan atau akses ditolak"})
		return
	}

	var req dto.UpdateApplicationRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"detail": "Periksa format dan nilai data lamaran."})
		return
	}

	now := time.Now()
	app.UpdatedAt = now
	app.UserID = userID

	if req.Status != nil {
		if *req.Status == "" {
			c.JSON(400, gin.H{"detail": "Status wajib diisi."})
			return
		}
		app.Status = *req.Status
		if *req.Status == models.StatusTerkirim && app.TanggalMelamar == nil {
			app.TanggalMelamar = &now
		}
	}

	if req.CatatanPribadi != nil {
		app.CatatanPribadi = *req.CatatanPribadi
	}

	changes := map[string]any{"updated_at": now}
	if req.Status != nil {
		changes["status"] = app.Status
		changes["tanggal_melamar"] = app.TanggalMelamar
	}
	if req.CatatanPribadi != nil {
		changes["catatan_pribadi"] = app.CatatanPribadi
	}
	result := db.Model(&models.Application{}).Where("id = ? AND user_id = ?", id, userID).Updates(changes)
	if result.Error == nil && result.RowsAffected == 0 {
		c.JSON(404, gin.H{"detail": "Lamaran tidak ditemukan."})
		return
	}
	if result.Error != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"detail": "Gagal memperbarui lamaran"})
		return
	}

	c.JSON(http.StatusOK, app)
}

func DeleteApplication(c *gin.Context) {
	db := config.DB
	userID := c.GetString("user_id")
	if userID == "" {
		c.JSON(http.StatusUnauthorized, gin.H{"detail": "Akses Ditolak: Sesi Pengguna wajib diisi."})
		return
	}

	id, err := strconv.ParseUint(c.Param("id"), 10, 32)
	if err != nil || id == 0 {
		c.JSON(400, gin.H{"detail": "ID tidak valid"})
		return
	}
	result := db.Where("id = ? AND user_id = ?", id, userID).Delete(&models.Application{})
	if result.Error == nil && result.RowsAffected == 0 {
		c.JSON(404, gin.H{"detail": "Lamaran tidak ditemukan."})
		return
	}
	if result.Error != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"detail": "Gagal menghapus lamaran"})
		return
	}

	c.Status(http.StatusNoContent)
}

func dbError(c *gin.Context) {
	c.JSON(http.StatusServiceUnavailable, gin.H{"detail": "Data belum bisa diakses. Coba lagi nanti."})
}

func applicationSummary(db *gorm.DB, userID string) (dto.ApplicationSummaryResponse, error) {
	var out dto.ApplicationSummaryResponse
	err := db.Table("applications a").Joins("LEFT JOIN vacancies v ON v.id = a.vacancy_id").Where("a.user_id = ?", userID).
		Select(`COUNT(*) AS total,
 COUNT(CASE WHEN a.status='BELUM_MELAMAR' THEN 1 END) AS belum_melamar,
 COUNT(CASE WHEN a.status='TERKIRIM' THEN 1 END) AS terkirim,
 COUNT(CASE WHEN a.status='SHORTLIST' THEN 1 END) AS shortlist,
 COUNT(CASE WHEN a.status='DITOLAK' THEN 1 END) AS ditolak,
 COUNT(CASE WHEN a.status='DIBATALKAN' THEN 1 END) AS dibatalkan,
 COALESCE(AVG(v.peluang_lolos),0) AS avg_peluang`).Scan(&out).Error
	return out, err
}

func GetApplicationSummary(c *gin.Context) {
	result, err := applicationSummary(config.DB, c.GetString("user_id"))
	if err != nil {
		dbError(c)
		return
	}
	c.JSON(200, result)
}

func ConnectAccount(c *gin.Context) {
	var req dto.ConnectAccountRequest
	if err := c.ShouldBindJSON(&req); err != nil || req.Create == (strings.TrimSpace(req.AccessCode) != "") {
		c.JSON(400, gin.H{"detail": "Pilih pembuatan pelacak atau masukkan kode akses pribadi."})
		return
	}
	token, code, err := services.OpenTracker(config.DB, req.Create, strings.TrimSpace(req.AccessCode))
	if errors.Is(err, gorm.ErrRecordNotFound) {
		c.JSON(401, gin.H{"detail": "Kode akses tidak dikenal."})
		return
	}
	if err != nil {
		dbError(c)
		return
	}
	response := gin.H{"user_session": token}
	if req.Create {
		response["access_code"] = code
	}
	c.JSON(200, response)
}

func DisconnectAccount(c *gin.Context) {
	if err := config.DB.Where("token = ?", middleware.Digest(c.GetHeader("X-User-Session"))).Delete(&models.UserSessionDB{}).Error; err != nil {
		dbError(c)
		return
	}
	c.Status(http.StatusNoContent)
}

func SyncJson(c *gin.Context) {
	var req dto.SyncJsonRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(400, gin.H{"detail": "Masukkan data lamaran dalam format JSON."})
		return
	}
	count, err := services.ImportApplications(config.DB, c.GetString("user_id"), []byte(req.JsonText))
	if errors.Is(err, services.ErrImport) {
		c.JSON(400, gin.H{"detail": err.Error()})
		return
	}
	if err != nil {
		dbError(c)
		return
	}
	c.JSON(200, gin.H{"synced_count": count})
}
