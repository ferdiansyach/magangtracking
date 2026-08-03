"use client";

import React, { useState, useEffect } from "react";
import { Search, X, GraduationCap, Briefcase } from "lucide-react";
import { api } from "@/lib/api";
import type { MajorAnalytics } from "@/types";
import { cn } from "@/lib/utils";

interface UnifiedHeroFilterProps {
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
  const [analytics, setAnalytics] = useState<MajorAnalytics | null>(null);
  const [loadingAnalytics, setLoadingAnalytics] = useState(false);

  const activeProdi = search.trim() || "Semua Jurusan";

  // Sync search input change to prodi analytics if matching major (with 250ms debounce)
  useEffect(() => {
    const timer = setTimeout(() => {
      setLoadingAnalytics(true);
      api
        .dashboardAnalytics(activeProdi)
        .then((res) => {
          setAnalytics(res.major_analytics);
        })
        .catch(() => null)
        .finally(() => setLoadingAnalytics(false));
    }, 250);

    return () => clearTimeout(timer);
  }, [activeProdi]);

  const handleSelectMajorPill = (major: string) => {
    const nextVal = major === "Semua Jurusan" ? "" : major;
    onSearchChange(nextVal);
  };

  const filterPills = [
    { id: "pemerintah", label: "🏛️ Instansi Pemerintah" },
    { id: "swasta", label: "🏢 Swasta" },
    { id: "high_prob", label: "🔥 Peluang Lolos Tinggi" },
  ];

  const hasActiveFilter =
    search || selectedFilter || selectedProvinsi || selectedLocation;

  // Probability Badge Color Helper
  const getProbabilityBadge = (pct: number) => {
    if (pct >= 0.2) {
      return { text: "Tinggi", bg: "bg-emerald-500/10 text-emerald-400 border-emerald-500/30" };
    } else if (pct >= 0.1) {
      return { text: "Sedang", bg: "bg-amber-500/10 text-amber-400 border-amber-500/30" };
    }
    return { text: "Ketat", bg: "bg-rose-500/10 text-rose-400 border-rose-500/30" };
  };

