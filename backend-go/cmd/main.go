package main

import (
	"log"
	"net/http"
	"os"
	"time"

	"backend-go/config"
	"backend-go/handlers"
	"backend-go/router"
	"backend-go/services"

	"github.com/joho/godotenv"
)

func main() {
	// Load .env without overriding deployment variables from current directory or backend-go directory
	_ = godotenv.Load(".env")
	_ = godotenv.Load("backend-go/.env")

	port := os.Getenv("PORT")
	if port == "" {
		port = "8080"
	}

	// Initialize Database
	db := config.InitDB()
	if os.Getenv("USE_SUPABASE") != "true" || os.Getenv("AUTO_MIGRATE") == "true" {
		if err := handlers.InitScrapeConfig(db); err != nil {
			log.Fatal("Gagal menyiapkan konfigurasi impor")
		}
	}

	// Start Auto-Sync Background Scheduler (Runs every 1 hour)
	if os.Getenv("AUTO_SYNC") == "true" {
		services.StartAutoSyncScheduler(time.Hour)
	}

	// Initialize Gin Router
	r := router.SetupRouter()

	log.Printf("🚀 Server running on http://localhost:%s\n", port)
	server := &http.Server{Addr: ":" + port, Handler: r, ReadHeaderTimeout: 5 * time.Second, ReadTimeout: 15 * time.Second, WriteTimeout: 45 * time.Second, IdleTimeout: 60 * time.Second}
	if err := server.ListenAndServe(); err != nil {
		log.Fatalf("❌ Server failed to start: %v", err)
	}
}
