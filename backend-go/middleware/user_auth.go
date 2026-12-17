package middleware

import (
	"backend-go/config"
	"backend-go/models"
	"crypto/rand"
	"crypto/sha256"
	"encoding/hex"
	"errors"
	"github.com/gin-gonic/gin"
	"gorm.io/gorm"
	"net/http"
	"strings"
	"time"
)

func NewSecret(prefix string) string {
	b := make([]byte, 24)
	rand.Read(b)
	return prefix + hex.EncodeToString(b)
}

func Digest(secret string) string {
	sum := sha256.Sum256([]byte(secret))
	return hex.EncodeToString(sum[:])
}

// Only hashed, newly issued device sessions can authenticate. Legacy rows are never restored.
func GetUserSession(token string) (*models.UserSessionDB, error) {
	if !strings.HasPrefix(token, "usr2_") || len(token) != 53 {
		return nil, nil
	}
	var sess models.UserSessionDB
	err := config.DB.Where("token = ? AND expires_at > ?", Digest(token), time.Now()).First(&sess).Error
	if errors.Is(err, gorm.ErrRecordNotFound) {
		return nil, nil
	}
	if err != nil {
		return nil, err
	}
	return &sess, nil
}

func UserAuth() gin.HandlerFunc {
	return func(c *gin.Context) {
		session, err := GetUserSession(c.GetHeader("X-User-Session"))
		if err != nil {
			c.AbortWithStatusJSON(http.StatusServiceUnavailable, gin.H{"detail": "Gagal memeriksa sesi. Coba lagi nanti."})
			return
		}
		if session == nil || session.UserID == "" {
			c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{"detail": "Sesi tidak aktif. Masuk kembali dengan kode akses di Pengaturan."})
			return
		}
		c.Set("user_id", session.UserID)
		c.Next()
	}
}
