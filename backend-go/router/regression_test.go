package router

import (
	"backend-go/handlers"
	"bytes"
	"encoding/json"
	"fmt"
	"gorm.io/driver/postgres"
	"net/http"
	"net/http/httptest"
	"net/url"
	"os"
	"path/filepath"
	"testing"

	"time"

	"backend-go/config"
	"backend-go/models"
	"github.com/gin-gonic/gin"
	"github.com/glebarez/sqlite"
	"gorm.io/gorm"
	"gorm.io/gorm/logger"
)

func testAPI(t *testing.T) (*gin.Engine, *gorm.DB) {
	t.Helper()
	gin.SetMode(gin.TestMode)
	t.Setenv("ADMIN_PIN", "test-only")
	t.Setenv("ALLOWED_ADMIN_EMAIL", "")
	t.Setenv("TRUSTED_PROXIES", "")
	var dialector gorm.Dialector = sqlite.Open(":memory:")
	postgresDSN := os.Getenv("TEST_POSTGRES_DSN")
	if postgresDSN != "" {
		dialector = postgres.New(postgres.Config{DSN: postgresDSN, PreferSimpleProtocol: true})
	}
	db, err := gorm.Open(dialector, &gorm.Config{Logger: logger.Default.LogMode(logger.Silent)})
	if err != nil {
		t.Fatal(err)
	}
	pool, err := db.DB()
	if err != nil {
		t.Fatal(err)
	}
	pool.SetMaxOpenConns(1)
	t.Cleanup(func() { pool.Close() })
	if postgresDSN != "" {
		// Keep every test in its own schema on the dedicated test server.
		schema := fmt.Sprintf("tracker_test_%d", time.Now().UnixNano())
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
	}
	if err := db.AutoMigrate(&models.Application{}, &models.Vacancy{}, &models.VacancyObservation{}, &models.ScrapeConfig{}, &models.ScrapeLog{}, &models.UserSessionDB{}, &models.AdminSessionDB{}, &models.TrackerAccount{}); err != nil {
		t.Fatal(err)
	}
	config.DB = db
	old := time.Now().AddDate(0, 0, -60)
	for _, v := range []models.Vacancy{
		{MaganghubID: "mh1", Posisi: "Developer", Batch: "Batch 1 2026", NamaProvinsi: "DKI Jakarta", NamaKabupaten: "Jakarta Pusat", NamaPerusahaan: "Studio A", JumlahPendaftar: 1, Kuota: 2, PeluangLolos: 1, ScrapedAt: old},
		{MaganghubID: "mh2", Posisi: "Analyst", Batch: "Batch 2 2026", NamaProvinsi: "Jawa Barat", NamaKabupaten: "Kota Bandung", NamaPerusahaan: "Studio B", JumlahPendaftar: 4, Kuota: 1, PeluangLolos: 0.2, ScrapedAt: old},
	} {
		if err := db.Create(&v).Error; err != nil {
			t.Fatal(err)
		}
	}
	return SetupRouter(), db
}

func call(t *testing.T, r *gin.Engine, method, path, body, token string, status int) map[string]any {
	t.Helper()
	req := httptest.NewRequest(method, path, bytes.NewBufferString(body))
	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("X-User-Session", token)
	req.Header.Set("Authorization", "Bearer "+token)
	w := httptest.NewRecorder()
	r.ServeHTTP(w, req)
	if w.Code != status {
		t.Fatalf("%s %s: got %d, want %d", method, path, w.Code, status)
	}
	var result map[string]any
	if w.Body.Len() > 0 && w.Body.Bytes()[0] == '{' {
		if err := json.Unmarshal(w.Body.Bytes(), &result); err != nil {
			t.Fatal(err)
		}
	}
	return result
}

func TestUnknownSessionCannotReadApplications(t *testing.T) {
	r, db := testAPI(t)
	db.Create(&models.Application{UserID: "legacy", VacancyID: 1})
	call(t, r, "GET", "/api/applications", "", "usr_unknown", 401)
}

func newTracker(t *testing.T, r *gin.Engine) (string, string) {
	t.Helper()
	result := call(t, r, "POST", "/api/applications/connect-account", `{"create":true}`, "", 200)
	return result["user_session"].(string), result["access_code"].(string)
}