  return (
    <div className="rounded-2xl border border-slate-800/80 bg-slate-900/90 p-5 shadow-xl space-y-4">
      {/* 1. Header Title & Subtitle */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800/80 pb-3">
        <div>
          <h2 className="text-lg font-black text-slate-100 flex items-center gap-2 tracking-tight">
            <GraduationCap className="w-5 h-5 text-indigo-400" />
            Eksplorasi Lowongan Magang Resmi Kemnaker
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Filter real-time lowongan, kuota, pendaftar, dan tingkat persaingan 7.201 posisi magang resmi
          </p>
        </div>
      </div>

      {/* 2. Single Unified Command Search Input */}
      <div className="relative flex items-center">
        <Search className="absolute left-4 w-4 h-4 text-slate-400 pointer-events-none" />
        <input
          type="text"
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Cari lowongan, posisi, perusahaan, jurusan, atau lokasi... (Ketik atau tekan ⌘K)"
          className="w-full pl-11 pr-24 py-3 bg-slate-950/80 border border-slate-800 rounded-xl text-xs sm:text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-indigo-500/80 transition-all shadow-inner"
        />
        <div className="absolute right-3 flex items-center gap-2">
          {search && (
            <button
              onClick={() => onSearchChange("")}
              className="text-slate-400 hover:text-slate-200 text-xs font-semibold p-1"
              title="Clear search"
            >
              <X className="w-4 h-4" />
            </button>
          )}
          <kbd className="hidden sm:inline-block px-2 py-1 text-[10px] font-semibold text-slate-400 bg-slate-800 border border-slate-700 rounded shadow-sm">
            ⌘K
          </kbd>
        </div>
      </div>

      {/* 3. Popular Majors Filter Row */}
      <div className="flex flex-wrap items-center gap-2 pt-0.5">
        <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 shrink-0 mr-1">
          POPULER:
        </span>
        {POPULAR_MAJORS.map((major) => {
          const isActive =
            (major === "Semua Jurusan" && !search) ||
            search.toLowerCase().includes(major.toLowerCase()) ||
            activeProdi.toLowerCase() === major.toLowerCase();
          return (
            <button
              key={major}
              type="button"
              onClick={() => handleSelectMajorPill(major)}
              className={cn(
                "px-3 py-1 rounded-full text-xs font-semibold shrink-0 transition-all duration-200 border cursor-pointer select-none",
                isActive
                  ? "bg-indigo-600 text-white border-indigo-400 shadow-md shadow-indigo-500/25 scale-[1.02]"
                  : "bg-slate-950/60 text-slate-300 border-slate-800 hover:border-indigo-500/50 hover:bg-slate-800/60"
              )}
            >
              {major}
            </button>
          );
        })}
      </div>

      {/* 4. Secondary Filter Options Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-800/80">
        <div className="flex flex-wrap items-center gap-2">
          {filterPills.map((pill) => {
            const isActive = selectedFilter === pill.id;
            return (
              <button
                key={pill.id}
                type="button"
                onClick={() => onSelectFilter(isActive ? "" : pill.id)}
                className={cn(
                  "px-3 py-1 rounded-lg text-xs font-semibold transition-all border cursor-pointer",
                  isActive
                    ? "bg-indigo-600 text-white border-indigo-400 shadow-md shadow-indigo-500/20"
                    : "bg-slate-950/60 text-slate-300 border-slate-800 hover:bg-slate-800/60"
                )}
              >
                {pill.label}
              </button>
            );
          })}

          {/* Provinsi Dropdown */}
          {provinsiOptions.length > 0 && (
            <select
              value={selectedProvinsi}
              onChange={(e) => onSelectProvinsi(e.target.value)}
              className="px-3 py-1 rounded-lg text-xs font-semibold bg-slate-950/60 text-slate-300 border border-slate-800 hover:border-slate-700 focus:outline-none cursor-pointer"
            >
              <option value="">🗺️ Semua Provinsi</option>
              {provinsiOptions.map((prov) => (
                <option key={prov} value={prov}>
                  {prov}
                </option>
              ))}
            </select>
          )}

          {/* Kota Dropdown */}
          {locationOptions.length > 0 && (
            <select
              value={selectedLocation}
              onChange={(e) => onSelectLocation(e.target.value)}
              className="px-3 py-1 rounded-lg text-xs font-semibold bg-slate-950/60 text-slate-300 border border-slate-800 hover:border-slate-700 focus:outline-none cursor-pointer"
            >
              <option value="">📍 Semua Kota / Kab</option>
              {locationOptions.map((loc) => (
                <option key={loc} value={loc}>
                  {loc}
                </option>
              ))}
            </select>
          )}
        </div>

        {hasActiveFilter && (
          <button
            type="button"
            onClick={onReset}
            className="text-xs text-rose-400 hover:text-rose-300 font-semibold px-2 py-1 transition-colors flex items-center gap-1 cursor-pointer"
          >
            ✕ Reset Filter
          </button>
        )}
      </div>

      {/* 5. Compact Major Stats Summary Bar (Bottom Inline Row) */}
      <div className="pt-2 border-t border-slate-800/60">
        {loadingAnalytics ? (
          <div className="h-6 bg-slate-800/40 rounded-lg animate-pulse" />
        ) : analytics ? (
          <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-950/80 px-4 py-2.5 rounded-xl border border-slate-800/80">
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-indigo-400 flex items-center gap-1">
                <Briefcase className="w-3.5 h-3.5" />
                Statistik Jurusan ({activeProdi}):
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-4 text-xs">
              <div className="flex items-center gap-1.5">
                <span className="text-slate-400 font-medium">Lowongan:</span>
                <strong className="text-slate-100 font-bold">{analytics.total_vacancies.toLocaleString("id-ID")}</strong>
              </div>

              <div className="h-3 w-[1px] bg-slate-800 hidden sm:block" />

              <div className="flex items-center gap-1.5">
                <span className="text-slate-400 font-medium">Total Kuota:</span>
                <strong className="text-slate-100 font-bold">{analytics.total_kuota.toLocaleString("id-ID")}</strong>
              </div>

              <div className="h-3 w-[1px] bg-slate-800 hidden sm:block" />

              <div className="flex items-center gap-1.5">
                <span className="text-slate-400 font-medium">Total Pendaftar:</span>
                <strong className="text-slate-100 font-bold">{analytics.total_pendaftar.toLocaleString("id-ID")}</strong>
              </div>

              <div className="h-3 w-[1px] bg-slate-800 hidden sm:block" />

              <div className="flex items-center gap-1.5">
                <span className="text-slate-400 font-medium">Rata-Rata Peluang:</span>
                <span className={`px-2 py-0.5 rounded-full text-[11px] font-extrabold border ${getProbabilityBadge(analytics.avg_peluang).bg}`}>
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
