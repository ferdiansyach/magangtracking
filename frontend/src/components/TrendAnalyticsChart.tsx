"use client";

import { BarChart3, TrendingUp, Info } from "lucide-react";
import type { ProvinsiCount } from "@/types";

export function TrendAnalyticsChart({
  regions,
}: {
  regions: ProvinsiCount[];
}) {
  if (!regions || regions.length === 0) return null;

  const topRegions = regions.slice(0, 6);
  const maxVacancies = Math.max(...topRegions.map((r) => r.count), 1);

  return (
    <div className="rounded-2xl border border-slate-800/90 bg-slate-900 p-5 sm:p-6  space-y-5 ">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 border-b border-slate-800/80 pb-4">
        <div className="flex items-center gap-3 min-w-0">
          <div className="p-2.5 rounded-xl bg-purple-500/10 text-purple-400 border border-purple-500/25 shadow-md shrink-0">
            <BarChart3 className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h3 className="text-base font-extrabold text-slate-100 font-heading">Lowongan per wilayah</h3>
            <p className="text-xs text-slate-400 mt-0.5 font-medium leading-relaxed">Diurutkan berdasarkan jumlah lowongan.</p>
          </div>
        </div>
        <span className="text-[11px] text-purple-300 font-bold bg-purple-500/10 px-3 py-1 rounded-full border border-purple-500/25 flex items-center gap-1.5 whitespace-nowrap shrink-0 font-mono">
          <TrendingUp className="w-3.5 h-3.5" />
          Top 6 Wilayah
        </span>
      </div>

      {/* Visual Bar Chart */}
      <div className="space-y-4 pt-2">
        {topRegions.map((reg) => {
          const heightPct = Math.min(100, Math.round((reg.count / maxVacancies) * 100));
          const avgPct = Math.round((reg.avg_peluang || 0) * 100);

          return (
            <div key={`${reg.kode}-${reg.nama}`} className="space-y-1.5">
              <div className="flex flex-wrap items-center justify-between text-xs gap-2">
                <span className="font-bold text-slate-200 font-heading truncate max-w-[140px] sm:max-w-none">{reg.nama}</span>
                <div className="flex items-center gap-3 font-mono tabular-nums shrink-0 whitespace-nowrap">
                  <span className="text-slate-400 font-medium font-sans">{reg.count} lowongan</span>
                  <span className="font-extrabold text-emerald-400">Peluang {avgPct}%</span>
                </div>
              </div>

              <div className="w-full bg-slate-950 rounded-full h-3 p-0.5 border border-slate-800/80">
                <div
                  className="bg-gradient-to-r from-indigo-500 via-teal-500 to-emerald-400 h-2 rounded-full transition-colors duration-300 shadow-sm"
                  style={{ width: `${heightPct}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>

      <div className="pt-2 flex items-center gap-2 text-[11px] text-slate-500">
        <Info className="w-3.5 h-3.5 shrink-0 text-slate-400" />
        <span>Diperbarui otomatis berdasarkan rasio lowongan, kuota, dan pendaftar di setiap wilayah.</span>
      </div>
    </div>
  );
}
