package services

import (
	"errors"
	"fmt"
	"net/http"
	"net/http/httptest"
	"os"
	"sync/atomic"
	"testing"
	"time"

	"backend-go/models"
	"github.com/glebarez/sqlite"
	"gorm.io/driver/postgres"
	"gorm.io/gorm"
)

func archiveDB(t *testing.T) *gorm.DB {
	t.Helper()
	var dialect gorm.Dialector = sqlite.Open(":memory:")
	dsn := os.Getenv("TEST_POSTGRES_DSN")
	if dsn != "" && t.Name() != "TestPublicArchiveSample" {
		dialect = postgres.New(postgres.Config{DSN: dsn, PreferSimpleProtocol: true})
	}
	db, err := gorm.Open(dialect, &gorm.Config{})
	if err != nil {
		t.Fatal(err)
	}
	pool, err := db.DB()
	if err != nil {
		t.Fatal(err)
	}
	pool.SetMaxOpenConns(1)
	t.Cleanup(func() { pool.Close() })
	if db.Dialector.Name() == "postgres" {
		schema := fmt.Sprintf("archive_test_%d", time.Now().UnixNano())
		if err := db.Exec("CREATE SCHEMA " + schema).Error; err != nil {
			t.Fatal(err)
		}
		t.Cleanup(func() {
			if err := db.Exec("DROP SCHEMA " + schema + " CASCADE").Error; err != nil {
				t.Error(err)
			}
		})
		if err := db.Exec("SET search_path TO " + schema).Error; err != nil {
			t.Fatal(err)
		}
	} else if err := db.Exec("PRAGMA foreign_keys = ON").Error; err != nil {
		t.Fatal(err)
	}
	if err := db.AutoMigrate(&models.Vacancy{}, &models.VacancyObservation{}, &models.ScrapeConfig{}, &models.ScrapeLog{}); err != nil {
		t.Fatal(err)
	}
	return db
}

func TestExplorerBatchRequiresVerifiedSnapshot(t *testing.T) {
	var p archivePage
	p.Meta.SnapshotID, p.Meta.SnapshotDate, p.Meta.Revision = explorer3ASnapshot, "2026-10-31", 4766
	if got := p.batchLabel(); got != "Batch 3A 2026" {
		t.Fatalf("unexpected verified label %q", got)
	}
	for _, key := range []string{"id", "revision", "date"} {
		other := p
		switch key {
		case "id":
			other.Meta.SnapshotID = "another-archive"
		case "revision":
			other.Meta.Revision++
		case "date":
			other.Meta.SnapshotDate = "2026-11-27"
		}
		if got := other.batchLabel(); got != "Arsip "+other.Meta.SnapshotDate {
			t.Fatalf("unverified %s was assigned %q", key, got)
		}
	}
}

func TestArchiveImport(t *testing.T) {
	db := archiveDB(t)
	cfg := []models.ScrapeConfig{{KodeProvinsi: "31", NamaProvinsi: "DKI Jakarta", ItemsPerPage: 20, MaxPages: 1}}
	var round atomic.Int32
	server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.URL.Query().Get("province") != "dki-jakarta" || r.URL.Query().Get("mode") != "keyword" || r.Header.Get("Authorization") != "" {
			t.Error("unexpected archive request")
		}
		date, applicants := "2025-10-31", 3
		switch round.Add(1) {
		case 2:
			date, applicants = "2025-11-02", 7
		case 3:
			date, applicants = "2025-10-01", 99
		}
		fmt.Fprintf(w, `{"page":1,"pages":1,"meta":{"snapshotDate":"%s"},"jobs":[{"id":"vac1","organization":"Studio","title":"Developer","programs":["IT"],"quota":2,"applicants":%d,"organizationType":1,"sourceUrl":"https://maganghub.kemnaker.go.id/example"}]}`, date, applicants)
	}))
	defer server.Close()
	for i := 0; i < 3; i++ {
		job := models.ScrapeLog{StartedAt: time.Now()}
		if err := importCatalog(db, server.Client(), server.URL, cfg, &job); err != nil {
			t.Fatal(err)
		}
		if i == 0 && job.NewVacancies != 1 || i == 1 && job.UpdatedVacancies != 1 || i == 2 && job.UpdatedVacancies != 0 {
			t.Fatalf("unexpected import counters %+v", job)
		}
	}
	var rows []models.Vacancy
	if err := db.Find(&rows).Error; err != nil || len(rows) != 1 || rows[0].PeluangLolos != 0.25 || !rows[0].IsPemerintah || rows[0].DetailURL == "" {
		t.Fatalf("wrong archive data: %+v", rows)
	}
	var history []models.VacancyObservation
	if err := db.Order("observed_at").Find(&history).Error; err != nil || len(history) != 2 || history[0].JumlahPendaftar != 3 || history[1].JumlahPendaftar != 7 || history[1].Source != "explorer" {
		t.Fatalf("history: %+v, %v", history, err)
	}
	var count int64
	if db.Delete(&rows[0]).Error != nil || db.Model(&models.VacancyObservation{}).Count(&count).Error != nil || count != 0 {
		t.Fatal("orphaned history")
	}
}