func TestExpiredSessionCannotBeRecreated(t *testing.T) {
	r, db := testAPI(t)
	token, _ := newTracker(t, r)
	if err := db.Model(&models.UserSessionDB{}).Where("1=1").Update("expires_at", time.Now().Add(-time.Hour)).Error; err != nil {
		t.Fatal(err)
	}
	call(t, r, "GET", "/api/applications/summary", "", token, 401)
}

func TestNoImplicitApplicationCreation(t *testing.T) {
	r, _ := testAPI(t)
	token, _ := newTracker(t, r)
	for _, path := range []string{"/api/applications", "/api/applications/summary"} {
		if got := call(t, r, "GET", path, "", token, 200)["total"]; got != float64(0) {
			t.Fatalf("read created %v applications", got)
		}
	}
}

func TestCleanupRejectsUnsafeRequests(t *testing.T) {
	r, _ := testAPI(t)
	token := call(t, r, "POST", "/api/admin/login", `{"pin":"test-only"}`, "", 200)["token"].(string)
	for _, path := range []string{"/api/scrape/cleanup/preview", "/api/scrape/cleanup"} {
		for _, body := range []string{"{}", `{"older_than_days":-1,"delete_vacancies":true}`, `{"older_than_days":30,"delete_vacancies":true,"keep_applied":false}`} {
			call(t, r, "POST", path, body, token, 400)
		}
	}
}

func TestInvalidVacancyID(t *testing.T) {
	r, _ := testAPI(t)
	call(t, r, "GET", "/api/vacancies/abc", "", "", 400)
}

func TestAccountLifecycle(t *testing.T) {
	r, db := testAPI(t)
	if err := db.Create(&models.Application{UserID: "legacy", VacancyID: 2}).Error; err != nil {
		t.Fatal(err)
	}
	call(t, r, "POST", "/api/applications/connect-account", `{"username":"legacy","password":"ignored"}`, "", 400)
	call(t, r, "POST", "/api/applications/connect-account", `{"access_code":"invalid"}`, "", 401)
	token, code := newTracker(t, r)
	second, _ := newTracker(t, r)
	var sess models.UserSessionDB
	if db.First(&sess).Error != nil || sess.Token == token {
		t.Fatal("session not stored as digest")
	}
	app := call(t, r, "POST", "/api/applications", `{"vacancy_id":1}`, token, 201)
	path := fmt.Sprintf("/api/applications/%.0f", app["id"])
	call(t, r, "POST", "/api/applications", `{"vacancy_id":1}`, token, 409)
	call(t, r, "POST", "/api/applications", `{"vacancy_id":999}`, token, 404)
	call(t, r, "POST", "/api/applications", `{"vacancy_id":2,"status":"UNKNOWN"}`, token, 400)
	call(t, r, "PATCH", path, `{"status":"UNKNOWN"}`, token, 400)
	call(t, r, "PATCH", path, `{"status":"TERKIRIM","catatan_pribadi":"my note"}`, token, 200)
	call(t, r, "PATCH", path, `{"status":"DITOLAK"}`, second, 404)
	call(t, r, "DELETE", path, "", second, 404)
	if call(t, r, "GET", "/api/applications", "", second, 200)["total"] != float64(0) {
		t.Fatal("unexpected data for second user")
	}
	login := call(t, r, "POST", "/api/applications/connect-account", `{"access_code":"`+code+`"}`, "", 200)
	device := login["user_session"].(string)
	if device == token || login["access_code"] != nil {
		t.Fatal("device token reused or access code exposed")
	}
	call(t, r, "POST", "/api/applications/logout", "", token, 204)
	call(t, r, "GET", "/api/applications", "", token, 401)
	if call(t, r, "GET", "/api/dashboard", "", device, 200)["application_summary"].(map[string]any)["terkirim"] != float64(1) {
		t.Fatal("summary unavailable")
	}
	if call(t, r, "GET", "/api/dashboard", "", "", 200)["application_summary"].(map[string]any)["total"] != float64(0) {
		t.Fatal("public dashboard exposed private counts")
	}
	call(t, r, "DELETE", path, "", device, 204)
	if call(t, r, "GET", "/api/applications", "", device, 200)["total"] != float64(0) {
		t.Fatal("deleted application reappeared")
	}
	var legacy int64
	if db.Model(&models.Application{}).Where("user_id = ?", "legacy").Count(&legacy).Error != nil || legacy != 1 {
		t.Fatal("legacy application modified")
	}
}

