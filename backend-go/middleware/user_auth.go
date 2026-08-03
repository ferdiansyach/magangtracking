package middleware

import (
	"crypto/rand"
	"encoding/hex"
	"net/http"
	"sync"
	"time"

	"github.com/gin-gonic/gin"
)

// UserSession holds per-user session data.
type UserSession struct {
	UserID    string
	ExpiresAt time.Time
}

var (
	userSessions = make(map[string]UserSession)
	userMutex    sync.RWMutex
)

// GenerateUserToken creates a cryptographically secure user session token.
func GenerateUserToken() string {
	b := make([]byte, 24)
	if _, err := rand.Read(b); err != nil {
		panic("crypto/rand read failed: " + err.Error())
	}
	return "usr_" + hex.EncodeToString(b)
}

// CreateUserSession registers a new user session and returns the token.
// The session expires after the given TTL.
func CreateUserSession(userID string, ttl time.Duration) string {
	token := GenerateUserToken()

	userMutex.Lock()
	defer userMutex.Unlock()

	// Clean old sessions for same userID (only allow 1 active session per user)
	for k, v := range userSessions {
		if v.UserID == userID {
			delete(userSessions, k)
		}
	}

	userSessions[token] = UserSession{
		UserID:    userID,
		ExpiresAt: time.Now().Add(ttl),
	}

	return token
}

// GetUserSession returns the UserSession for the given token, or nil if invalid/expired.
func GetUserSession(token string) *UserSession {
	if token == "" {
		return nil
	}

	userMutex.RLock()
	session, exists := userSessions[token]
	userMutex.RUnlock()

	if !exists {
		return nil
	}

	if time.Now().After(session.ExpiresAt) {
		userMutex.Lock()
		delete(userSessions, token)
		userMutex.Unlock()
		return nil
	}

	return &session
}

// DestroyUserSession removes a user session token.
func DestroyUserSession(token string) {
	if token == "" {
		return
	}
	userMutex.Lock()
	delete(userSessions, token)
	userMutex.Unlock()
}

// DestroyUserSessionsByUserID removes all sessions for a given userID.
func DestroyUserSessionsByUserID(userID string) {
	userMutex.Lock()
	defer userMutex.Unlock()
	for k, v := range userSessions {
		if v.UserID == userID {
			delete(userSessions, k)
		}
	}
}

// UserAuth is a Gin middleware that requires a valid user session.
// It extracts the token from "X-User-Session" header,
// validates it, and sets "user_id" in the Gin context.
func UserAuth() gin.HandlerFunc {
	return func(c *gin.Context) {
		token := c.GetHeader("X-User-Session")
		if token == "" {
			c.JSON(http.StatusUnauthorized, gin.H{
				"detail": "Akses ditolak. Silakan hubungkan akun Kemnaker Anda terlebih dahulu.",
			})
			c.Abort()
			return
		}

		session := GetUserSession(token)
		if session == nil {
			c.JSON(http.StatusUnauthorized, gin.H{
				"detail": "Sesi Anda telah berakhir. Silakan login ulang di Pengaturan.",
			})
			c.Abort()
			return
		}

		// Set user_id in context for downstream handlers
		c.Set("user_id", session.UserID)
		c.Next()
	}
}

// CleanupExpiredUserSessions runs periodically to remove expired sessions.
func init() {
	go func() {
		for {
			time.Sleep(5 * time.Minute)
			userMutex.Lock()
			now := time.Now()
			for k, v := range userSessions {
				if now.After(v.ExpiresAt) {
					delete(userSessions, k)
				}
			}
			userMutex.Unlock()
		}
	}()
}
