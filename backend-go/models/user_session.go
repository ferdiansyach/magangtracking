package models

import "time"

// UserSessionDB represents a persisted user session in the database
type UserSessionDB struct {
	Token     string    `gorm:"primaryKey;type:varchar(64)" json:"-"`
	UserID    string    `gorm:"index;type:varchar(128);not null" json:"user_id"`
	ExpiresAt time.Time `gorm:"index;not null" json:"expires_at"`
	CreatedAt time.Time `json:"created_at"`
	UpdatedAt time.Time `json:"updated_at"`
}

// AdminSessionDB represents a persisted super admin session in the database
type AdminSessionDB struct {
	Token     string    `gorm:"primaryKey;type:varchar(64)" json:"-"`
	ExpiresAt time.Time `gorm:"index;not null" json:"expires_at"`
	CreatedAt time.Time `json:"created_at"`
	UpdatedAt time.Time `json:"updated_at"`
}

// TrackerAccount keeps the recovery secret separate from device sessions.
type TrackerAccount struct {
	UserID    string    `gorm:"primaryKey;type:varchar(64)" json:"-"`
	CodeHash  string    `gorm:"uniqueIndex;type:varchar(64);not null" json:"-"`
	CreatedAt time.Time `json:"created_at"`
}