func TestImportIsAtomicAndPreservesNotes(t *testing.T) {
	r, _ := testAPI(t)
	token, _ := newTracker(t, r)
	call(t, r, "POST", "/api/applications", `{"vacancy_id":1}`, token, 201)
	call(t, r, "PATCH", "/api/applications/1", `{"catatan_pribadi":"call HR"}`, token, 200)
	sync := func(raw string, code int) {
		body, _ := json.Marshal(map[string]string{"json_text": raw})
		call(t, r, "POST", "/api/applications/sync-json", string(body), token, code)
	}
	sync("not json", 400)
	sync(`[{"lowongan_id":"mh1","status":"DITERIMA"},{"lowongan_id":"missing","status":"DITOLAK"}]`, 400)
	if call(t, r, "GET", "/api/applications/summary", "", token, 200)["belum_melamar"] != float64(1) {
		t.Fatal("partial import")
	}
	for range 2 {
		sync(`{"data":{"items":[{"lowongan_id":"mh1","status":"Tidak Lolos"},{"lowongan_id":"mh2","status":"DRAFT"}]}}`, 200)
	}
	result := call(t, r, "GET", "/api/applications?status=DITOLAK", "", token, 200)
	if result["total"] != float64(1) || result["items"].([]any)[0].(map[string]any)["catatan_pribadi"] != "call HR" {
		t.Fatal("status or note mismatch")
	}
	if call(t, r, "GET", "/api/applications/summary", "", token, 200)["total"] != float64(2) {
		t.Fatal("duplicate import")
	}
}

func TestProtectedCleanup(t *testing.T) {
	r, db := testAPI(t)
	user, _ := newTracker(t, r)
	call(t, r, "POST", "/api/applications", `{"vacancy_id":1}`, user, 201)
	admin := call(t, r, "POST", "/api/admin/login", `{"pin":"test-only"}`, "", 200)["token"].(string)
	body := `{"delete_vacancies":true,"keep_applied":true,"older_than_days":30}`
	preview := call(t, r, "POST", "/api/scrape/cleanup/preview", body, admin, 200)
	if preview["protected_vacancies"] != float64(1) || preview["vacancies_to_delete"] != float64(1) {
		t.Fatalf("bad preview: %v", preview)
	}
	if call(t, r, "POST", "/api/scrape/cleanup", body, admin, 200)["vacancies_deleted"] != float64(1) {
		t.Fatal("cleanup mismatch")
	}
	call(t, r, "GET", "/api/vacancies/1", "", "", 200)
	call(t, r, "GET", "/api/vacancies/2", "", "", 404)
	var count int64
	db.Model(&models.Application{}).Count(&count)
	if count != 1 {
		t.Fatal("application lost")
	}
	call(t, r, "POST", "/api/admin/logout", "", admin, 200)
	call(t, r, "GET", "/api/scrape/logs", "", admin, 401)
}

func TestBatchFilterUsesOnlyKnownBatches(t *testing.T) {
	r, db := testAPI(t)
	for _, v := range []models.Vacancy{
		{MaganghubID: "new", Batch: "Batch 3B 2026", ScrapedAt: time.Now()},
		{MaganghubID: "unknown"}, {MaganghubID: "null"},
	} {
		if err := db.Create(&v).Error; err != nil {
			t.Fatal(err)
		}
	}
	if err := db.Model(&models.Vacancy{}).Where("maganghub_id = ?", "null").Update("batch", nil).Error; err != nil {
		t.Fatal(err)
	}
	batches := call(t, r, "GET", "/api/vacancies/filters", "", "", 200)["batch"].([]any)
	if len(batches) != 3 || batches[0] != "Batch 3B 2026" {
		t.Fatalf("unexpected batch options: %v", batches)
	}
	for _, name := range []string{"Batch 1 2026", "batch 3b 2026"} {
		result := call(t, r, "GET", "/api/vacancies?batch="+url.QueryEscape(name), "", "", 200)
		if result["total"] != float64(1) {
			t.Fatalf("unexpected count for %q: %v", name, result["total"])
		}
	}
}

