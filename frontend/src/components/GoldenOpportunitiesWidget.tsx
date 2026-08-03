"use client";

import { Sparkles, MapPin, ArrowUpRight, CheckCircle2 } from "lucide-react";
import { cleanText } from "@/lib/api";
import type { Vacancy } from "@/types";

export function GoldenOpportunitiesWidget({
  vacancies,
  onSelectVacancy,
}: {
  vacancies: Vacancy[];
  onSelectVacancy: (vacancy: Vacancy) => void;
}) {
  if (!vacancies || vacancies.length === 0) return null;

  return (
    <div className="rounded-2xl border border-amber-500/20 bg-gradient-to-b from-amber-500/5 via-slate-900/80 to-slate-950/90 p-6 shadow-xl space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="p-2 rounded-xl bg-amber-500/10 text-amber-400 border border-amber-500/20">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-100 flex items-center gap-2">
              Lowongan Peluang Emas
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30">
                HIGH WIN RATE
              </span>
            </h3>
            <p className="text-xs text-slate-400">
              Lowongan sepi pendaftar dengan kuota besar & peluang diterima tertinggi
            </p>
          </div>
        </div>
      </div>

      {/* Vacancy Items */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {vacancies.slice(0, 3).map((v) => {
          const pct = Math.round(v.peluang_lolos * 100);
          return (
            <div
              key={v.id}
              onClick={() => onSelectVacancy(v)}
              className="p-4 rounded-xl border border-slate-800 bg-slate-950/80 hover:border-amber-500/40 hover:bg-slate-900/90 cursor-pointer transition-all duration-300 shadow-md group relative overflow-hidden"
            >
              {/* Top glow */}
              <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-amber-500/40 via-amber-400/20 to-transparent" />

              <div className="flex items-start justify-between mb-2">
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3" />
                  Peluang {pct}%
                </span>
                <ArrowUpRight className="w-4 h-4 text-slate-500 group-hover:text-amber-400 transition-colors" />
              </div>

              <h4 className="font-bold text-slate-100 text-sm line-clamp-1 group-hover:text-amber-300 transition-colors">
                {cleanText(v.posisi)}
              </h4>
              <p className="text-xs text-slate-400 line-clamp-1 mt-0.5">
                {cleanText(v.nama_perusahaan)}
              </p>

              <div className="flex items-center justify-between mt-4 pt-3 border-t border-slate-800/80 text-xs">
                <span className="text-slate-400 flex items-center gap-1 truncate max-w-[120px]">
                  <MapPin className="w-3 h-3 text-indigo-400 shrink-0" />
                  {v.nama_kabupaten || "Indonesia"}
                </span>
                <div className="flex items-center gap-2">
                  <span className="text-slate-300 font-semibold">{v.kuota} Kuota</span>
                  <span className="text-slate-500">•</span>
                  <span className="text-amber-400 font-bold">{v.jumlah_pendaftar} Pelamar</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
