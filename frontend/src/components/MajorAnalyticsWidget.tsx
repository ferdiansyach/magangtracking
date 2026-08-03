"use client";

import { useState, useEffect } from "react";
import { GraduationCap, Layers, Users, TrendingUp, Briefcase, Search, X } from "lucide-react";
import { api } from "@/lib/api";
import type { MajorAnalytics } from "@/types";
import { cn } from "@/lib/utils";

const DEFAULT_POPULAR = [
  "Semua Jurusan",
  "Sistem Informasi",
  "Teknik Informatika",
  "Manajemen",
  "Desain Grafis",
  "Akuntansi",
  "Ilmu Komunikasi",
  "Teknik Elektro",
];

export function MajorAnalyticsWidget({
  onSelectMajor,
}: {
  onSelectMajor?: (major: string) => void;
}) {
  const [popularList, setPopularList] = useState<string[]>(DEFAULT_POPULAR);
  const [selectedProdi, setSelectedProdi] = useState<string>(() => {
    if (typeof window !== "undefined") {
      return localStorage.getItem("maganghub_selected_major") || "Semua Jurusan";
    }
    return "Semua Jurusan";
  });
  const [searchInput, setSearchInput] = useState<string>(selectedProdi);
  const [data, setData] = useState<MajorAnalytics | null>(null);
  const [loading, setLoading] = useState(false);

  const fetchAnalytics = async (prodi: string) => {
    setLoading(true);
    try {
      const res = await api.dashboardAnalytics(prodi);
      setData(res.major_analytics);

      if (res.popular_majors && res.popular_majors.length > 0) {
        setPopularList(res.popular_majors);
      }
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnalytics(selectedProdi);
  }, [selectedProdi]);

  const handleSelectMajor = (val: string) => {
    const nextVal = val.trim() || "Semua Jurusan";
    setSelectedProdi(nextVal);
    setSearchInput(nextVal);
    if (typeof window !== "undefined") {
      localStorage.setItem("maganghub_selected_major", nextVal);
    }
    if (onSelectMajor) onSelectMajor(nextVal);
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchInput.trim()) {
      handleSelectMajor(searchInput.trim());
    } else {
      handleSelectMajor("Semua Jurusan");
    }
  };

  return (
    <div className="rounded-2xl border border-slate-800/80 bg-slate-900/80 p-6 shadow-xl space-y-5">
      {/* Top Header: Title & Subtitle on Left, Search Bar on Right */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800/80 pb-4">
        <div>
          <h3 className="text-base font-bold text-slate-100 flex items-center gap-2">
            <GraduationCap className="w-5 h-5 text-indigo-400" />
            Analitik Khusus Jurusan / Program Studi
          </h3>
          <p className="text-xs text-slate-400 mt-1">
            Filter statistik lowongan & peluang lolos sesuai latar belakang program studi Anda
          </p>
        </div>

        {/* Clean, Non-Truncated Search Bar */}
        <form onSubmit={handleSearchSubmit} className="flex items-center gap-2 w-full sm:w-80 shrink-0">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Cari jurusan lain..."
              className="w-full pl-9 pr-8 py-2 text-xs rounded-xl bg-slate-950/80 border border-slate-800 text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-indigo-500/80 transition-colors shadow-inner"
            />
            {searchInput && (
              <button
                type="button"
                onClick={() => {
                  setSearchInput("");
                  handleSelectMajor("Semua Jurusan");
                }}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200 transition-colors p-0.5"
                title="Clear input"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
          <button
            type="submit"
            className="px-4 py-2 text-xs font-bold rounded-xl bg-gradient-to-r from-indigo-600 to-indigo-500 hover:from-indigo-500 hover:to-indigo-400 text-white transition-all cursor-pointer shrink-0 shadow-md shadow-indigo-600/20 active:scale-95"
          >
            Cari
          </button>
        </form>
      </div>

      {/* Popular Majors Pills Bar (Full Width, Wrap Neatly without Truncation) */}
      <div className="flex flex-wrap items-center gap-2 pt-1">
        <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 shrink-0 mr-1">
          POPULER:
        </span>
        {popularList.map((major) => {
          const isActive = selectedProdi.toLowerCase() === major.toLowerCase();
          return (
            <button
              key={major}
              type="button"
              onClick={() => handleSelectMajor(major)}
              className={cn(
                "px-3.5 py-1.5 rounded-full text-xs font-semibold shrink-0 transition-all duration-200 border cursor-pointer select-none",
                isActive
                  ? "bg-gradient-to-r from-indigo-600 to-indigo-500 text-white border-indigo-400 shadow-md shadow-indigo-500/25 scale-[1.02]"
                  : "bg-slate-950/60 text-slate-300 border-slate-800/90 hover:border-indigo-500/50 hover:bg-slate-800/60"
              )}
            >
              {major}
            </button>
          );
        })}
      </div>

      {/* Major Stats Grid */}
      {loading ? (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 animate-pulse pt-2">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-24 bg-slate-800/40 rounded-xl border border-slate-800" />
          ))}
        </div>
      ) : data ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-2">
          <div className="p-4 rounded-xl border border-slate-800/80 bg-slate-950/60 flex items-center gap-4">
            <div className="p-3 rounded-xl bg-blue-500/10 text-blue-400 border border-blue-500/20 shrink-0">
              <Briefcase className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[11px] font-semibold text-slate-400 block">
                {selectedProdi === "Semua Jurusan" ? "Total Lowongan Catalog" : "Lowongan Khusus"}
              </span>
              <span className="text-xl font-black text-slate-100">{data.total_vacancies.toLocaleString("id-ID")}</span>
              <span className="text-[10px] text-slate-500 block">Posisi relevan</span>
            </div>
          </div>

          <div className="p-4 rounded-xl border border-slate-800/80 bg-slate-950/60 flex items-center gap-4">
            <div className="p-3 rounded-xl bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 shrink-0">
              <Layers className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[11px] font-semibold text-slate-400 block">Total Kuota</span>
              <span className="text-xl font-black text-slate-100">{data.total_kuota.toLocaleString("id-ID")}</span>
              <span className="text-[10px] text-slate-500 block">Kuota dibuka</span>
            </div>
          </div>

          <div className="p-4 rounded-xl border border-slate-800/80 bg-slate-950/60 flex items-center gap-4">
            <div className="p-3 rounded-xl bg-sky-500/10 text-sky-400 border border-sky-500/20 shrink-0">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[11px] font-semibold text-slate-400 block">Total Pendaftar</span>
              <span className="text-xl font-black text-slate-100">{data.total_pendaftar.toLocaleString("id-ID")}</span>
              <span className="text-[10px] text-slate-500 block">Pelamar aktif</span>
            </div>
          </div>

          <div className="p-4 rounded-xl border border-slate-800/80 bg-slate-950/60 flex items-center gap-4">
            <div className="p-3 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 shrink-0">
              <TrendingUp className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[11px] font-semibold text-slate-400 block">Rata-Rata Peluang</span>
              <span className="text-xl font-black text-emerald-400">{(data.avg_peluang * 100).toFixed(1)}%</span>
              <span className="text-[10px] text-slate-500 block">Rasio lolos</span>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
