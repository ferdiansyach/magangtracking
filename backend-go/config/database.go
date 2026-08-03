package config

import (
	"fmt"
	"log"
	"os"

	"backend-go/models"

	"github.com/glebarez/sqlite"
	"gorm.io/driver/postgres"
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
	var dialect gorm.Dialector

	if useSupabase && supabaseURL != "" && supabaseURL != "postgresql://postgres:[YOUR-PASSWORD]@db.[YOUR-PROJECT-REF].supabase.co:5432/postgres" {
		log.Println("⚡ Connecting to Supabase PostgreSQL Database...")
		dialect = postgres.New(postgres.Config{
			DSN:                  supabaseURL,
			PreferSimpleProtocol: true, // Required for Supabase Transaction Pooler (port 6543)
		})
	} else {
		log.Printf("📂 Connecting to Local SQLite Database (%s)...\n", sqlitePath)
		dialect = sqlite.Open(sqlitePath)
	}

	DB, err = gorm.Open(dialect, &gorm.Config{
		PrepareStmt:            false,
		SkipDefaultTransaction: true,
		Logger:                 logger.Default.LogMode(logger.Info),
	})

	if err != nil {
		log.Fatalf("❌ Failed to connect to database: %v", err)
	}

	fmt.Println("✅ Database connection established successfully!")

	// Auto-Migrate Schemas only for local SQLite or explicit flag
	if !useSupabase || os.Getenv("AUTO_MIGRATE") == "true" {
		err = DB.AutoMigrate(
			&models.Vacancy{},
			&models.Application{},
			&models.ScrapeConfig{},
			&models.ScrapeLog{},
		)
		if err != nil {
			log.Printf("⚠️ Warning during AutoMigrate: %v\n", err)
		} else {
			log.Println("✅ Database schemas auto-migrated cleanly!")
		}
	}

	return DB
}
