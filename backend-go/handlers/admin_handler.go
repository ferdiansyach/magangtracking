package handlers

import (
	"crypto/subtle"
	"net/http"
	"os"
	"strings"
	"time"

	"backend-go/config"
	"backend-go/middleware"
	"backend-go/models"

	"github.com/gin-gonic/gin"
)

// IsAdminTokenValid checks if a token exists in database and is not expired
func IsAdminTokenValid(token string) bool {
	if token == "" || config.DB == nil {
		return false
	}

	// Remove "Bearer " prefix if present
	token = strings.TrimPrefix(token, "Bearer ")
	token = strings.TrimSpace(token)

	var sess models.AdminSessionDB
	err := config.DB.Where("token = ?", middleware.Digest(token)).First(&sess).Error
	if err != nil {
		return false
	}

	if time.Now().After(sess.ExpiresAt) {
		// Clean expired session
		config.DB.Where("token = ?", middleware.Digest(token)).Delete(&models.AdminSessionDB{})
		return false
	}

	return true
}

type AdminLoginRequest struct {
	PIN string `json:"pin"`
}

// AdminLogin handles PIN authentication and returns a DB-persisted session token
func AdminLogin(c *gin.Context) {
	var req AdminLoginRequest
	if err := c.ShouldBindJSON(&req); err != nil || req.PIN == "" {
		c.JSON(http.StatusBadRequest, gin.H{"detail": "PIN Super Admin wajib diisi."})
		return
	}

	expectedPIN := os.Getenv("ADMIN_PIN")
	if expectedPIN == "" {
		c.JSON(http.StatusForbidden, gin.H{"detail": "Akses Ditolak: Konfigurasi ADMIN_PIN server belum diatur di .env."})
		return
	}

	if subtle.ConstantTimeCompare([]byte(req.PIN), []byte(expectedPIN)) != 1 {
		c.JSON(http.StatusUnauthorized, gin.H{"detail": "PIN Super Admin yang Anda masukkan salah. Akses Ditolak."})
		return
	}

	// Generate 2-hour session token
	token := middleware.NewSecret("adm_token_")
	expiresAt := time.Now().Add(2 * time.Hour)

	if config.DB == nil {
		dbError(c)
		return
	}
	sess := models.AdminSessionDB{
		Token:     middleware.Digest(token),
		ExpiresAt: expiresAt,
	}
	if err := config.DB.Create(&sess).Error; err != nil {
		dbError(c)
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"message":    "Autentikasi Super Admin Berhasil",
		"token":      token,
		"expires_in": 7200,
	})
}

// AdminLogout invalidates the session token in database
func AdminLogout(c *gin.Context) {
	token := c.GetHeader("Authorization")
	if token == "" {
		token = c.GetHeader("X-Admin-Token")
	}
	token = strings.TrimPrefix(token, "Bearer ")
	token = strings.TrimSpace(token)

	if token != "" && config.DB != nil {
		if err := config.DB.Where("token = ?", middleware.Digest(token)).Delete(&models.AdminSessionDB{}).Error; err != nil {
			dbError(c)
			return
		}
	}

	c.JSON(http.StatusOK, gin.H{"message": "Sesi Super Admin telah diakhiri."})
}

// AdminVerifySession verifies if current session token is active in database
func AdminVerifySession(c *gin.Context) {
	token := c.GetHeader("Authorization")
	if token == "" {
		token = c.GetHeader("X-Admin-Token")
	}

	if IsAdminTokenValid(token) {
		c.JSON(http.StatusOK, gin.H{"valid": true, "message": "Sesi Admin Aktif"})
	} else {
		c.JSON(http.StatusUnauthorized, gin.H{"valid": false, "detail": "Sesi Admin tidak valid atau telah kadaluarsa."})
	}
}