func TestCatalogAggregation(t *testing.T) {
	r, _ := testAPI(t)
	filters := call(t, r, "GET", "/api/vacancies/filters", "", "", 200)
	if len(filters["batch"].([]any)) != 2 || len(filters["nama_provinsi"].([]any)) != 2 {
		t.Fatal("unexpected filter values")
	}
	stats := call(t, r, "GET", "/api/vacancies?min_probability=0.70&search=studio", "", "", 200)
	if stats["total"] != float64(1) || stats["stats"].(map[string]any)["total_kuota"] != float64(2) {
		t.Fatal("filter did not apply to aggregates")
	}
	a := call(t, r, "GET", "/api/dashboard/analytics?prodi=unknown", "", "", 200)
	if a["major_analytics"].(map[string]any)["total_vacancies"] != float64(0) || len(a["golden_opportunities"].([]any)) != 1 {
		t.Fatal("analytics mismatch")
	}
}

func TestFailedWritesDoNotReportSuccess(t *testing.T) {
	r, db := testAPI(t)
	if err := db.Migrator().DropTable(&models.UserSessionDB{}, &models.AdminSessionDB{}); err != nil {
		t.Fatal(err)
	}
	call(t, r, "POST", "/api/applications/connect-account", `{"create":true}`, "", 503)
	call(t, r, "POST", "/api/admin/login", `{"pin":"test-only"}`, "", 503)
	var count int64
	if db.Model(&models.TrackerAccount{}).Count(&count).Error != nil || count != 0 {
		t.Fatal("orphan account")
	}
}

func TestHealthDetectsClosedPool(t *testing.T) {
	t.Setenv("TEST_POSTGRES_DSN", "")
	r, db := testAPI(t)
	call(t, r, "GET", "/health", "", "", 200)
	pool, _ := db.DB()
	pool.Close()
	call(t, r, "GET", "/health", "", "", 503)
}

// TestBrowserServer is started only by the Playwright webServer harness.
func TestBrowserServer(t *testing.T) {
	if os.Getenv("TRACKER_BROWSER_TEST") != "1" {
		t.Skip("only for Playwright")
	}
	t.Setenv("TEST_POSTGRES_DSN", "")
	t.Setenv("ALLOWED_ORIGINS", "http://127.0.0.1:3419")
	r, db := testAPI(t)
	if err := handlers.InitScrapeConfig(db); err != nil {
		t.Fatal(err)
	}
	seedCatalogHistory(t, db)
	t.Fatal(http.ListenAndServe("127.0.0.1:8419", r))
}

func TestAdminGateAndReadOnlyConfig(t *testing.T) {
	r, db := testAPI(t)
	t.Setenv("ALLOWED_ADMIN_EMAIL", "admin@example.test")
	call(t, r, "POST", "/api/admin/login", `{"pin":"test-only"}`, "", 403)
	t.Setenv("ALLOWED_ADMIN_EMAIL", "")
	admin := call(t, r, "POST", "/api/admin/login", `{"pin":"test-only"}`, "", 200)["token"].(string)
	call(t, r, "GET", "/api/scrape/config", "", admin, 200)
	var count int64
	if db.Model(&models.ScrapeConfig{}).Count(&count).Error != nil || count != 0 {
		t.Fatal("reading configs changed database")
	}
	call(t, r, "POST", "/api/scrape/trigger", `{"source_type":"official"}`, admin, 400)
	call(t, r, "POST", "/api/scrape/trigger", `{"source_type":"explorer"}`, admin, 409)
	if err := handlers.InitScrapeConfig(db); err != nil {
		t.Fatal(err)
	}
	call(t, r, "PUT", "/api/scrape/config/not-an-id", `{"is_active":false}`, admin, 400)
	call(t, r, "PUT", "/api/scrape/config/1", `{"delay_seconds":-1}`, admin, 400)
	result := call(t, r, "PUT", "/api/scrape/config/1", `{"is_active":false}`, admin, 200)
	if result["is_active"] != false {
		t.Fatal("failed to disable configuration")
	}
}

