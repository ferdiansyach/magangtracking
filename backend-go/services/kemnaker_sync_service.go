package services

import (
	"encoding/json"
	"errors"
	"strings"
	"time"

	"backend-go/models"
	"gorm.io/gorm"
	"gorm.io/gorm/clause"
)

type ApplicationItem struct {
	LowonganID     string `json:"lowongan_id"`
	Status         string `json:"status"`
	TanggalMelamar string `json:"tanggal_melamar"`
}

var ErrImport = errors.New("Periksa format, status, tanggal, dan ID lowongan. Impor dibatalkan tanpa mengubah data.")

func ImportApplications(db *gorm.DB, userID string, raw []byte) (int, error) {
	var items []ApplicationItem
	if json.Unmarshal(raw, &items) != nil {
		var envelope struct {
			Data struct {
				Items []ApplicationItem `json:"items"`
				Data  []ApplicationItem `json:"data"`
			} `json:"data"`
		}
		if json.Unmarshal(raw, &envelope) != nil {
			return 0, ErrImport
		}
		items = envelope.Data.Items
		if items == nil {
			items = envelope.Data.Data
		}
	}
	if items == nil || len(items) > 500 || userID == "" {
		return 0, ErrImport
	}
	seen := make(map[string]bool)
	err := db.Transaction(func(tx *gorm.DB) error {
		for _, it := range items {
			id := strings.TrimSpace(it.LowonganID)
			status := mapKemnakerStatus(it.Status)
			if id == "" || seen[id] || status == "" {
				return ErrImport
			}
			seen[id] = true
			var applied *time.Time
			if it.TanggalMelamar != "" {
				d, err := time.Parse(time.RFC3339, it.TanggalMelamar)
				if err != nil {
					d, err = time.Parse("2006-01-02", it.TanggalMelamar)
				}
				if err != nil {
					return ErrImport
				}
				applied = &d
			}
			var v models.Vacancy
			err := tx.Clauses(clause.Locking{Strength: "UPDATE"}).Where("maganghub_id = ?", id).First(&v).Error
			if errors.Is(err, gorm.ErrRecordNotFound) {
				return ErrImport
			}
			if err != nil {
				return err
			}
			var app models.Application
			err = tx.Where("user_id = ? AND vacancy_id = ?", userID, v.ID).First(&app).Error
			if errors.Is(err, gorm.ErrRecordNotFound) {
				app = models.Application{UserID: userID, VacancyID: v.ID, Status: status, TanggalMelamar: applied}
				if err := tx.Create(&app).Error; err != nil {
					return err
				}
			} else if err != nil {
				return err
			} else {
				changes := map[string]any{"status": status}
				if applied != nil {
					changes["tanggal_melamar"] = applied
				}
				if err := tx.Model(&app).Updates(changes).Error; err != nil {
					return err
				}
			}
		}
		return nil
	})
	if err != nil {
		return 0, err
	}
	return len(items), nil
}

func mapKemnakerStatus(raw string) models.ApplicationStatus {
	switch strings.ToUpper(strings.Join(strings.Fields(strings.ReplaceAll(raw, "_", " ")), " ")) {
	case "BELUM MELAMAR", "DRAFT":
		return models.StatusBelumMelamar
	case "TIDAK LOLOS", "TIDAK DITERIMA", "TIDAK LULUS", "DITOLAK", "REJECTED", "GAGAL":
		return models.StatusDitolak
	case "DIBATALKAN", "BATAL", "CANCELED", "CANCELLED":
		return models.StatusDibatalkan
	case "LOLOS", "DITERIMA", "ACCEPTED", "SHORTLIST", "INTERVIEW", "SELEKSI", "VERIFIKASI":
		return models.StatusShortlist
	case "TERKIRIM", "SUBMITTED", "DIKIRIM":
		return models.StatusTerkirim
	default:
		return ""
	}
}
