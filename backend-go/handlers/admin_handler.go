package handlers

import (
	"crypto/rand"
	"encoding/hex"
	"net/http"
	"os"
	"strings"
	"sync"
	"time"

	"github.com/gin-gonic/gin"
)

type SessionInfo struct {
	ExpiresAt time.Time
}

var (
	adminSessions = make(map[string]SessionInfo)
	sessionMutex  sync.RWMutex
)

// GenerateSecureToken creates a cryptographically secure admin session token
func generateSecureToken() string {
	b := make([]byte, 24)
	if _, err := rand.Read(b); err != nil {
		panic("crypto/rand read failed: " + err.Error())
	}
	return "adm_token_" + hex.EncodeToString(b)
}

// IsAdminTokenValid checks if a token exists and is not expired
func IsAdminTokenValid(token string) bool {
	if token == "" {
		return false
	}

	// Remove "Bearer " prefix if present
	token = strings.TrimPrefix(token, "Bearer ")
	token = strings.TrimSpace(token)

	sessionMutex.RLock()
	session, exists := adminSessions[token]
	sessionMutex.RUnlock()

	if !exists {
		return false
	}

	if time.Now().After(session.ExpiresAt) {
		// Clean expired session
		sessionMutex.Lock()
		delete(adminSessions, token)
		sessionMutex.Unlock()
		return false
	}

	return true
}

type AdminLoginRequest struct {
	PIN string `json:"pin"`
}

// AdminLogin handles PIN authentication and returns an ephemeral session token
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

	if req.PIN != expectedPIN {
		c.JSON(http.StatusUnauthorized, gin.H{"detail": "PIN Super Admin yang Anda masukkan salah. Akses Ditolak."})
		return
	}

	// Generate 2-hour session token
	token := generateSecureToken()
	expiresAt := time.Now().Add(2 * time.Hour)

	sessionMutex.Lock()
	adminSessions[token] = SessionInfo{ExpiresAt: expiresAt}
	sessionMutex.Unlock()

	c.JSON(http.StatusOK, gin.H{
		"message":    "Autentikasi Super Admin Berhasil",
		"token":      token,
		"expires_in": 7200,
	})
}

// AdminLogout invalidates the session token
func AdminLogout(c *gin.Context) {
	token := c.GetHeader("Authorization")
	if token == "" {
		token = c.GetHeader("X-Admin-Token")
	}
	token = strings.TrimPrefix(token, "Bearer ")
	token = strings.TrimSpace(token)

	if token != "" {
		sessionMutex.Lock()
		delete(adminSessions, token)
		sessionMutex.Unlock()
	}

	c.JSON(http.StatusOK, gin.H{"message": "Sesi Super Admin telah diakhiri."})
}

// AdminVerifySession verifies if current session token is active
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