func TestCleanupRollsBackWhenAuditWriteFails(t *testing.T) {
	r, db := testAPI(t)
	token := call(t, r, "POST", "/api/admin/login", `{"pin":"test-only"}`, "", 200)["token"].(string)
	if err := db.Migrator().DropTable(&models.ScrapeLog{}); err != nil {
		t.Fatal(err)
	}
	call(t, r, "POST", "/api/scrape/cleanup", `{"older_than_days":30,"delete_vacancies":true,"keep_applied":true}`, token, 503)
	var count int64
	if db.Model(&models.Vacancy{}).Count(&count).Error != nil || count != 2 {
		t.Fatal("failed cleanup deleted data")
	}
}

func TestAdminIdentityRequiresTrustedIngress(t *testing.T) {
	r, _ := testAPI(t)
	t.Setenv("ALLOWED_ADMIN_EMAIL", "admin@example.test")
	verify := func(engine *gin.Engine, want int) {
		req := httptest.NewRequest("POST", "/api/admin/login", bytes.NewBufferString(`{"pin":"test-only"}`))
		req.Header.Set("CF-Access-Authenticated-User-Email", "admin@example.test")
		req.RemoteAddr = "192.0.2.10:1234"
		w := httptest.NewRecorder()
		engine.ServeHTTP(w, req)
		if w.Code != want {
			t.Fatalf("login returned %d, want %d", w.Code, want)
		}
	}
	verify(r, 403)
	t.Setenv("TRUSTED_PROXIES", "192.0.2.0/24")
	verify(SetupRouter(), 200)
}

// Exercise the same startup path as cmd/main, without starting a listener or loading .env.
func TestMigrationAndSessionPersistence(t *testing.T) {
	t.Setenv("ADMIN_PIN", "local-migration-test")
	t.Setenv("ALLOWED_ADMIN_EMAIL", "")
	t.Setenv("TRUSTED_PROXIES", "")
	t.Setenv("AUTO_MIGRATE", "true")
	t.Setenv("USE_SUPABASE", "false")
	t.Setenv("SQLITE_DB_PATH", filepath.Join(t.TempDir(), "test.db"))
	if dsn := os.Getenv("TEST_POSTGRES_DSN"); dsn != "" {
		u, err := url.Parse(dsn)
		if err != nil || (u.Scheme != "postgres" && u.Scheme != "postgresql") {
			t.Fatal("TEST_POSTGRES_DSN must be a PostgreSQL URL")
		}
		control, err := gorm.Open(postgres.Open(dsn), &gorm.Config{Logger: logger.Default.LogMode(logger.Silent)})
		if err != nil {
			t.Fatal("test database unavailable")
		}
		pool, err := control.DB()
		if err != nil {
			t.Fatal(err)
		}
		defer pool.Close()
		schema := fmt.Sprintf("tracker_migration_%d", time.Now().UnixNano())
		if err := control.Exec("CREATE SCHEMA " + schema).Error; err != nil {
			t.Fatal(err)
		}
		defer func() {
			if err := control.Exec("DROP SCHEMA " + schema + " CASCADE").Error; err != nil {
				t.Error(err)
			}
		}()
		query := u.Query()
		query.Set("search_path", schema)
		u.RawQuery = query.Encode()
		t.Setenv("SUPABASE_DB_URL", u.String())
		t.Setenv("USE_SUPABASE", "true")
	}
	closeDB := func(db *gorm.DB) {
		pool, err := db.DB()
		if err != nil {
			t.Fatal(err)
		}
		if err := pool.Close(); err != nil {
			t.Fatal(err)
		}
	}
	db := config.InitDB()
	if err := handlers.InitScrapeConfig(db); err != nil {
		t.Fatal(err)
	}
	r := SetupRouter()
	user, _ := newTracker(t, r)
	admin := call(t, r, "POST", "/api/admin/login", `{"pin":"local-migration-test"}`, "", 200)["token"].(string)
	closeDB(db)
	t.Setenv("AUTO_MIGRATE", "false")
	db = config.InitDB()
	defer closeDB(db)
	r = SetupRouter()
	call(t, r, "GET", "/health", "", "", 200)
	call(t, r, "GET", "/api/applications", "", user, 200)
	call(t, r, "GET", "/api/scrape/config", "", admin, 200)
	result := call(t, r, "GET", "/api/dashboard", "", user, 200)
	if result["tracker_connected"] != true || result["last_scrape"] != nil {
		t.Fatal("unexpected dashboard after reconnect")
	}
	var count int64
	if db.Model(&models.ScrapeConfig{}).Count(&count).Error != nil || count != 10 {
		t.Fatal("default configurations missing")
	}
}

