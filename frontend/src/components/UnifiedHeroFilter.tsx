"use client";

import React, { useEffect } from "react";
import { Search, X, GraduationCap, Briefcase, Filter } from "lucide-react";
import type { MajorAnalytics } from "@/types";
import { cn, getPeluangBadgeInfo } from "@/lib/utils";

interface UnifiedHeroFilterProps {
  analytics: MajorAnalytics | null;
  extraFilters: boolean;
  search: string;
  onSearchChange: (value: string) => void;
  selectedFilter: string;
  onSelectFilter: (filter: string) => void;
  selectedProvinsi: string;
  onSelectProvinsi: (prov: string) => void;
  selectedLocation: string;
  onSelectLocation: (loc: string) => void;
  onReset: () => void;
  provinsiOptions?: string[];
  locationOptions?: string[];
}

const POPULAR_MAJORS = [
  "Semua Jurusan",
  "Sistem Informasi",
  "Teknik Informatika",
  "Manajemen",
  "Desain Grafis",
  "Akuntansi",
  "Ilmu Komunikasi",
  "Teknik Elektro",
];

export const UnifiedHeroFilter: React.FC<UnifiedHeroFilterProps> = ({
  search,
  analytics,
  extraFilters,
  onSearchChange,
  selectedFilter,
  onSelectFilter,
  selectedProvinsi,
  onSelectProvinsi,
  selectedLocation,
  onSelectLocation,
  onReset,
  provinsiOptions = [],
  locationOptions = [],
}) => {
  const activeProdi = search.trim() || "Semua Jurusan";

  const handleSelectMajorPill = (major: string) => {
    const nextVal = major === "Semua Jurusan" ? "" : major;
    onSearchChange(nextVal);
  };

  const filterPills = [
    { id: "pemerintah", label: "Instansi Pemerintah" },
    { id: "swasta", label: "Swasta" },
    { id: "high_prob", label: "Peluang tinggi (≥70%)" },
  ];

  const hasActiveFilter =
    search || selectedFilter || selectedProvinsi || selectedLocation || extraFilters;

  // Probability Badge Color Helper
  const getProbabilityBadge = (pct: number) => {
    const info = getPeluangBadgeInfo(pct);
    return { text: info.label.split(" ")[0], bg: info.colorClass };
  };

  const inputRef = React.useRef<HTMLInputElement>(null);

  // Global Keyboard Shortcuts: '/' or 'Cmd+K / Ctrl+K' to focus search input
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const isCmdK = (e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k";
      const isSlash = e.key === "/" && !["INPUT", "TEXTAREA", "SELECT"].includes((document.activeElement?.tagName || ""));

      if (!document.querySelector("dialog[open]") && (isCmdK || isSlash)) {
        e.preventDefault();
        inputRef.current?.focus();
        inputRef.current?.select();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  return (
    <div className="rounded-2xl border border-slate-800/90 bg-slate-900 p-5 sm:p-6  space-y-5 relative overflow-hidden ">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight">
          <GraduationCap className="size-6 shrink-0 text-indigo-300" /> Cari lowongan magang
        </h1>
        <p className="mt-2 text-sm text-slate-400">Bandingkan kuota dan pendaftar. Periksa ketersediaan terbaru di MagangHub sebelum melamar.</p>
      </div>

      {/* 2. Single Unified Command Search Input */}
      <div className="relative flex items-center group">
        <Search className="absolute left-4 w-4 h-4 text-slate-400 group-focus-within:text-indigo-400 transition-colors pointer-events-none" />
        <input
          ref={inputRef} aria-label="Cari lowongan"
          type="text"
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Posisi, instansi, jurusan, lokasi…"
          className="w-full pl-11 pr-12 py-3.5 bg-slate-950/90 border border-slate-800 rounded-xl text-xs sm:text-sm text-slate-100 placeholder:text-slate-500  focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10 transition-colors shadow-inner font-medium"
        />
        {search && (
          <div className="absolute right-3 flex items-center">
            <button
              onClick={() => onSearchChange("")}
              className="text-slate-400 hover:text-slate-200 text-xs font-semibold p-1 active:scale-95 transition-transform"
              title="Hapus pencarian"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>

      <select
        aria-label="Jurusan populer"
        className="w-full rounded-lg border border-slate-700 bg-slate-950 p-2 text-sm sm:hidden"
        value={POPULAR_MAJORS.includes(activeProdi) ? activeProdi : "Semua Jurusan"}
        onChange={event => handleSelectMajorPill(event.target.value)}
      >
        {POPULAR_MAJORS.map(major => <option key={major}>{major}</option>)}
      </select>
      <div className="hidden sm:flex flex-wrap items-center gap-2 pt-0.5">
        <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 shrink-0 mr-1 flex items-center gap-1">
          <Filter className="w-3 h-3 text-indigo-400" /> Jurusan populer
        </span>
        {POPULAR_MAJORS.map((major) => {
          const isActive =
            (major === "Semua Jurusan" && !search) ||
            activeProdi.toLowerCase() === major.toLowerCase();
          return (
            <button
              key={major} aria-pressed={isActive}
              type="button"
              onClick={() => handleSelectMajorPill(major)}
              className={cn(
                "px-3.5 py-1.5 rounded-full text-xs font-bold shrink-0 transition-colors duration-200 border cursor-pointer select-none active:scale-95",
                isActive
                  ? "bg-indigo-600 text-white border-indigo-400 shadow-md shadow-indigo-500/30 scale-[1.02]"
                  : "bg-slate-950/60 text-slate-300 border-slate-800 hover:border-indigo-500/40 hover:bg-slate-800/60"
              )}
            >
              {major}
            </button>
          );
        })}
      </div>

      {/* 4. Secondary Filter Options Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 pt-3 border-t border-slate-800/80">
        <div className="flex flex-wrap items-center gap-2.5">
          {filterPills.map((pill) => {
            const isActive = selectedFilter === pill.id;
            return (
              <button
                key={pill.id} aria-pressed={isActive}
                type="button"
                onClick={() => onSelectFilter(isActive ? "" : pill.id)}
                className={cn(
                  "px-3.5 py-1.5 rounded-xl text-xs font-bold transition-colors border cursor-pointer active:scale-95",
                  isActive
                    ? "bg-indigo-600 text-white border-indigo-400 shadow-md shadow-indigo-500/20"
                    : "bg-slate-950/70 text-slate-300 border-slate-800 hover:bg-slate-800/70 hover:border-slate-700"
                )}
              >
                {pill.label}
              </button>
            );
          })}

          {/* Provinsi Dropdown */}
          {provinsiOptions.length > 0 && (
            <div className="relative">
              <select
                aria-label="Provinsi" value={selectedProvinsi}
                onChange={(e) => onSelectProvinsi(e.target.value)}
                className="max-w-56 px-3.5 py-1.5 rounded-xl text-xs font-bold bg-slate-950/70 text-slate-300 border border-slate-800 hover:border-slate-700  cursor-pointer pr-2 "
              >
                <option value="">Semua Provinsi</option>
                {provinsiOptions.map((prov) => (
                  <option key={prov} value={prov}>
                    {prov}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Kota Dropdown */}
          {locationOptions.length > 0 && (
            <div className="relative">
              <select
                aria-label="Kota atau kabupaten" value={selectedLocation}
                onChange={(e) => onSelectLocation(e.target.value)}
                className="max-w-56 px-3.5 py-1.5 rounded-xl text-xs font-bold bg-slate-950/70 text-slate-300 border border-slate-800 hover:border-slate-700  cursor-pointer pr-2 "
              >
                <option value="">Semua Kota / Kab</option>
                {locationOptions.map((loc) => (
                  <option key={loc} value={loc}>
                    {loc}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {hasActiveFilter && (
          <button
            type="button"
            onClick={onReset}
            className="text-xs text-rose-400 hover:text-rose-300 font-bold px-3 py-1.5 rounded-xl bg-rose-500/10 border border-rose-500/20 transition-colors flex items-center gap-1 cursor-pointer active:scale-95"
          >
            Reset Filter
          </button>
        )}
      </div>

      {/* 5. Compact Major/Search Stats Summary Bar */}
      <div className="hidden sm:block pt-2 border-t border-slate-800/60">
        {analytics ? (
          <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-950/90 px-4 py-3 rounded-xl border border-slate-800/90 shadow-sm">
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-black uppercase tracking-wider text-indigo-400 flex items-center gap-1.5 font-heading">
                <Briefcase className="w-4 h-4 text-indigo-400" />
                Ringkasan hasil
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-4 text-xs font-mono tabular-nums">
              <div className="flex items-center gap-1.5">
                <span className="text-slate-400 font-medium font-sans">Lowongan:</span>
                <strong className="text-slate-100 font-extrabold">{analytics.total_vacancies.toLocaleString("id-ID")}</strong>
              </div>

              <div className="h-3.5 w-[1px] bg-slate-800 hidden sm:block" />

              <div className="flex items-center gap-1.5">
                <span className="text-slate-400 font-medium font-sans">Total Kuota:</span>
                <strong className="text-slate-100 font-extrabold">{analytics.total_kuota.toLocaleString("id-ID")}</strong>
              </div>

              <div className="h-3.5 w-[1px] bg-slate-800 hidden sm:block" />

              <div className="flex items-center gap-1.5">
                <span className="text-slate-400 font-medium font-sans">Total Pendaftar:</span>
                <strong className="text-slate-100 font-extrabold">{analytics.total_pendaftar.toLocaleString("id-ID")}</strong>
              </div>

              <div className="h-3.5 w-[1px] bg-slate-800 hidden sm:block" />

              <div className="flex items-center gap-1.5">
                <span className="text-slate-400 font-medium font-sans">Rata-Rata Peluang:</span>
                <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-black border ${getProbabilityBadge(analytics.avg_peluang).bg}`}>
                  {(analytics.avg_peluang * 100).toFixed(1)}% ({getProbabilityBadge(analytics.avg_peluang).text})
                </span>
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
};
