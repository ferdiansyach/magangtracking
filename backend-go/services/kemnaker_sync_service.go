package services

import (
	"encoding/json"
	"fmt"
	"io"
	"log"
	"net/http"
	"strings"
	"time"

	"backend-go/config"
	"backend-go/models"
)

type KemnakerApplicationItem struct {
	ID            string `json:"id"`
	LowonganID    string `json:"lowongan_id"`
	Status        string `json:"status"`
	NamaPosisi    string `json:"nama_posisi"`
	NamaPerusahaan string `json:"nama_perusahaan"`
	TanggalMelamar string `json:"tanggal_melamar"`
	DetailUrl     string `json:"detail_url"`
}

type KemnakerApiResponse struct {
	Status  bool   `json:"status"`
	Message string `json:"message"`
	Data    struct {
		Items []KemnakerApplicationItem `json:"items"`
		Data  []KemnakerApplicationItem `json:"data"`
	} `json:"data"`
}

func SyncOfficialKemnakerApplications(userID string, token string) (int, error) {
	if token == "" {
		return 0, fmt.Errorf("token SIAPkerja Kemnaker tidak boleh kosong")
	}

	cleanToken := strings.TrimPrefix(strings.TrimSpace(token), "Bearer ")

	// Primary endpoint for applicant applications on Kemnaker SIAPkerja
	reqURL := "https://maganghub.kemnaker.go.id/api/v1/pelamar/lamaran"

	req, err := http.NewRequest("GET", reqURL, nil)
	if err != nil {
		return 0, fmt.Errorf("gagal membuat request: %v", err)
	}

	req.Header.Set("User-Agent", "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36")
	req.Header.Set("Accept", "application/json, text/plain, */*")
	req.Header.Set("Authorization", "Bearer "+cleanToken)
	req.Header.Set("Cookie", "token_access="+cleanToken)

	client := &http.Client{Timeout: 15 * time.Second}
	resp, err := client.Do(req)
	if err != nil {
		return 0, fmt.Errorf("gagal terhubung ke server Kemnaker: %v", err)
	}
	defer resp.Body.Close()

	bodyBytes, err := io.ReadAll(resp.Body)
	if err != nil {
		return 0, fmt.Errorf("gagal membaca respon Kemnaker: %v", err)
	}

	if resp.StatusCode == 401 || resp.StatusCode == 403 {
		return 0, fmt.Errorf("token SIAPkerja Kemnaker tidak valid atau telah kedaluwarsa (401 Unauthorized)")
	}

	var apiResp KemnakerApiResponse
	var rawItems []KemnakerApplicationItem

	if err := json.Unmarshal(bodyBytes, &apiResp); err == nil {
		if len(apiResp.Data.Items) > 0 {
			rawItems = apiResp.Data.Items
		} else if len(apiResp.Data.Data) > 0 {
			rawItems = apiResp.Data.Data
		}
	}

	// Direct array fallback unmarshal
	if len(rawItems) == 0 {
		var listResp []KemnakerApplicationItem
		if err := json.Unmarshal(bodyBytes, &listResp); err == nil {
			rawItems = listResp
		}
	}

	db := config.DB
	syncedCount := 0
	now := time.Now()

	for _, item := range rawItems {
		var vacancy models.Vacancy
		found := false

		// 1. Match by maganghub_id UUID if available
		if item.LowonganID != "" {
			if err := db.Where("maganghub_id = ?", item.LowonganID).First(&vacancy).Error; err == nil {
				found = true
			}
		}

		// 2. Match by posisi & nama_perusahaan if maganghub_id did not match directly
		if !found && item.NamaPosisi != "" {
			cleanPos := strings.ReplaceAll(item.NamaPosisi, "&amp;", "&")
			cleanComp := strings.ReplaceAll(item.NamaPerusahaan, "&amp;", "&")
			if err := db.Where("posisi LIKE ? AND nama_perusahaan LIKE ?", "%"+cleanPos+"%", "%"+cleanComp+"%").First(&vacancy).Error; err == nil {
				found = true
			}
		}

		if !found {
			log.Printf("⚠️ Lowongan Kemnaker '%s' @ '%s' tidak ditemukan di database katalog lokal, dilewati.", item.NamaPosisi, item.NamaPerusahaan)
			continue
		}

		// Map Kemnaker Official Status
		mappedStatus := mapKemnakerStatus(item.Status)

		// Parse apply date
		applyDate := now
		if item.TanggalMelamar != "" {
			if t, err := time.Parse("2006-01-02", item.TanggalMelamar); err == nil {
				applyDate = t
			} else if t, err := time.Parse(time.RFC3339, item.TanggalMelamar); err == nil {
				applyDate = t
			}
		}

		// Check if application record already exists for this vacancy and user
		var app models.Application
		err := db.Where("vacancy_id = ? AND user_id = ?", vacancy.ID, userID).First(&app).Error

		if err != nil {
			// Create new Application record with official status from Kemnaker
			app = models.Application{
				UserID:         userID,
				VacancyID:      vacancy.ID,
				Status:         mappedStatus,
				CatatanPribadi: "Terhubung otomatis dengan Kemnaker Resmi (" + item.Status + ")",
				TanggalMelamar: &applyDate,
				CreatedAt:      now,
				UpdatedAt:      now,
			}
			if err := db.Create(&app).Error; err == nil {
				syncedCount++
			}
		} else {
			// Update existing Application status
			app.Status = mappedStatus
			app.CatatanPribadi = "Update otomatis dari Kemnaker Resmi (" + item.Status + ")"
			app.UpdatedAt = now
			if err := db.Save(&app).Error; err == nil {
				syncedCount++
			}
		}
	}

	return syncedCount, nil
}

func mapKemnakerStatus(rawStatus string) models.ApplicationStatus {
	s := strings.ToUpper(strings.TrimSpace(rawStatus))
	switch {
	case strings.Contains(s, "LOLOS") || strings.Contains(s, "DITERIMA") || strings.Contains(s, "ACCEPTED"):
		return models.StatusShortlist
	case strings.Contains(s, "BATAL") || strings.Contains(s, "CANCEL"):
		return models.StatusDibatalkan
	case strings.Contains(s, "TOLAK") || strings.Contains(s, "REJECTED") || strings.Contains(s, "GAGAL"):
		return models.StatusDitolak
	case strings.Contains(s, "SELEKSI") || strings.Contains(s, "VERIFIKASI") || strings.Contains(s, "SHORTLIST") || strings.Contains(s, "INTERVIEW"):
		return models.StatusShortlist
	case strings.Contains(s, "KIRIM") || strings.Contains(s, "SUBMITTED") || strings.Contains(s, "DRAFT"):
		return models.StatusTerkirim
	default:
		return models.StatusTerkirim
	}
}