func seedCatalogHistory(t *testing.T, db *gorm.DB) {
	t.Helper()
	// Midnight in Jakarta separates these two observations.
	first := time.Date(2025, 10, 31, 16, 59, 0, 0, time.UTC)
	second := first.Add(time.Minute)
	if err := db.Model(&models.Vacancy{}).Where("id = 1").Updates(map[string]any{"source": "explorer", "scraped_at": second}).Error; err != nil {
		t.Fatal(err)
	}
	if err := db.Model(&models.Vacancy{}).Where("id = 2").Update("scraped_at", first).Error; err != nil {
		t.Fatal(err)
	}
	if err := db.Create(&[]models.VacancyObservation{
		{VacancyID: 1, ObservedAt: first, Kuota: 1, JumlahPendaftar: 0, Source: "explorer"},
		{VacancyID: 1, ObservedAt: second, Kuota: 2, JumlahPendaftar: 1, Source: "explorer"},
	}).Error; err != nil {
		t.Fatal(err)
	}
	if err := db.Create(&[]models.ScrapeLog{
		{StartedAt: first, FinishedAt: &second, Status: "SUCCESS", KodeProvinsi: "ALL"},
		{StartedAt: second, FinishedAt: &second, Status: "FAILED", KodeProvinsi: "ALL", ErrorMessage: "admin-only"},
		{StartedAt: second, FinishedAt: &second, Status: "SUCCESS", KodeProvinsi: "CLEANUP"},
	}).Error; err != nil {
		t.Fatal(err)
	}
}

func TestCatalogDatesHistoryAndStatus(t *testing.T) {
	r, db := testAPI(t)
	seedCatalogHistory(t, db)
	call(t, r, "GET", "/api/vacancies?observed_on=2026-02-30", "", "", 400)
	call(t, r, "GET", "/api/vacancies/no/history", "", "", 400)
	call(t, r, "GET", "/api/vacancies/999/history", "", "", 404)
	result := call(t, r, "GET", "/api/vacancies/1/history", "", "", 200)
	items := result["items"].([]any)
	if len(items) != 2 || items[0].(map[string]any)["kuota"] != float64(2) || items[1].(map[string]any)["jumlah_pendaftar"] != float64(0) {
		t.Fatal("invalid history")
	}
	for _, path := range []string{"/api/vacancies?observed_on=2025-11-01", "/api/dashboard"} {
		result = call(t, r, "GET", path, "", "", 200)
		info := result["catalog"].(map[string]any)
		if info["import_status"] != "FAILED" || info["last_success"] == nil || info["latest_observation"] == nil || len(info) != 3 {
			t.Fatalf("status for %s: %+v", path, info)
		}
		if result["items"] != nil && (result["total"] != float64(1) || result["items"].([]any)[0].(map[string]any)["posisi"] != "Developer" || result["stats"].(map[string]any)["total_vacancies"] != float64(1)) {
			t.Fatalf("invalid day filter %+v", result)
		}
	}
	result = call(t, r, "GET", "/api/vacancies?observed_on=2025-10-31&batch=Batch%202%202026", "", "", 200)
	if result["total"] != float64(1) || result["items"].([]any)[0].(map[string]any)["posisi"] != "Analyst" {
		t.Fatal("batch and date mismatch")
	}
}
