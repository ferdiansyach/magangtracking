import React from "react";
import { Vacancy } from "@/types";
import { cleanText } from "@/lib/api";
import { cn } from "@/lib/utils";

interface VacancyCardProps {
  vacancy: Vacancy;
  onSelect: (vacancy: Vacancy) => void;
  className?: string;
}

export const VacancyCard: React.FC<VacancyCardProps> = ({ vacancy, onSelect, className }) => {
  const getPeluangBadge = (prob: number) => {
    if (prob >= 0.25) {
      return (
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 shadow-sm shrink-0">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
          Tinggi ({(prob * 100).toFixed(0)}%)
        </span>
      );
    }
    if (prob >= 0.1) {
      return (
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-amber-500/15 text-amber-400 border border-amber-500/30 shadow-sm shrink-0">
          <span className="w-1.5 h-1.5 rounded-full bg-amber-400"></span>
          Sedang ({(prob * 100).toFixed(0)}%)
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-slate-500/15 text-slate-400 border border-slate-500/30 shadow-sm shrink-0">
        <span className="w-1.5 h-1.5 rounded-full bg-slate-400"></span>
        Kecil ({(prob * 100).toFixed(0)}%)
      </span>
    );
  };

  const prodiList = vacancy.program_studi ? vacancy.program_studi.split(",") : [];

  return (
    <div
      onClick={() => onSelect(vacancy)}
      className={cn(
        "flex flex-col justify-between rounded-xl border border-slate-800/80 border-t-slate-700/60",
        "bg-gradient-to-b from-slate-900/90 via-slate-900/60 to-slate-950/90",
        "p-5 sm:p-6 text-start cursor-pointer group",
        "hover:from-slate-800/90 hover:to-slate-900/80 hover:border-slate-700/80 hover:shadow-xl hover:shadow-indigo-500/5",
        "transition-all duration-300 relative overflow-hidden",
        className
      )}
    >
      {/* Top subtle highlight line */}
      <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-indigo-500/30 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />

      <div>
        {/* Header: Title, Perusahaan & Peluang Badge */}
        <div className="flex items-start justify-between gap-3 mb-4">
          <div className="space-y-1 min-w-0">
            <h3 className="font-bold text-base sm:text-lg text-slate-100 group-hover:text-indigo-400 transition-colors line-clamp-2 leading-snug">
              {cleanText(vacancy.posisi)}
            </h3>
            <p className="text-xs sm:text-sm text-slate-400 line-clamp-1 font-medium">
              {cleanText(vacancy.nama_perusahaan)}
            </p>
          </div>
          {getPeluangBadge(vacancy.peluang_lolos)}
        </div>

        {/* Tags / Program Studi */}
        {prodiList.length > 0 && (
          <div className="mb-5">
            <div className="flex flex-wrap gap-1.5">
              {prodiList.slice(0, 3).map((p, idx) => (
                <span
                  key={idx}
                  className="px-2.5 py-1 rounded-md text-xs font-medium bg-slate-800/70 text-slate-300 border border-slate-700/50 group-hover:border-slate-600/60 transition-colors"
                >
                  {p.trim()}
                </span>
              ))}
              {prodiList.length > 3 && (
                <span className="px-2 py-1 rounded-md text-xs font-medium bg-slate-800/40 text-slate-400 border border-slate-800">
                  +{prodiList.length - 3}
                </span>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Footer Info & Action */}
      <div className="pt-4 border-t border-slate-800/80 flex items-center justify-between text-xs text-slate-400 font-medium">
        <div className="flex items-center gap-3 flex-wrap">
          <span className="flex items-center gap-1.5 text-slate-300">
            <svg className="w-3.5 h-3.5 text-indigo-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
            {vacancy.nama_kabupaten || "Indonesia"}
          </span>

          <span className="px-2 py-0.5 rounded text-[11px] font-semibold bg-indigo-500/10 text-indigo-300 border border-indigo-500/20">
            {vacancy.batch || "Batch 1 2026"}
          </span>

          <span className="flex items-center gap-1.5 text-slate-400">
            <svg className="w-3.5 h-3.5 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
            </svg>
            {vacancy.jumlah_pendaftar} Pelamar
          </span>
        </div>

        <span className="text-indigo-400 font-semibold group-hover:translate-x-1 transition-transform inline-flex items-center gap-1 text-xs shrink-0">
          Detail <span className="text-sm">↗</span>
        </span>
      </div>
    </div>
  );
};
