import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Vacancy } from "@/types";
import { getKemnakerOfficialUrl, getKemnakerSearchUrl, cleanText } from "@/lib/api";

interface VacancyDetailModalProps {
  vacancy: Vacancy | null;
  onClose: () => void;
}

export const VacancyDetailModal: React.FC<VacancyDetailModalProps> = ({ vacancy, onClose }) => {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  if (!mounted || !vacancy) return null;

  // Process & clean description and extract location string if present
  let descriptionClean = cleanText(vacancy.deskripsi_posisi);
  let extractedLocation = "";

  const lokasiMatch = descriptionClean.match(/\.?\s*Lokasi:\s*([^.\n]+)\.?$/i);
  if (lokasiMatch) {
    extractedLocation = lokasiMatch[1].trim();
    descriptionClean = descriptionClean.replace(/\.?\s*Lokasi:\s*([^.\n]+)\.?$/i, "").trim();
  }

  const locationText = extractedLocation || cleanText(vacancy.nama_kabupaten) || "Indonesia";

  return createPortal(
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center p-4 sm:p-6 md:p-8 bg-black/75 backdrop-blur-md animate-fade-in"
      onClick={onClose}
    >
      <div
        className="glass-panel w-full max-w-2xl max-h-[85vh] flex flex-col shadow-2xl rounded-2xl border border-slate-800 overflow-hidden bg-[#0d131f] text-slate-100 animate-scale-up"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-5 sm:p-6 border-b border-slate-800/80 flex items-start justify-between gap-4 bg-slate-900/60">
          <div>
            <span className="inline-block px-2.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 mb-2">
              {vacancy.batch || "Batch 1 · 2026"}
            </span>
            <h2 className="text-xl font-bold text-slate-100 leading-snug">
              {cleanText(vacancy.posisi)}
            </h2>
            <p className="text-sm text-slate-400 mt-0.5 font-medium">
              {cleanText(vacancy.nama_perusahaan)}
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        {/* Content Body */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-6 flex-1 text-sm custom-scrollbar">
          {/* Key Metrics Grid */}
          <div className="grid grid-cols-3 gap-3 p-4 rounded-xl bg-slate-900/80 border border-slate-800 text-center">
            <div>
              <span className="block text-[11px] text-slate-400 uppercase tracking-wider font-semibold">Kuota</span>
              <span className="text-lg font-bold text-slate-100">{vacancy.kuota}</span>
            </div>
            <div>
              <span className="block text-[11px] text-slate-400 uppercase tracking-wider font-semibold">Pelamar</span>
              <span className="text-lg font-bold text-slate-100">{vacancy.jumlah_pendaftar}</span>
            </div>
            <div>
              <span className="block text-[11px] text-slate-400 uppercase tracking-wider font-semibold">Peluang</span>
              <span className="text-lg font-bold text-emerald-400">
                {(vacancy.peluang_lolos * 100).toFixed(0)}%
              </span>
            </div>
          </div>

          {/* Description */}
          {descriptionClean && (
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                Deskripsi Lowongan
              </h4>
              <div className="text-slate-300 leading-relaxed whitespace-pre-line bg-slate-900/80 p-4 rounded-xl border border-slate-800/80">
                {descriptionClean}
              </div>
            </div>
          )}

          {/* Dedicated Location Card */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
              Lokasi Penempatan
            </h4>
            <div className="rounded-xl border border-slate-800/80 bg-gradient-to-r from-slate-900/90 via-slate-900/50 to-indigo-950/30 p-4 flex items-center justify-between gap-4 shadow-sm">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400 shrink-0">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                  </svg>
                </div>
                <div>
                  <span className="block text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    Wilayah / Kota
                  </span>
                  <span className="text-sm font-semibold text-slate-100">
                    {locationText}
                  </span>
                </div>
              </div>
              <span className="px-3 py-1 rounded-full text-xs font-semibold bg-indigo-500/15 text-indigo-300 border border-indigo-500/30 shrink-0">
                📍 Work Location
              </span>
            </div>
          </div>

          {/* Prodi Requirements */}
          {vacancy.program_studi && (
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                Kualifikasi Program Studi
              </h4>
              <div className="flex flex-wrap gap-1.5">
                {vacancy.program_studi.split(",").map((p, idx) => (
                  <span
                    key={idx}
                    className="px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-900/80 text-slate-300 border border-slate-800"
                  >
                    {p.trim()}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Action Footer */}
        <div className="p-4 sm:p-5 border-t border-slate-800/80 bg-slate-900/60 flex items-center justify-between gap-2 flex-wrap">
          <button
            onClick={onClose}
            className="btn-secondary px-4 py-2 text-xs font-semibold"
          >
            Tutup
          </button>

          <div className="flex items-center gap-2">
            <a
              href={getKemnakerSearchUrl(vacancy)}
              target="_blank"
              rel="noopener noreferrer"
              className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 transition-all flex items-center gap-1.5"
              title="Jika lowongan spesifik diarsip/ditutup, gunakan pencarian kata kunci di Kemnaker"
            >
              🔍 Cari di Kemnaker
            </a>

            <a
              href={getKemnakerOfficialUrl(vacancy)}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-primary px-4 py-2 text-xs font-semibold flex items-center gap-2 bg-blue-600 hover:bg-blue-500 text-white shadow-lg shadow-blue-500/20"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
                <polyline points="15 3 21 3 21 9" />
                <line x1="10" y1="14" x2="21" y2="3" />
              </svg>
              Buka Lowongan Resmi ↗
            </a>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
};
