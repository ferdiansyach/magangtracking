package config

import (
	"fmt"
	"log"
	"os"

	"backend-go/models"

	"github.com/glebarez/sqlite"
	"gorm.io/gorm"
	"gorm.io/gorm/logger"
)

var DB *gorm.DB

func InitDB() *gorm.DB {
	useSupabase := os.Getenv("USE_SUPABASE") == "true"
	supabaseURL := os.Getenv("SUPABASE_DB_URL")
	sqlitePath := os.Getenv("SQLITE_DB_PATH")

	if sqlitePath == "" {
		sqlitePath = "../maganghub.db"
	}

	var err error
	if useSupabase {
		DB, err = OpenPostgres(supabaseURL)
		if err != nil {
			log.Fatal(PostgresProblem(err))
		}
	} else {
		DB, err = gorm.Open(sqlite.Open(sqlitePath), &gorm.Config{SkipDefaultTransaction: true, Logger: logger.Default.LogMode(logger.Silent)})
		if err != nil {
			log.Fatalf("Koneksi SQLite gagal: %v", err)
		}

		// Serialize writes on the local database and keep in-memory databases on one connection.
		pool, err := DB.DB()
		if err != nil {
			log.Fatal("Koneksi SQLite tidak tersedia")
		}
		pool.SetMaxOpenConns(1)
		if err := DB.Exec("PRAGMA foreign_keys = ON").Error; err != nil {
			log.Fatal("Pemeriksaan relasi SQLite gagal")
		}
	}
	fmt.Println("✅ Database connection established successfully!")

	// Auto-Migrate Schemas only for local SQLite or explicit flag
	if !useSupabase || os.Getenv("AUTO_MIGRATE") == "true" {
		err = DB.AutoMigrate(DatabaseModels()...)
		if err != nil {
			log.Fatalf("AutoMigrate gagal: %v", err)
		} else {
			log.Println("✅ Database schemas auto-migrated cleanly!")
		}
	}

	return DB
}

func DatabaseModels() []any {
	return []any{&models.Vacancy{}, &models.VacancyObservation{}, &models.Application{}, &models.ScrapeConfig{},
		&models.ScrapeLog{}, &models.TrackerAccount{}, &models.UserSessionDB{}, &models.AdminSessionDB{}}
}
