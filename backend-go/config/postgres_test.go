package config

import (
	"errors"
	"strings"
	"testing"
)

func TestPostgresProblem(t *testing.T) {
	for _, tc := range []struct{ raw, want string }{
		{"dial timeout: FATAL: (ENOTFOUND) tenant/user postgres.private-id not found (SQLSTATE XX000)", "tenant/user not found"},
		{"FATAL: Tenant or user not found", "tenant/user not found"},
		{"failed to connect: password authentication failed (SQLSTATE 28P01)", "Autentikasi"},
		{"failed to resolve host", "DNS"},
		{"connect timeout", "batas waktu"},
		{"unknown issue", "PostgreSQL gagal"},
	} {
		result := PostgresProblem(errors.New("postgres://private-id:secret@db " + tc.raw))
		if !strings.Contains(result, tc.want) || strings.Contains(result, "private-id") || strings.Contains(result, "secret") {
			t.Fatalf("unsafe or wrong error: %s", result)
		}
	}
	for _, dsn := range []string{"", "postgresql://postgres:[YOUR-PASSWORD]@example.invalid:5432/postgres", "postgresql://postgres:secret@db.example.supabase.co:5432/postgres?sslmode=disable"} {
		if _, err := OpenPostgres(dsn); err == nil {
			t.Fatal("expected invalid configuration to be rejected")
		}
	}
}
