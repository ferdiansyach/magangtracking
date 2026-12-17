package services

import (
	"backend-go/middleware"
	"backend-go/models"
	"gorm.io/gorm"
	"time"
)

// OpenTracker issues a per-device session. Only creation returns the recovery code.
func OpenTracker(db *gorm.DB, create bool, code string) (string, string, error) {
	var account models.TrackerAccount
	token := middleware.NewSecret("usr2_")
	err := db.Transaction(func(tx *gorm.DB) error {
		if create {
			code = middleware.NewSecret("mt_")
			account = models.TrackerAccount{UserID: middleware.NewSecret("trk_"), CodeHash: middleware.Digest(code)}
			if err := tx.Create(&account).Error; err != nil {
				return err
			}
		} else {
			if err := tx.Where("code_hash = ?", middleware.Digest(code)).First(&account).Error; err != nil {
				return err
			}
			code = ""
		}
		now := time.Now()
		if err := tx.Where("expires_at <= ?", now).Delete(&models.UserSessionDB{}).Error; err != nil {
			return err
		}
		return tx.Create(&models.UserSessionDB{Token: middleware.Digest(token), UserID: account.UserID, ExpiresAt: now.Add(30 * 24 * time.Hour)}).Error
	})
	if err != nil {
		return "", "", err
	}
	return token, code, nil
}
