package config

import (
	"errors"
	"net/url"
	"strings"
	"time"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/stdlib"
	"gorm.io/driver/postgres"
	"gorm.io/gorm"
	"gorm.io/gorm/logger"
)

var errInvalidDSN = errors.New("Periksa format SUPABASE_DB_URL dan pengodean karakter khusus pada sandi.")
var errMissingSSL = errors.New("Gunakan SSL untuk koneksi Supabase.")

// OpenPostgres is shared by the server and the read-only diagnostic command.
// The transaction pooler cannot keep prepared statements across requests.
func OpenPostgres(dsn string) (*gorm.DB, error) {
	if strings.TrimSpace(dsn) == "" || strings.Contains(dsn, "[YOUR-") {
		return nil, errInvalidDSN
	}
	cfg, err := pgx.ParseConfig(dsn)
	if err != nil {
		return nil, errInvalidDSN
	}
	if strings.HasSuffix(cfg.Host, ".supabase.com") || strings.HasSuffix(cfg.Host, ".supabase.co") {
		if cfg.TLSConfig == nil {
			return nil, errMissingSSL
		}
		cfg.Fallbacks = nil
		if u, parseErr := url.Parse(dsn); parseErr == nil && u.Fragment != "" {
			return nil, errInvalidDSN
		}
	}
	cfg.DefaultQueryExecMode = pgx.QueryExecModeSimpleProtocol
	if cfg.ConnectTimeout == 0 {
		cfg.ConnectTimeout = 15 * time.Second
	}
	pool := stdlib.OpenDB(*cfg)
	pool.SetMaxOpenConns(5)
	pool.SetMaxIdleConns(2)
	pool.SetConnMaxIdleTime(5 * time.Minute)
	pool.SetConnMaxLifetime(30 * time.Minute)
	db, err := gorm.Open(postgres.New(postgres.Config{Conn: pool, PreferSimpleProtocol: true}), &gorm.Config{
		SkipDefaultTransaction: true, Logger: logger.Default.LogMode(logger.Silent),
	})
	if err != nil {
		pool.Close()
		return nil, err
	}
	return db, nil
}

// Never print the raw driver error, which can contain the DSN, host or username.
func PostgresProblem(err error) string {
	msg := strings.ToLower(err.Error())
	switch {
	case errors.Is(err, errInvalidDSN):
		return errInvalidDSN.Error()
	case errors.Is(err, errMissingSSL):
		return errMissingSSL.Error()
	case strings.Contains(msg, "tenant/user") && strings.Contains(msg, "not found"), strings.Contains(msg, "tenant or user not found"):
		return "Pooler Supabase tidak mengenali proyek atau pengguna (tenant/user not found). Periksa status proyek, lalu salin ulang URI pooler dari Dashboard > Connect ke SUPABASE_DB_URL."
	case strings.Contains(msg, "password authentication failed"), strings.Contains(msg, "sqlstate 28p01"):
		return "Autentikasi PostgreSQL gagal. Periksa sandi database dan pengodean karakter khusus di URI."
	case strings.Contains(msg, "no such host"), strings.Contains(msg, "failed to resolve host"):
		return "Host database tidak ditemukan. Periksa nama host dan DNS."
	case strings.Contains(msg, "tls"), strings.Contains(msg, "certificate"):
		return "Koneksi TLS database gagal. Periksa pengaturan SSL dan sertifikat."
	case strings.Contains(msg, "timeout"), strings.Contains(msg, "deadline exceeded"):
		return "Koneksi database melewati batas waktu. Periksa jaringan dan status proyek."
	case strings.Contains(msg, "connection refused"), strings.Contains(msg, "actively refused"):
		return "Koneksi database ditolak. Periksa host, port, dan status server."
	}
	return "Koneksi atau pemeriksaan PostgreSQL gagal. Periksa status proyek dan log database."
}
