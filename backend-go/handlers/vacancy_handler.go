package handlers

import (
	"net/http"
	"strconv"
	"strings"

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
			"LOWER(COALESCE(posisi, '')) LIKE LOWER(?) OR LOWER(COALESCE(nama_perusahaan, '')) LIKE LOWER(?) OR LOWER(COALESCE(deskripsi_posisi, '')) LIKE LOWER(?) OR LOWER(COALESCE(program_studi, '')) LIKE LOWER(?)",
			s, s, s, s,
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
		query = query.Where("LOWER(COALESCE(batch, 'Batch 1 2026')) = LOWER(?)", batch)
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
	limit, _ := strconv.Atoi(c.DefaultQuery("limit", "20"))
	search := c.Query("search")
	location := c.Query("location")
	provinsi := c.Query("provinsi")
	batch := c.Query("batch")
	prodi := c.Query("prodi")
	minProbStr := c.Query("min_probability")
	isPemerintahStr := c.Query("is_pemerintah")
	sortBy := c.Query("sort_by")

	if page < 1 {
		page = 1
	}
	if limit < 1 || limit > 100 {
		limit = 20
	}

	offset := (page - 1) * limit

	var total int64
	buildVacancyQuery(db, search, location, prodi, minProbStr, isPemerintahStr, provinsi, batch).Count(&total)

	orderClause := "id DESC"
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
	buildVacancyQuery(db, search, location, prodi, minProbStr, isPemerintahStr, provinsi, batch).Order(orderClause).Offset(offset).Limit(limit).Find(&items)

	totalPages := 1
	if total > 0 {
		totalPages = int((total + int64(limit) - 1) / int64(limit))
	}

	c.JSON(http.StatusOK, dto.VacancyListResponse{
		Items:      items,
		Total:      total,
		Page:       page,
		PerPage:    limit,
		TotalPages: totalPages,
	})
}

func GetVacancyByID(c *gin.Context) {
	db := config.DB
	id := c.Param("id")

	var vacancy models.Vacancy
	if err := db.Table("vacancies").First(&vacancy, id).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"detail": "Lowongan tidak ditemukan"})
		return
	}

	c.JSON(http.StatusOK, vacancy)
}
