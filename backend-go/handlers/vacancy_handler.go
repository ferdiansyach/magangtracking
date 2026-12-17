package handlers

import (
	"errors"
	"net/http"
	"strconv"
	"strings"
	"time"

	"backend-go/config"
	"backend-go/dto"
	"backend-go/models"

	"github.com/gin-gonic/gin"
	"gorm.io/gorm"
)

func applyProvinsiFilter(query *gorm.DB, prov string) *gorm.DB {
	provLower := strings.ToLower(strings.TrimSpace(prov))
	var keywords []string

	switch provLower {
	case "dki jakarta", "jakarta":
		keywords = []string{"jakarta"}
	case "jawa barat":
		keywords = []string{"jawa barat", "bandung", "bogor", "bekasi", "depok", "cimahi", "tasikmalaya", "cirebon", "sukabumi", "garut", "sumedang", "cianjur", "karawang", "purwakarta", "subang", "indramayu", "majalengka", "kuningan", "pangandaran"}
	case "jawa timur":
		keywords = []string{"jawa timur", "surabaya", "malang", "blitar", "kediri", "sidoarjo", "gresik", "banyuwangi", "jember", "madiun", "probolinggo", "pasuruan", "mojokerto"}
	case "jawa tengah":
		keywords = []string{"jawa tengah", "semarang", "solo", "surakarta", "kendal", "banyumas", "purwokerto", "magelang", "tegal", "pekalongan", "kudus"}
	case "sumatera utara":
		keywords = []string{"sumatera utara", "medan", "tapanuli", "humbang", "karo", "dairi", "simalungun"}
	case "aceh":
		keywords = []string{"aceh", "langsa", "lhokseumawe", "banda aceh"}
	case "kalimantan selatan":
		keywords = []string{"kalimantan selatan", "barito kuala", "banjarmasin", "banjarbaru"}
	case "kalimantan tengah":
		keywords = []string{"kalimantan tengah", "palangkaraya", "palangka raya"}
	case "sulawesi selatan":
		keywords = []string{"sulawesi selatan", "maros", "makassar", "gowa"}
	case "papua barat":
		keywords = []string{"papua barat", "manokwari", "sorong"}
	default:
		keywords = []string{provLower}
	}

	var conditions []string
	var args []interface{}
	for _, kw := range keywords {
		pattern := "%" + kw + "%"
		conditions = append(conditions, "(LOWER(COALESCE(nama_kabupaten, '')) LIKE ? OR LOWER(COALESCE(nama_provinsi, '')) LIKE ? OR LOWER(COALESCE(deskripsi_posisi, '')) LIKE ?)")
		args = append(args, pattern, pattern, pattern)
	}
	return query.Where(strings.Join(conditions, " OR "), args...)
}

func buildVacancyQuery(db *gorm.DB, search, location, prodi, minProbStr, isPemerintahStr, provinsi, batch string) *gorm.DB {
	query := db.Table("vacancies")

	if search != "" {
		s := "%" + search + "%"
		query = query.Where(
			"LOWER(COALESCE(posisi, '')) LIKE LOWER(?) OR LOWER(COALESCE(nama_perusahaan, '')) LIKE LOWER(?) OR LOWER(COALESCE(deskripsi_posisi, '')) LIKE LOWER(?) OR LOWER(COALESCE(program_studi, '')) LIKE LOWER(?) OR LOWER(nama_provinsi) LIKE LOWER(?) OR LOWER(nama_kabupaten) LIKE LOWER(?)",
			s, s, s, s, s, s,
		)
	}

	if provinsi != "" {
		query = applyProvinsiFilter(query, provinsi)
	}

	if location != "" {
		locPattern := "%" + strings.ToLower(strings.TrimSpace(location)) + "%"
		query = query.Where(
			"LOWER(COALESCE(nama_kabupaten, '')) LIKE ? OR LOWER(COALESCE(deskripsi_posisi, '')) LIKE ?",
			locPattern, locPattern,
		)
	}

	if batch != "" && batch != "ALL" {
		query = query.Where("LOWER(batch) = LOWER(?)", batch)
	}

	if prodi != "" {
		p := "%" + prodi + "%"
		query = query.Where(
			"LOWER(COALESCE(program_studi, '')) LIKE LOWER(?) OR LOWER(COALESCE(posisi, '')) LIKE LOWER(?)",
			p, p,
		)
	}

	if minProbStr != "" {
		if minProb, err := strconv.ParseFloat(minProbStr, 64); err == nil {
			query = query.Where("peluang_lolos >= ?", minProb)
		}
	}

	if isPemerintahStr != "" {
		isPem := isPemerintahStr == "true" || isPemerintahStr == "1"
		query = query.Where("is_pemerintah = ?", isPem)
	}

	return query
}

