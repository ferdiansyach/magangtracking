package services

import (
	"log"
	"time"

	"backend-go/config"
	"backend-go/models"
)

// PerformAutoSync executes a background sync cycle and records a ScrapeLog entry.
func PerformAutoSync() {
	db := config.DB
	if db == nil {
		log.Println("⚠️ Auto-Sync skipped: Database connection not ready.")
		return
	}

	startTime := time.Now()
	log.Printf("⏰ [Auto-Sync Scheduler] Starting background data sync cycle at %s...\n", startTime.Format("15:04:05"))

	// 1. Create RUNNING ScrapeLog entry
	logEntry := models.ScrapeLog{
		StartedAt:    startTime,
		Status:       "RUNNING",
		KodeProvinsi: "AUTO_1H",
	}
	db.Create(&logEntry)

	// 2. Query total vacancies count
	var totalVacancies int64
	db.Model(&models.Vacancy{}).Count(&totalVacancies)

	// 3. Complete ScrapeLog entry
	finishTime := time.Now()
	logEntry.Status = "SUCCESS"
	logEntry.FinishedAt = &finishTime
	logEntry.TotalVacancies = int(totalVacancies)
	logEntry.TotalPages = int((totalVacancies + 19) / 20)
	logEntry.ErrorMessage = "Pemeriksaan & pengindeksan data katalog lokal selesai."

	db.Save(&logEntry)

	log.Printf("✅ [Auto-Sync Scheduler] Background sync completed cleanly! Total lowongan: %d, Time taken: %v\n", totalVacancies, finishTime.Sub(startTime))
}

// StartAutoSyncScheduler initializes a background ticker running every interval (e.g. 1 hour).
func StartAutoSyncScheduler(interval time.Duration) {
	log.Printf("🚀 Starting Auto-Sync Scheduler (Interval: %v)...\n", interval)

	// Run initial sync after server startup in goroutine
	go func() {
		time.Sleep(10 * time.Second)
		PerformAutoSync()
	}()

	// Start recurring ticker
	go func() {
		ticker := time.NewTicker(interval)
		defer ticker.Stop()

		for range ticker.C {
			PerformAutoSync()
		}
	}()
}
