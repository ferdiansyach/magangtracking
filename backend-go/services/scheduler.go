package services

import (
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"log"
	"net/http"
	"net/url"
	"strconv"
	"strings"
	"sync/atomic"
	"time"

	"backend-go/config"
	"backend-go/models"
	"gorm.io/gorm"
)

const explorerURL = "https://maganghub.ngerti.in/api/v1/jobs"

var ErrUnavailable = errors.New("Impor sedang berjalan atau konfigurasi wilayah belum aktif.")
var importing atomic.Bool

// Only the worker holding importing may read or write this timestamp.
var lastImportRequest time.Time
var ErrRateLimited = errors.New("Sumber membatasi permintaan. Tunggu waktu coba ulang di riwayat impor.")

type archivePage struct {
	Page  int `json:"page"`
	Pages int `json:"pages"`
	Meta  struct {
		SnapshotDate string `json:"snapshotDate"`
		SnapshotID   string `json:"snapshotId"`
		Revision     int    `json:"revision"`
	} `json:"meta"`
	Jobs []struct {
		ID, Title, Organization, City, Province, ObservedAt, SourceURL string
		Programs                                                       []string
		OrganizationType                                               int
		Quota, Applicants                                              *int
	} `json:"jobs"`
}

func StartImport(db *gorm.DB, code string) (uint, error) {
	if !importing.CompareAndSwap(false, true) {
		return 0, ErrUnavailable
	}
	var paused models.ScrapeLog
	check := db.Select("retry_at").Where("retry_at > ?", time.Now().UTC()).Limit(1).Find(&paused)
	if check.Error != nil || paused.RetryAt != nil {
		importing.Store(false)
		if check.Error != nil {
			return 0, check.Error
		}
		return 0, ErrRateLimited
	}
	var configs []models.ScrapeConfig
	q := db.Where("is_active = ?", true)
	if code != "" {
		q = q.Where("kode_provinsi = ?", code)
	}
	if err := q.Order("id").Find(&configs).Error; err != nil {
		importing.Store(false)
		return 0, err
	}
	if len(configs) == 0 {
		importing.Store(false)
		return 0, ErrUnavailable
	}
	// A national import already includes all provinces.
	for _, c := range configs {
		if c.KodeProvinsi == "ALL" || c.KodeProvinsi == "" {
			configs = []models.ScrapeConfig{c}
			break
		}
	}
	if code == "" {
		code = "ALL"
	}
	entry := models.ScrapeLog{Status: "RUNNING", StartedAt: time.Now(), KodeProvinsi: code}
	if err := db.Create(&entry).Error; err != nil {
		importing.Store(false)
		return 0, err
	}
	go func(job models.ScrapeLog) {
		defer importing.Store(false)
		// Short manual jobs must also respect Explorer's per-client limit.
		if wait := 1100*time.Millisecond - time.Since(lastImportRequest); wait > 0 {
			time.Sleep(wait)
		}
		defer func() { lastImportRequest = time.Now() }()
		client := &http.Client{Timeout: 20 * time.Second, CheckRedirect: func(*http.Request, []*http.Request) error { return http.ErrUseLastResponse }}
		if err := importCatalog(db, client, explorerURL, configs, &job); err != nil {
			end := time.Now().UTC()
			job.FinishedAt, job.Status = &end, "FAILED"
			job.ErrorMessage = "Impor gagal. Katalog dan posisi halaman tetap tersimpan."
			if errors.Is(err, ErrRateLimited) {
				job.ErrorMessage = ErrRateLimited.Error()
			}
			if err := db.Save(&job).Error; err != nil {
				log.Print("Gagal menyimpan hasil impor")
			}
		}
	}(entry)
	return entry.ID, nil
}