func GetVacancies(c *gin.Context) {
	db := config.DB

	page, _ := strconv.Atoi(c.DefaultQuery("page", "1"))
	limit, _ := strconv.Atoi(c.DefaultQuery("limit", "24"))
	search := c.Query("search")
	location := c.Query("location")
	provinsi := c.Query("provinsi")
	batch := c.Query("batch")
	prodi := c.Query("prodi")
	minProbStr := c.Query("min_probability")
	isPemerintahStr := c.Query("is_pemerintah")
	sortBy := c.Query("sort_by")
	var day time.Time
	if value := c.Query("observed_on"); value != "" {
		var err error
		day, err = time.ParseInLocation(time.DateOnly, value, time.FixedZone("WIB", 7*60*60))
		if err != nil {
			c.JSON(400, gin.H{"detail": "Gunakan tanggal pengamatan dengan format YYYY-MM-DD."})
			return
		}
	}

	if page < 1 || page > 1000000 {
		page = 1
	}
	if limit < 1 || limit > 100 {
		limit = 24
	}

	offset := (page - 1) * limit

	var stats dto.MajorAnalyticsResponse
	query := func() *gorm.DB {
		q := buildVacancyQuery(db, search, location, prodi, minProbStr, isPemerintahStr, provinsi, batch)
		if !day.IsZero() {
			q = q.Where("scraped_at >= ? AND scraped_at < ?", day.UTC(), day.AddDate(0, 0, 1).UTC())
		}
		return q
	}
	if err := query().Select(aggregateColumns).Scan(&stats).Error; err != nil {
		dbError(c)
		return
	}
	total := stats.TotalVacancies
	orderClause := "scraped_at DESC NULLS LAST, id DESC"
	switch sortBy {
	case "peluang_desc":
		orderClause = "peluang_lolos DESC, id DESC"
	case "peluang_asc":
		orderClause = "peluang_lolos ASC, id DESC"
	case "kuota_desc":
		orderClause = "kuota DESC, id DESC"
	case "pendaftar_desc":
		orderClause = "jumlah_pendaftar DESC, id DESC"
	}

	items := make([]models.Vacancy, 0)
	if err := query().Order(orderClause).Offset(offset).Limit(limit).Find(&items).Error; err != nil {
		dbError(c)
		return
	}

	totalPages := 1
	if total > 0 {
		totalPages = int((total + int64(limit) - 1) / int64(limit))
	}

	catalog, err := catalogInfo(db, query())
	if err != nil {
		dbError(c)
		return
	}
	c.JSON(http.StatusOK, dto.VacancyListResponse{
		Catalog:    catalog,
		Items:      items,
		Stats:      stats,
		Total:      total,
		Page:       page,
		PerPage:    limit,
		TotalPages: totalPages,
	})
}

// Only public counts and dates are returned. Never include administrator logs or applicant identities.
func GetVacancyHistory(c *gin.Context) {
	id, err := strconv.ParseUint(c.Param("id"), 10, 32)
	if err != nil || id == 0 {
		c.JSON(400, gin.H{"detail": "ID tidak valid"})
		return
	}
	var vacancy models.Vacancy
	if err := config.DB.Select("id").First(&vacancy, id).Error; err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			c.JSON(404, gin.H{"detail": "Lowongan tidak ditemukan"})
		} else {
			dbError(c)
		}
		return
	}
	history := []models.VacancyObservation{}
	if err := config.DB.Where("vacancy_id = ?", id).Order("observed_at DESC").Limit(30).Find(&history).Error; err != nil {
		dbError(c)
		return
	}
	c.JSON(200, gin.H{"items": history})
}

func GetVacancyByID(c *gin.Context) {
	db := config.DB
	id, parseErr := strconv.ParseUint(c.Param("id"), 10, 32)
	if parseErr != nil || id == 0 {
		c.JSON(400, gin.H{"detail": "ID tidak valid"})
		return
	}

	var vacancy models.Vacancy
	if err := db.Table("vacancies").First(&vacancy, id).Error; err != nil {
		if !errors.Is(err, gorm.ErrRecordNotFound) {
			dbError(c)
			return
		}
		c.JSON(http.StatusNotFound, gin.H{"detail": "Lowongan tidak ditemukan"})
		return
	}

	c.JSON(http.StatusOK, vacancy)
}

// GetVacancyFilters lists only values present in the current catalog.
func GetVacancyFilters(c *gin.Context) {
	out := map[string][]string{}
	for _, field := range []string{"nama_provinsi", "nama_kabupaten"} {
		values := []string{}
		if err := config.DB.Model(&models.Vacancy{}).Distinct(field).Where(field+" <> ''").Order(field).Pluck(field, &values).Error; err != nil {
			dbError(c)
			return
		}
		out[field] = values
	}
	batches := []string{}
	if err := config.DB.Model(&models.Vacancy{}).Where("batch <> ''").Group("batch").
		Order("MAX(tahun) DESC NULLS LAST, batch DESC").Pluck("batch", &batches).Error; err != nil {
		dbError(c)
		return
	}
	out["batch"] = batches
	c.JSON(200, out)
}