func TestImportSkipsZeroQuotaAndAdvancesCursor(t *testing.T) {
	db := archiveDB(t)
	cfg := models.ScrapeConfig{KodeProvinsi: "ALL", MaxPages: 1, ItemsPerPage: 2}
	if err := db.Create(&cfg).Error; err != nil {
		t.Fatal(err)
	}
	server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		page := r.URL.Query().Get("page")
		jobs := `{"id":"closed","organization":"Lab","title":"Technician","quota":0,"applicants":5}`
		if page == "1" {
			jobs += `,{"id":"open","organization":"Studio","title":"Developer","quota":1,"applicants":0}`
		}
		fmt.Fprintf(w, `{"page":%s,"pages":3,"meta":{"snapshotDate":"2026-10-31"},"jobs":[%s]}`, page, jobs)
	}))
	defer server.Close()
	for index, want := range []int{1, 0} {
		job := models.ScrapeLog{StartedAt: time.Now()}
		if err := importCatalog(db, server.Client(), server.URL, []models.ScrapeConfig{cfg}, &job); err != nil {
			t.Fatal(err)
		}
		if job.Status != "SUCCESS" || job.TotalVacancies != want || job.NewVacancies != want || job.ErrorMessage == "" {
			t.Fatalf("unexpected import result %+v", job)
		}
		if db.First(&cfg, cfg.ID).Error != nil || cfg.NextPage != index+2 {
			t.Fatal("cursor stuck on a page with zero quota")
		}
	}
	var rows []models.Vacancy
	if err := db.Find(&rows).Error; err != nil || len(rows) != 1 || rows[0].MaganghubID != "open" {
		t.Fatal("zero quota must never become a vacancy with one slot")
	}
}

func TestInvalidArchivePageIsNotSaved(t *testing.T) {
	db := archiveDB(t)
	server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		fmt.Fprint(w, `{"page":1,"pages":1,"meta":{"snapshotDate":"2025-10-31"},"jobs":[{"id":"vac1","organization":"Studio","title":"Developer","quota":1,"applicants":3},{"id":"bad"}]}`)
	}))
	defer server.Close()
	err := importCatalog(db, server.Client(), server.URL, []models.ScrapeConfig{{MaxPages: 1}}, &models.ScrapeLog{})
	var count int64
	if err == nil || db.Model(&models.Vacancy{}).Count(&count).Error != nil || count != 0 {
		t.Fatal("invalid page was accepted")
	}
}

func TestPublicArchiveSample(t *testing.T) {
	if os.Getenv("TEST_PUBLIC_ARCHIVE") != "1" {
		t.Skip("opt-in public source check")
	}
	job := models.ScrapeLog{StartedAt: time.Now()}
	if err := importCatalog(archiveDB(t), &http.Client{Timeout: 20 * time.Second}, explorerURL, []models.ScrapeConfig{{MaxPages: 1, ItemsPerPage: 5}}, &job); err != nil {
		t.Fatal(err)
	}
	if job.NewVacancies < 1 {
		t.Fatal("no rows imported")
	}
	t.Logf("imported %d records into temporary SQLite", job.NewVacancies)
}

