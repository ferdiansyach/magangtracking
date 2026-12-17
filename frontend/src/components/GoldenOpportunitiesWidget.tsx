"use client";

import { Sparkles, MapPin, ArrowUpRight } from "lucide-react";
import { formatTitle, formatLocation } from "@/lib/utils";
import { PeluangBadge } from "@/components/StatusBadge";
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
    <div className="rounded-2xl border border-amber-500/30 bg-slate-900 p-6  space-y-4 relative overflow-hidden ">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-amber-500/15 text-amber-400 border border-amber-500/30 shadow-md">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-extrabold text-slate-100 flex items-center gap-2 flex-wrap font-heading">
              Persaingan rendah
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Minimal dua tempat dan estimasi peluang 70% atau lebih.
            </p>
          </div>
        </div>
      </div>

      {/* Vacancy Items Grid */}
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,16rem),1fr))] gap-4">
        {vacancies.slice(0, 3).map((v) => {
          return (
            <div
              key={v.id}
              className="p-4 sm:p-5 rounded-xl border border-slate-800/90 bg-slate-950/90 hover:border-amber-500/50 hover:bg-slate-900/95   hover:shadow-amber-500/10 cursor-pointer transition-colors duration-300 shadow-md group relative overflow-hidden flex flex-col justify-between active:scale-[0.99]"
            >
              <div>
                <div className="flex items-start justify-between mb-2.5">
                  <PeluangBadge value={v.peluang_lolos} size="sm" />
                  <ArrowUpRight className="w-4 h-4 text-slate-500 group-hover:text-amber-400 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-colors" />
                </div>

                <h4 className="font-extrabold text-slate-100 text-sm line-clamp-1 group-hover:text-amber-300 transition-colors font-heading">
                  <button className="text-left after:absolute after:inset-0" onClick={() => onSelectVacancy(v)}>{formatTitle(v.posisi)}</button>
                </h4>
                <p className="text-xs text-slate-400 line-clamp-1 mt-0.5 font-medium">
                  {formatTitle(v.nama_perusahaan)}
                </p>
              </div>

              <div className="flex items-center justify-between mt-4 flex-wrap gap-2 pt-3 border-t border-slate-800/80 text-xs font-mono tabular-nums">
                <span className="text-slate-400 flex items-center gap-1 truncate max-w-[120px] sm:max-w-[140px] font-sans font-semibold">
                  <MapPin className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                  {formatLocation(v.nama_kabupaten || "Indonesia")}
                </span>
                <div className="flex items-center gap-1.5 whitespace-nowrap shrink-0 text-xs font-bold">
                  <span className="text-slate-200">{v.kuota} Kuota</span>
                  <span className="text-slate-600">•</span>
                  <span className="text-amber-400">{v.jumlah_pendaftar} Pelamar</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
