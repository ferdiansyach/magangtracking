package main

import (
	"log"
	"os"
	"time"

	"backend-go/config"
	"backend-go/router"
	"backend-go/services"

	"github.com/joho/godotenv"
)

func main() {
	// Overload .env from current directory or backend-go directory
	_ = godotenv.Overload(".env")
	_ = godotenv.Overload("backend-go/.env")

	port := os.Getenv("PORT")
	if port == "" {
		port = "8080"
	}

	// Initialize Database
	config.InitDB()

	// Start Auto-Sync Background Scheduler (Runs every 1 hour)
	services.StartAutoSyncScheduler(1 * time.Hour)

	// Initialize Gin Router
	r := router.SetupRouter()

	log.Printf("🚀 Server running on http://localhost:%s\n", port)
	if err := r.Run(":" + port); err != nil {
		log.Fatalf("❌ Server failed to start: %v", err)
	}
}