func TestResumableImportAndAtomicFailure(t *testing.T) {
	db := archiveDB(t)
	cfg := models.ScrapeConfig{KodeProvinsi: "ALL", ItemsPerPage: 1, MaxPages: 1}
	if err := db.Create(&cfg).Error; err != nil {
		t.Fatal(err)
	}
	var failed atomic.Bool
	failed.Store(true)
	server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		page := r.URL.Query().Get("page")
		if page == "3" && failed.Load() {
			http.Error(w, "offline", 503)
			return
		}
		fmt.Fprintf(w, `{"page":%s,"pages":3,"meta":{"snapshotDate":"2025-10-31"},"jobs":[{"id":"v%s","organization":"Studio","title":"Developer","quota":2,"applicants":2}]}`, page, page)
	}))
	defer server.Close()
	run := func(limit int, wantErr bool, wantNext int, wantCount int64) {
		t.Helper()
		var state models.ScrapeConfig
		if err := db.First(&state, cfg.ID).Error; err != nil {
			t.Fatal(err)
		}
		state.MaxPages = limit
		job := models.ScrapeLog{StartedAt: time.Now()}
		err := importCatalog(db, server.Client(), server.URL, []models.ScrapeConfig{state}, &job)
		if (err != nil) != wantErr {
			t.Fatalf("unexpected error: %v", err)
		}
		if err != nil && (job.NewVacancies > 0 || job.UpdatedVacancies > 0 || job.Status == "SUCCESS") {
			t.Fatal("failed import reported committed data")
		}
		if db.First(&state, cfg.ID).Error != nil || state.NextPage != wantNext {
			t.Fatalf("cursor %d, want %d", state.NextPage, wantNext)
		}
		for _, model := range []any{&models.Vacancy{}, &models.VacancyObservation{}} {
			var count int64
			if db.Model(model).Count(&count).Error != nil || count != wantCount {
				t.Fatalf("rows for %T: %d, want %d", model, count, wantCount)
			}
		}
	}
	run(1, false, 2, 1)
	run(2, true, 2, 1)
	failed.Store(false)
	run(2, false, 1, 3)
	run(1, false, 2, 3)
}

func TestArchivePreservesLegacyAndCapturesChanges(t *testing.T) {
	db := archiveDB(t)
	old := models.Vacancy{MaganghubID: "legacy", Batch: "Batch 3", DeskripsiPosisi: "Keep", Kuota: 1, JumlahPendaftar: 3, ScrapedAt: time.Date(2025, 1, 1, 0, 0, 0, 0, time.UTC)}
	if err := db.Create(&old).Error; err != nil {
		t.Fatal(err)
	}
	row := old
	row.ID = 0
	row.ScrapedAt = old.ScrapedAt.Add(time.Hour)
	row.Source = "explorer"
	row.Batch = "Arsip 2025-01-01"
	row.Kuota = 3
	for _, hours := range []int{1, 1, 2} {
		row.ScrapedAt = old.ScrapedAt.Add(time.Duration(hours) * time.Hour)
		if err := db.Transaction(func(tx *gorm.DB) error { return saveVacancies(tx, []models.Vacancy{row, row}, &models.ScrapeLog{}) }); err != nil {
			t.Fatal(err)
		}
	}
	var latest models.Vacancy
	var history []models.VacancyObservation
	if db.First(&latest).Error != nil || latest.ID != old.ID || latest.Batch != "Batch 3" || latest.DeskripsiPosisi != "Keep" || latest.Kuota != 3 || !latest.ScrapedAt.Equal(row.ScrapedAt) {
		t.Fatalf("corrupt legacy data %+v", latest)
	}
	if db.Order("observed_at").Find(&history).Error != nil || len(history) != 2 || history[0].Kuota != 1 || history[1].Kuota != 3 || history[0].Source != "" {
		t.Fatalf("unexpected observations %+v", history)
	}
}

func TestRateLimitSurvivesRetry(t *testing.T) {
	db := archiveDB(t)
	server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) { w.Header().Set("Retry-After", "120"); w.WriteHeader(429) }))
	defer server.Close()
	job := models.ScrapeLog{Status: "FAILED", StartedAt: time.Now()}
	start := time.Now()
	err := importCatalog(db, server.Client(), server.URL, []models.ScrapeConfig{{MaxPages: 1}}, &job)
	if !errors.Is(err, ErrRateLimited) || job.RetryAt == nil || job.RetryAt.Before(start.Add(120*time.Second)) {
		t.Fatalf("no cooldown: %v", err)
	}
	if err := db.Create(&job).Error; err != nil {
		t.Fatal(err)
	}
	if _, err := StartImport(db, ""); !errors.Is(err, ErrRateLimited) {
		t.Fatalf("did not honor cooldown: %v", err)
	}
}

func TestArchiveLogFailureRollsBackEverything(t *testing.T) {
	db := archiveDB(t)
	if err := db.Migrator().DropTable(&models.ScrapeLog{}); err != nil {
		t.Fatal(err)
	}
	server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		fmt.Fprint(w, `{"page":1,"pages":1,"meta":{"snapshotDate":"2025-10-31"},"jobs":[{"id":"v","organization":"Studio","title":"Developer","quota":1,"applicants":2}]}`)
	}))
	defer server.Close()
	err := importCatalog(db, server.Client(), server.URL, []models.ScrapeConfig{{MaxPages: 1}}, &models.ScrapeLog{})
	var count int64
	if err == nil || db.Model(&models.Vacancy{}).Count(&count).Error != nil || count != 0 || db.Model(&models.VacancyObservation{}).Count(&count).Error != nil || count != 0 {
		t.Fatal("failed audit write did not roll back")
	}
}
