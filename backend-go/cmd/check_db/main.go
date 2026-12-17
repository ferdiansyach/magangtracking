// check_db verifies connectivity and required tables/columns without touching application data.
package main

import (
	"context"
	"database/sql"
	"fmt"
	"os"
	"strings"
	"time"

	"backend-go/config"
	"github.com/joho/godotenv"
	"gorm.io/gorm"
)

func main() {
	_ = godotenv.Load(".env")
	_ = godotenv.Load("backend-go/.env")
	if !check() {
		os.Exit(1)
	}
}

func check() bool {
	db, err := config.OpenPostgres(os.Getenv("SUPABASE_DB_URL"))
	if err != nil {
		fmt.Println(config.PostgresProblem(err))
		return false
	}
	pool, err := db.DB()
	if err != nil {
		fmt.Println("Koneksi database tidak tersedia.")
		return false
	}
	defer pool.Close()
	ctx, cancel := context.WithTimeout(context.Background(), 20*time.Second)
	defer cancel()
	var missing []string
	err = db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		fmt.Println("PostgreSQL tersambung. Memeriksa skema dalam transaksi baca-saja.")
		for _, model := range config.DatabaseModels() {
			stmt := &gorm.Statement{DB: tx}
			if err := stmt.Parse(model); err != nil {
				return err
			}
			var cols []string
			if err := tx.Raw("SELECT column_name FROM information_schema.columns WHERE table_schema=current_schema() AND table_name=?", stmt.Schema.Table).Scan(&cols).Error; err != nil {
				return err
			}
			if len(cols) == 0 {
				missing = append(missing, stmt.Schema.Table)
				continue
			}
			have := map[string]bool{}
			for _, c := range cols {
				have[c] = true
			}
			for _, name := range stmt.Schema.DBNames {
				if !have[name] {
					missing = append(missing, stmt.Schema.Table+"."+name)
				}
			}
		}
		return nil
	}, &sql.TxOptions{ReadOnly: true})
	if err != nil {
		fmt.Println(config.PostgresProblem(err))
		return false
	}
	if len(missing) != 0 {
		fmt.Println("Tabel atau kolom tidak ditemukan dalam skema aktif:", strings.Join(missing, ", "))
		return false
	}
	fmt.Println("Semua tabel dan kolom yang dibutuhkan tersedia.")
	return true
}