// Fetch a bounded set of pages before opening a transaction. A failed request
// must never publish half an import or advance a province's checkpoint.
func importCatalog(db *gorm.DB, client *http.Client, endpoint string, configs []models.ScrapeConfig, job *models.ScrapeLog) error {
	var rows []models.Vacancy
	var pages, size, withoutQuota int
	checkpoints := make(map[uint]models.ScrapeConfig)
	for _, cfg := range configs {
		limit := min(max(cfg.ItemsPerPage, 1), 50)
		params := url.Values{"mode": {"keyword"}, "sort": {"portal"}, "limit": {strconv.Itoa(limit)}}
		if cfg.KodeProvinsi != "" && cfg.KodeProvinsi != "ALL" {
			params.Set("province", strings.ToLower(strings.Join(strings.Fields(cfg.NamaProvinsi), "-")))
		}
		page := max(cfg.NextPage, 1)
		if cfg.CursorKey == "" {
			page = 1
		}
		for n := 0; n < min(max(cfg.MaxPages, 1), 1000); {
			params.Set("page", strconv.Itoa(page))
			if pages > 0 {
				time.Sleep(time.Duration(max(1.1, min(60, cfg.DelaySeconds)) * float64(time.Second)))
			}
			data, bytes, err := fetchPage(client, endpoint+"?"+params.Encode(), job)
			if err != nil {
				return err
			}
			pages++
			size += bytes
			if size > 64<<20 || len(rows)+withoutQuota+len(data.Jobs) > 50000 {
				return errors.New("catalog import exceeds memory limit")
			}
			key := fmt.Sprintf("%s|%s|%d|%s", data.Meta.SnapshotID, data.Meta.SnapshotDate, limit, params.Get("province"))
			// Explorer clamps out-of-range requests to the last page.
			if n == 0 && page > 1 && (key != cfg.CursorKey || data.Pages < page) {
				page = 1
				continue
			}
			if data.Page != page || (n > 0 && cfg.CursorKey != key) {
				return errors.New("archive changed during import")
			}
			items, err := data.vacancies()
			if err != nil {
				return err
			}
			withoutQuota += len(data.Jobs) - len(items)
			rows = append(rows, items...)
			cfg.CursorKey, cfg.NextPage = key, page+1
			n++
			if page >= data.Pages {
				cfg.NextPage = 1
				break
			}
			page++
		}
		if cfg.ID != 0 {
			checkpoints[cfg.ID] = cfg
		}
	}
	if len(rows) == 0 && withoutQuota == 0 {
		return errors.New("empty archive")
	}
	completed := *job
	completed.TotalPages, completed.TotalVacancies = pages, len(rows)
	if withoutQuota > 0 {
		completed.ErrorMessage = fmt.Sprintf("%d lowongan dengan kuota nol dilewati.", withoutQuota)
	}
	err := db.Transaction(func(tx *gorm.DB) error {
		if err := saveVacancies(tx, rows, &completed); err != nil {
			return err
		}
		for _, cfg := range checkpoints {
			res := tx.Model(&models.ScrapeConfig{}).Where("id = ? AND updated_at = ?", cfg.ID, cfg.UpdatedAt).
				Updates(map[string]any{"next_page": cfg.NextPage, "cursor_key": cfg.CursorKey})
			if res.Error != nil {
				return res.Error
			}
			if res.RowsAffected != 1 {
				return errors.New("import configuration changed")
			}
		}
		end := time.Now().UTC()
		completed.Status, completed.FinishedAt = "SUCCESS", &end
		return tx.Save(&completed).Error
	})
	if err == nil {
		*job = completed
	}
	return err
}

func fetchPage(client *http.Client, endpoint string, job *models.ScrapeLog) (archivePage, int, error) {
	var result archivePage
	resp, err := client.Get(endpoint)
	if err != nil {
		return result, 0, err
	}
	defer resp.Body.Close()
	if resp.StatusCode == http.StatusTooManyRequests {
		now := time.Now().UTC()
		retry := now.Add(time.Minute)
		header := resp.Header.Get("Retry-After")
		if secs, err := strconv.ParseInt(header, 10, 32); err == nil && secs > 0 {
			retry = now.Add(time.Duration(secs) * time.Second)
		} else if when, err := http.ParseTime(header); err == nil && when.After(now) {
			retry = when.UTC()
		}
		job.RetryAt = &retry
		return result, 0, ErrRateLimited
	}
	if resp.StatusCode != http.StatusOK {
		return result, 0, fmt.Errorf("archive HTTP %d", resp.StatusCode)
	}
	const maxBytes = 4 << 20
	raw, err := io.ReadAll(io.LimitReader(resp.Body, maxBytes+1))
	if err != nil {
		return result, 0, err
	}
	if len(raw) > maxBytes || json.Unmarshal(raw, &result) != nil || len(result.Jobs) == 0 || result.Page < 1 || result.Page > result.Pages || len(result.Jobs) > 50 {
		return result, 0, errors.New("invalid catalog page")
	}
	return result, len(raw), nil
}

func StartAutoSyncScheduler(interval time.Duration) {
	go func() {
		ticker := time.NewTicker(interval)
		defer ticker.Stop()
		for range ticker.C {
			if _, err := StartImport(config.DB, ""); err != nil {
				log.Print("Impor berkala tidak dimulai")
			}
		}
	}()
}
