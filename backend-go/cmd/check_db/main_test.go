package main

import (
	"fmt"
	"net/url"
	"os"
	"testing"
	"time"

	"backend-go/config"
)

func TestSchemaCheck(t *testing.T) {
	dsn := os.Getenv("TEST_POSTGRES_DSN")
	if dsn == "" {
		t.Skip("requires a disposable PostgreSQL server")
	}
	u, err := url.Parse(dsn)
	if err != nil || u.Host == "" {
		t.Fatal("test connection must be a PostgreSQL URI")
	}
	schema := fmt.Sprintf("check_db_%d", time.Now().UnixNano())
	q := u.Query()
	q.Set("search_path", schema)
	u.RawQuery = q.Encode()
	t.Setenv("SUPABASE_DB_URL", u.String())
	db, err := config.OpenPostgres(u.String())
	if err != nil {
		t.Fatal(config.PostgresProblem(err))
	}
	pool, err := db.DB()
	if err != nil {
		t.Fatal(err)
	}
	defer pool.Close()
	if err := db.Exec("CREATE SCHEMA " + schema).Error; err != nil {
		t.Fatal(err)
	}
	defer func() {
		if err := db.Exec("DROP SCHEMA " + schema + " CASCADE").Error; err != nil {
			t.Error(err)
		}
	}()
	if check() {
		t.Fatal("an empty schema cannot be ready")
	}
	if err := db.AutoMigrate(config.DatabaseModels()...); err != nil {
		t.Fatal(err)
	}
	if !check() {
		t.Fatal("required tables/columns were not detected")
	}
	if err := db.Exec("ALTER TABLE scrape_configs DROP COLUMN next_page").Error; err != nil {
		t.Fatal(err)
	}
	if check() {
		t.Fatal("missing cursor column not detected")
	}
}
