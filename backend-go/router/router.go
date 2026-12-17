package router

import (
	"context"
	"net/http"
	"net/netip"
	"os"
	"strings"
	"time"

	"backend-go/config"
	"backend-go/handlers"
	"backend-go/middleware"

	"github.com/gin-contrib/cors"
	"github.com/gin-gonic/gin"
)

func SetupRouter() *gin.Engine {
	r := gin.Default()
	var proxies []string
	if value := os.Getenv("TRUSTED_PROXIES"); value != "" {
		proxies = strings.Split(value, ",")
	}
	trustedIngress := make([]netip.Prefix, 0, len(proxies))
	for i, proxy := range proxies {
		proxy = strings.TrimSpace(proxy)
		proxies[i] = proxy
		if addr, err := netip.ParseAddr(proxy); err == nil {
			trustedIngress = append(trustedIngress, netip.PrefixFrom(addr, addr.BitLen()))
		} else if prefix, err := netip.ParsePrefix(proxy); err == nil {
			trustedIngress = append(trustedIngress, prefix)
		}
	}
	if err := r.SetTrustedProxies(proxies); err != nil {
		panic(err)
	}
	r.Use(func(c *gin.Context) {
		c.Request.Body = http.MaxBytesReader(c.Writer, c.Request.Body, 1<<20)
		c.Next()
	})

	// 1. Security Headers Middleware
	r.Use(middleware.SecurityHeaders())

	// 2. Configure Allowed CORS Origins
	allowedOriginsEnv := os.Getenv("ALLOWED_ORIGINS")
	allowedOrigins := []string{"http://localhost:3000", "http://127.0.0.1:3000"}
	if allowedOriginsEnv != "" {
		allowedOrigins = strings.Split(allowedOriginsEnv, ",")
		for i := range allowedOrigins {
			allowedOrigins[i] = strings.TrimSpace(allowedOrigins[i])
		}
	}

	r.Use(cors.New(cors.Config{
		AllowOrigins:     allowedOrigins,
		AllowMethods:     []string{"GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"},
		AllowHeaders:     []string{"Origin", "Content-Type", "Accept", "Authorization", "X-Admin-Token", "X-User-Session", "X-Requested-With"},
		ExposeHeaders:    []string{"Content-Length"},
		AllowCredentials: true,
		MaxAge:           12 * time.Hour,
	}))

	// 3. Global Rate Limiter: 600 requests / minute per IP (10 req/s for interactive UI search)
	globalLimiter := middleware.NewRateLimiter(600, time.Minute)
	r.Use(globalLimiter.Middleware())

	// 4. Strict Rate Limiter for Login Endpoints: 5 attempts / minute per IP
	loginLimiter := middleware.NewRateLimiter(5, time.Minute)

	// Health Check
	r.GET("/health", func(c *gin.Context) {
		ctx, cancel := context.WithTimeout(c.Request.Context(), 2*time.Second)
		defer cancel()
		if config.DB == nil {
			c.JSON(503, gin.H{"status": "unavailable"})
			return
		}
		pool, err := config.DB.DB()
		if err != nil || pool.PingContext(ctx) != nil {
			c.JSON(503, gin.H{"status": "unavailable"})
			return
		}
		c.JSON(200, gin.H{"status": "ok", "service": "backend-go", "db": "connected"})
	})

	// The trusted ingress must validate Cloudflare Access and overwrite client-supplied identity headers.
	adminIdentity := func(c *gin.Context) {
		expected := os.Getenv("ALLOWED_ADMIN_EMAIL")
		if expected == "" {
			c.Next()
			return
		}
		peer, err := netip.ParseAddrPort(c.Request.RemoteAddr)
		trusted := false
		if err == nil {
			for _, prefix := range trustedIngress {
				if prefix.Contains(peer.Addr().Unmap()) {
					trusted = true
					break
				}
			}
		}
		if !trusted || !strings.EqualFold(c.GetHeader("CF-Access-Authenticated-User-Email"), expected) {
			c.AbortWithStatusJSON(http.StatusForbidden, gin.H{"detail": "Identitas admin tidak diizinkan."})
			return
		}
		c.Next()
	}

	adminOnly := func(c *gin.Context) {
		adminPIN := os.Getenv("ADMIN_PIN")
		if adminPIN == "" {
			c.JSON(http.StatusForbidden, gin.H{"detail": "Akses Ditolak: Konfigurasi ADMIN_PIN server belum diatur."})
			c.Abort()
			return
		}

		token := c.GetHeader("Authorization")
		if token == "" {
			token = c.GetHeader("X-Admin-Token")
		}

		// Strictly validate ephemeral Session Token (No raw PIN fallback in header for network safety)
		if handlers.IsAdminTokenValid(token) {
			c.Next()
			return
		}

		c.JSON(http.StatusUnauthorized, gin.H{"detail": "Sesi Super Admin tidak valid atau telah kadaluarsa. Silakan login kembali."})
		c.Abort()
	}

	// API Group
	api := r.Group("/api")
	{
		// Admin Auth Routes (Protected with strict rate limiting against brute-force)
		adminAuth := api.Group("/admin", adminIdentity)

		{
			adminAuth.POST("/login", loginLimiter.Middleware(), handlers.AdminLogin)
			adminAuth.POST("/logout", handlers.AdminLogout)
			adminAuth.GET("/verify", handlers.AdminVerifySession)
		}

		// Dashboard & Vacancies (Public Read)
		api.GET("/dashboard", handlers.GetDashboard)
		api.GET("/dashboard/analytics", handlers.GetDashboardAnalytics)
		api.GET("/vacancies", handlers.GetVacancies)
		api.GET("/vacancies/filters", handlers.GetVacancyFilters)
		api.GET("/vacancies/:id", handlers.GetVacancyByID)
		api.GET("/vacancies/:id/history", handlers.GetVacancyHistory)

		// Account Linking (Generates User Session Token)
		api.POST("/applications/connect-account", middleware.NewRateLimiter(10, time.Minute).Middleware(), handlers.ConnectAccount)

		// Protected Applications (Requires User Auth Token & Returns Account-Isolated Data)
		appRoutes := api.Group("/applications")
		appRoutes.Use(middleware.UserAuth())
		{
			appRoutes.GET("", handlers.GetApplications)
			appRoutes.GET("/summary", handlers.GetApplicationSummary)
			appRoutes.POST("", handlers.CreateApplication)
			appRoutes.PATCH("/:id", handlers.UpdateApplication)
			appRoutes.DELETE("/:id", handlers.DeleteApplication)
			appRoutes.POST("/logout", handlers.DisconnectAccount)
			appRoutes.POST("/sync-json", handlers.SyncJson)
		}

		// Scrape Settings & Logs (Protected by Super Admin Session Token)
		scrape := api.Group("/scrape")
		scrape.Use(adminIdentity, adminOnly)
		{
			scrape.GET("/config", handlers.GetScrapeConfig)
			scrape.POST("/config", handlers.UpdateScrapeConfig)
			scrape.PUT("/config/:id", handlers.UpdateScrapeConfigByID)
			scrape.POST("/trigger", handlers.TriggerScrape)
			scrape.GET("/logs", handlers.GetScrapeLogs)
			scrape.POST("/cleanup/preview", handlers.PreviewScrapeCleanup)
			scrape.POST("/cleanup", handlers.ExecuteScrapeCleanup)
		}
	}

	return r
}
