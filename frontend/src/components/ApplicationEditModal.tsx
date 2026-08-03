import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Application, ApplicationStatus } from "@/types";
import { cleanText } from "@/lib/api";

interface ApplicationEditModalProps {
  application: Application | null;
  onClose: () => void;
  onSave: (appId: number, status: ApplicationStatus, notes: string) => Promise<void>;
  onDelete?: (appId: number) => Promise<void>;
}

export const ApplicationEditModal: React.FC<ApplicationEditModalProps> = ({
  application,
  onClose,
  onSave,
  onDelete,
}) => {
  const [mounted, setMounted] = useState(false);
  const [status, setStatus] = useState<ApplicationStatus>("BELUM_MELAMAR");
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setMounted(true);
    if (application) {
      setStatus(application.status);
      setNotes(application.catatan_pribadi || "");
    }
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [application, onClose]);

  if (!mounted || !application) return null;

  const handleSave = async () => {
    setLoading(true);
    try {
      await onSave(application.id, status, notes);
      onClose();
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!onDelete || !confirm("Apakah Anda yakin ingin menghapus lamaran ini?")) return;
    setLoading(true);
    try {
      await onDelete(application.id);
      onClose();
    } finally {
      setLoading(false);
    }
  };

  const statusOptions: { label: string; value: ApplicationStatus; icon: string }[] = [
    { label: "Belum Melamar", value: "BELUM_MELAMAR", icon: "⏳" },
    { label: "Terkirim", value: "TERKIRIM", icon: "📤" },
    { label: "Shortlist", value: "SHORTLIST", icon: "⭐" },
    { label: "Ditolak HR", value: "DITOLAK", icon: "🚫" },
    { label: "Dibatalkan User", value: "DIBATALKAN", icon: "✕" },
  ];

  return createPortal(
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center p-4 sm:p-6 bg-black/75 backdrop-blur-md animate-fade-in"
      onClick={onClose}
    >
      <div
        className="glass-panel w-full max-w-lg shadow-2xl rounded-2xl border border-[var(--color-border)] overflow-hidden bg-[#0d131f] text-slate-100 animate-scale-up"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-5 border-b border-[var(--color-border-subtle)] flex items-start justify-between gap-4 bg-[var(--color-surface-hover)]">
          <div>
            <span className="inline-block px-2.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-blue-500/10 text-blue-400 border border-blue-500/20 mb-1">
              Edit Status Lamaran
            </span>
            <h2 className="text-lg font-bold text-[var(--color-text-primary)] leading-snug">
              {cleanText(application.vacancy?.posisi) || "Posisi Magang"}
            </h2>
            <p className="text-xs text-[var(--color-text-secondary)] mt-0.5">
              {cleanText(application.vacancy?.nama_perusahaan) || "Perusahaan"}
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-[var(--color-text-muted)] hover:text-white hover:bg-[var(--color-surface)] transition-colors"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        {/* Content Body */}
        <div className="p-5 space-y-5 text-xs">
          {/* Status Selection Buttons */}
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-[var(--color-text-muted)] mb-2.5">
              Pilih Status Lamaran Saya
            </label>
            <div className="grid grid-cols-2 gap-2">
              {statusOptions.map((opt) => {
                const isSelected = status === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setStatus(opt.value)}
                    className={`p-3 rounded-xl border text-left transition-all flex items-center gap-2.5 ${
                      isSelected
                        ? "bg-blue-500/15 border-blue-500/50 text-blue-400 font-semibold shadow-lg shadow-blue-500/10"
                        : "bg-[var(--color-surface)] border-[var(--color-border-subtle)] text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-hover)]"
                    }`}
                  >
                    <span className="text-base">{opt.icon}</span>
                    <span>{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Personal Notes */}
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-[var(--color-text-muted)] mb-2">
              Catatan Pribadi
            </label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={3}
              placeholder="Contoh: Sudah submit form batch 1 tanggal 17 Juli 2026..."
              className="w-full p-3 rounded-xl bg-[var(--color-surface)] border border-[var(--color-border-subtle)] text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-blue-500/50 transition-colors"
            />
          </div>
        </div>

        {/* Action Footer */}
        <div className="p-4 sm:p-5 border-t border-[var(--color-border-subtle)] bg-[var(--color-surface-hover)] flex items-center justify-between gap-3">
          <div>
            {onDelete && (
              <button
                type="button"
                onClick={handleDelete}
                disabled={loading}
                className="text-rose-400 hover:text-rose-300 text-xs font-semibold px-2 py-1 transition-colors"
              >
                Hapus Lamaran
              </button>
            )}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="btn-secondary px-3 py-2 text-xs font-semibold"
            >
              Batal
            </button>
            <button
              type="button"
              onClick={handleSave}
              disabled={loading}
              className="btn-primary px-4 py-2 text-xs font-semibold bg-blue-600 hover:bg-blue-500 text-white shadow-lg shadow-blue-500/20"
            >
              {loading ? "Menyimpan..." : "Simpan Perubahan"}
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
};
