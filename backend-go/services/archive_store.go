package services

import (
	"errors"
	"math"
	"net/url"
	"strings"
	"time"

	"backend-go/models"
	"gorm.io/gorm"
	"gorm.io/gorm/clause"
)

// Explorer updates existing snapshots in place. Only this exact revision was
// checked against the 2026 Batch 3A registration and publication windows.
const explorer3ASnapshot = "4215bd02dba50724b46df6b5f3720fe265af008c1d2c63c93ab31a1b3e6a8793"

func (p archivePage) batchLabel() string {
	if p.Meta.SnapshotID == explorer3ASnapshot && p.Meta.SnapshotDate == "2026-10-31" && p.Meta.Revision == 4766 {
		return "Batch 3A 2026"
	}
	return "Arsip " + p.Meta.SnapshotDate
}

func (p archivePage) vacancies() ([]models.Vacancy, error) {
	snapshot, err := time.Parse(time.DateOnly, p.Meta.SnapshotDate)
	if err != nil {
		return nil, err
	}
	batch := p.batchLabel()
	rows := make([]models.Vacancy, 0, len(p.Jobs))
	for _, item := range p.Jobs {
		id := strings.TrimSpace(item.ID)
		if id == "" || len(id) > 64 || strings.TrimSpace(item.Title) == "" || strings.TrimSpace(item.Organization) == "" ||
			item.Quota == nil || *item.Quota < 0 || item.Applicants == nil || *item.Applicants < 0 {
			return nil, errors.New("invalid vacancy")
		}
		date := snapshot
		if item.ObservedAt != "" {
			date, err = time.Parse(time.RFC3339, item.ObservedAt)
			if err != nil {
				return nil, err
			}
		}
		if date.Year() <= 1970 || date.After(time.Now().Add(10*time.Minute)) {
			return nil, errors.New("invalid observation time")
		}
		// Some archived positions have no slots. Inserting a zero through
		// GORM would silently grant them the model's default of one slot.
		if *item.Quota == 0 {
			continue
		}
		detail := ""
		if u, err := url.Parse(item.SourceURL); err == nil && u.Scheme == "https" && u.Host == "maganghub.kemnaker.go.id" && u.User == nil {
			detail = u.String()
		}
		rows = append(rows, models.Vacancy{
			MaganghubID: id, Posisi: item.Title, NamaPerusahaan: item.Organization,
			NamaKabupaten: item.City, NamaProvinsi: item.Province, ProgramStudi: strings.Join(item.Programs, ", "),
			Kuota: *item.Quota, JumlahPendaftar: *item.Applicants, IsPemerintah: item.OrganizationType == 1,
			DetailURL: detail, ScrapedAt: date.UTC(), Source: "explorer", Batch: batch, Tahun: snapshot.Year(),
			PeluangLolos: math.Min(1, float64(*item.Quota)/(float64(*item.Applicants)+1)),
		})
	}
	return rows, nil
}

func observation(v models.Vacancy) models.VacancyObservation {
	return models.VacancyObservation{VacancyID: v.ID, ObservedAt: v.ScrapedAt.UTC(), Kuota: v.Kuota,
		JumlahPendaftar: v.JumlahPendaftar, Source: v.Source, Batch: v.Batch}
}

// Keep the first observation of legacy rows, without attributing them to a new source.
// Lock existing rows on PostgreSQL and update history in the same transaction.
func saveVacancies(tx *gorm.DB, rows []models.Vacancy, job *models.ScrapeLog) error {
	unique := make([]models.Vacancy, 0, len(rows))
	positions := make(map[string]int, len(rows))
	for _, row := range rows {
		if i, ok := positions[row.MaganghubID]; ok {
			if row.ScrapedAt.After(unique[i].ScrapedAt) {
				unique[i] = row
			}
			continue
		}
		positions[row.MaganghubID] = len(unique)
		unique = append(unique, row)
	}
	for start := 0; start < len(unique); start += 100 {
		batch := unique[start:min(start+100, len(unique))]
		ids := make([]string, 0, len(batch))
		for _, v := range batch {
			ids = append(ids, v.MaganghubID)
		}
		var existing []models.Vacancy
		if err := tx.Clauses(clause.Locking{Strength: "UPDATE"}).Where("maganghub_id IN ?", ids).Find(&existing).Error; err != nil {
			return err
		}
		old := make(map[string]models.Vacancy, len(existing))
		for _, v := range existing {
			old[v.MaganghubID] = v
		}
		var fresh []models.Vacancy
		var history []models.VacancyObservation
		for _, v := range batch {
			prev, ok := old[v.MaganghubID]
			if !ok {
				fresh = append(fresh, v)
				continue
			}
			if !v.ScrapedAt.After(prev.ScrapedAt) {
				continue
			}
			v.ID = prev.ID
			// An archive date is not an official batch number.
			if prev.Batch != "" && !strings.HasPrefix(prev.Batch, "Arsip ") {
				v.Batch, v.Tahun = prev.Batch, prev.Tahun
			}
			changed := prev.Kuota != v.Kuota || prev.JumlahPendaftar != v.JumlahPendaftar || prev.Batch != v.Batch
			if prev.Source == "" && prev.ScrapedAt.Year() > 1970 {
				history = append(history, observation(prev))
			}
			if changed || prev.ScrapedAt.Year() <= 1970 {
				history = append(history, observation(v))
			}
			if err := tx.Model(&models.Vacancy{}).Where("id = ?", v.ID).
				Updates(map[string]any{"kuota": v.Kuota, "jumlah_pendaftar": v.JumlahPendaftar,
					"peluang_lolos": v.PeluangLolos, "scraped_at": v.ScrapedAt, "source": v.Source, "batch": v.Batch, "tahun": v.Tahun}).Error; err != nil {
				return err
			}
			job.UpdatedVacancies++
		}
		if len(fresh) > 0 {
			if err := tx.Create(&fresh).Error; err != nil {
				return err
			}
			job.NewVacancies += len(fresh)
			for _, v := range fresh {
				history = append(history, observation(v))
			}
		}
		if len(history) > 0 {
			if err := tx.Clauses(clause.OnConflict{Columns: []clause.Column{{Name: "vacancy_id"}, {Name: "observed_at"}}, DoNothing: true}).Create(&history).Error; err != nil {
				return err
			}
		}
	}
	return nil
}
