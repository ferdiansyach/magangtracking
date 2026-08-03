package handlers

import (
	"net/http"

	"backend-go/config"
	"backend-go/models"

	"github.com/gin-gonic/gin"
)

func GetScrapeConfig(c *gin.Context) {
	db := config.DB
	configs := make([]models.ScrapeConfig, 0)
	db.Find(&configs)

	if len(configs) == 0 {
		defaultCfg := models.ScrapeConfig{
			KodeProvinsi: "ALL",
			NamaProvinsi: "Semua Provinsi (Nasional)",
			IsActive:     true,
			DelaySeconds: 1.5,
			MaxPages:     50,
			ItemsPerPage: 20,
		}
		db.Create(&defaultCfg)
		configs = append(configs, defaultCfg)
	}

	c.JSON(http.StatusOK, configs)
}

func UpdateScrapeConfig(c *gin.Context) {
	db := config.DB
	var cfg models.ScrapeConfig

	if err := db.First(&cfg).Error; err != nil {
		cfg = models.ScrapeConfig{
			IsActive:     true,
			DelaySeconds: 1.5,
			MaxPages:     50,
			ItemsPerPage: 20,
		}
		db.Create(&cfg)
	}

	if err := c.ShouldBindJSON(&cfg); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"detail": err.Error()})
		return
	}

	db.Save(&cfg)
	c.JSON(http.StatusOK, cfg)
}

func GetScrapeLogs(c *gin.Context) {
	db := config.DB
	logs := make([]models.ScrapeLog, 0)
	db.Order("id DESC").Limit(20).Find(&logs)
	c.JSON(http.StatusOK, logs)
}
