import React, { useState } from "react";
import Link from "next/link";
import { Dialog } from "./Dialog";
import { ObservationDate } from "./CatalogStatus";
import { VacancyHistory } from "./VacancyHistory";
import { Vacancy } from "@/types";
import { api, ApiError, getKemnakerOfficialUrl, cleanText } from "@/lib/api";
import { formatTitle, formatLocation } from "@/lib/utils";
import { PeluangBadge } from "@/components/StatusBadge";
import { MapPin, X, ExternalLink, Bookmark } from "lucide-react";

interface VacancyDetailModalProps {
  vacancy: Vacancy;
  onClose: () => void;
}

export const VacancyDetailModal: React.FC<VacancyDetailModalProps> = ({ vacancy, onClose }) => {
  const [state, setState] = useState<"idle" | "saving" | "saved" | "login">("idle");
  const [error, setError] = useState("");
  async function track() {
    setState("saving");
    setError("");
    try {
      await api.createApplication(vacancy.id);
      setState("saved");
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) setState("login");
      else if (e instanceof ApiError && e.status === 409) setState("saved");
      else {
        setState("idle");
        setError(e instanceof Error ? e.message : "Gagal menyimpan lowongan.");
      }
    }
  }

  // Process & clean description and extract location string if present
  let descriptionClean = cleanText(vacancy.deskripsi_posisi);
  let extractedLocation = "";

  const lokasiMatch = descriptionClean.match(/\.?\s*Lokasi:\s*([^.\n]+)\.?$/i);
  if (lokasiMatch) {
    extractedLocation = lokasiMatch[1].trim();
    descriptionClean = descriptionClean.replace(/\.?\s*Lokasi:\s*([^.\n]+)\.?$/i, "").trim();
  }

  const locationText = extractedLocation || cleanText(vacancy.nama_kabupaten) || "Indonesia";

  return (
    <Dialog titleId="vacancy-modal-title" onClose={onClose} busy={state === "saving"} className="max-w-2xl">
        {/* Header */}
        <div className="p-5 sm:p-6 border-b border-slate-800/80 flex items-start justify-between gap-4 bg-slate-950/60">
          <div>
            <span className="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-indigo-500/10 text-indigo-300 border border-indigo-500/25 mb-2 font-mono">
              {vacancy.batch || "Batch belum diketahui"}
            </span>
            <h2 id="vacancy-modal-title" className="text-xl sm:text-2xl font-extrabold text-slate-100 leading-snug font-heading tracking-tight">
              {formatTitle(vacancy.posisi)}
            </h2>
            <p className="text-xs sm:text-sm text-slate-400 mt-1 font-semibold">
              {cleanText(vacancy.nama_perusahaan)} • {formatLocation(locationText)}
            </p>
          </div>
          <button
            aria-label="Tutup detail" disabled={state === "saving"} onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800/80 transition-colors active:scale-95 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-6 flex-1 text-sm custom-scrollbar">
          {/* Key Metrics Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 p-4 rounded-xl bg-slate-950/80 border border-slate-800/80 text-center items-center">
            <div>
              <span className="block text-[11px] text-slate-400 uppercase tracking-wider font-extrabold font-heading">Kuota</span>
              <span className="text-xl font-black text-slate-100 font-mono tabular-nums">{vacancy.kuota}</span>
            </div>
            <div>
              <span className="block text-[11px] text-slate-400 uppercase tracking-wider font-extrabold font-heading">Pelamar</span>
              <span className="text-xl font-black text-slate-100 font-mono tabular-nums">{vacancy.jumlah_pendaftar}</span>
            </div>
            <div className="col-span-2 sm:col-span-1 flex flex-col items-center">
              <span className="block text-[11px] text-slate-400 uppercase tracking-wider font-extrabold font-heading mb-1">Peluang Lolos</span>
              <PeluangBadge value={vacancy.peluang_lolos} size="sm" />
            </div>
          </div>

          <div className="space-y-2 text-xs text-slate-300">
            <p>
              {vacancy.source === "explorer" && "Arsip MagangHub Explorer · "}
              {vacancy.source === "maghubtracker" && (
                <><a className="underline" href="https://maghubtracker.algazcompany.com/" target="_blank" rel="noopener noreferrer">Arsip Maganghub Tracker</a> · </>
              )}
              {vacancy.source === "raihly" && (
                <><a className="underline" href="https://magangtracker.raihly.com/arsip/batch-2" target="_blank" rel="noopener noreferrer">Arsip Raihly</a> · </>
              )}
              <ObservationDate value={vacancy.scraped_at} />
            </p>
            {vacancy.source === "maghubtracker" && (
              <p>Arsip ini mencakup sebagian lowongan. Jumlah pelamar di beberapa posisi berasal dari pembaruan sebelumnya.</p>
            )}
            <VacancyHistory key={vacancy.id} id={vacancy.id} />
          </div>

          {/* Description */}
          {descriptionClean && (
            <div>
              <h4 className="text-xs font-black uppercase tracking-wider text-slate-400 mb-2 font-heading">
                Deskripsi Lowongan
              </h4>
              <div className="text-slate-300 leading-relaxed whitespace-pre-line bg-slate-950/80 p-4 rounded-xl border border-slate-800/80">
                {descriptionClean}
              </div>
            </div>
          )}

          {/* Dedicated Location Card */}
          <div>
            <h4 className="text-xs font-black uppercase tracking-wider text-slate-400 mb-2 font-heading">
              Lokasi Penempatan
            </h4>
            <div className="rounded-xl border border-slate-800/80 bg-gradient-to-r from-slate-950/90 via-slate-900/60 to-indigo-950/30 p-4 flex items-center justify-between gap-4 shadow-sm">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-indigo-500/10 border border-indigo-500/25 flex items-center justify-center text-indigo-400 shrink-0">
                  <MapPin className="w-5 h-5" />
                </div>
                <div>
                  <span className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-400">
                    Wilayah / Kota
                  </span>
                  <span className="text-sm font-bold text-slate-100">
                    {locationText}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Prodi Requirements */}
          {vacancy.program_studi && (
            <div>
              <h4 className="text-xs font-black uppercase tracking-wider text-slate-400 mb-2 font-heading">
                Kualifikasi Program Studi
              </h4>
              <div className="flex flex-wrap gap-1.5">
                {vacancy.program_studi.split(",").map((p, idx) => (
                  <span
                    key={idx}
                    className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-950/80 text-slate-300 border border-slate-800/80"
                  >
                    {p.trim()}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="space-y-3 border-t border-slate-800 p-5">
          <p className="text-xs leading-relaxed text-slate-400">
            Rasio kuota terhadap jumlah pendaftar ditambah satu hanya perkiraan. Periksa masa pendaftaran di MagangHub.
          </p>
          {error && <p role="alert" className="text-sm text-rose-300">{error}</p>}
          <div className="flex flex-wrap items-center justify-between gap-3">
            {state === "login" ? <Link href="/settings" className="text-sm text-indigo-300 underline">Masuk untuk melacak lamaran</Link>
              : state === "saved" ? <Link href="/applications" className="text-sm text-emerald-300 underline">Tersimpan · Lihat lamaran</Link>
              : <button className="btn-secondary inline-flex items-center gap-2" disabled={state === "saving"} onClick={track}>
                  <Bookmark size={16} /> {state === "saving" ? "Menyimpan…" : "Lacak lamaran"}
                </button>}
            <a href={getKemnakerOfficialUrl(vacancy)} target="_blank" rel="noopener noreferrer" className="btn-primary inline-flex items-center gap-2">
              Buka di MagangHub <ExternalLink size={16} />
            </a>
          </div>
        </div>
    </Dialog>
  );
};
