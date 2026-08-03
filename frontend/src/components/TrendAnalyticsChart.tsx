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
    <div className="rounded-2xl border border-slate-800/80 bg-slate-900/80 p-6 shadow-xl space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="p-2 rounded-xl bg-purple-500/10 text-purple-400 border border-purple-500/20">
            <BarChart3 className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-100">Grafik Distribusi Lowongan & Persaingan</h3>
            <p className="text-xs text-slate-400">Visualisasi sebaran posisi lowongan & tingkat persaingan antar wilayah</p>
          </div>
        </div>
        <span className="text-[11px] text-purple-400 font-semibold bg-purple-500/10 px-2.5 py-1 rounded-full border border-purple-500/20 flex items-center gap-1">
          <TrendingUp className="w-3 h-3" />
          Top 6 Wilayah
        </span>
      </div>

      {/* Visual Bar Chart */}
      <div className="space-y-4 pt-2">
        {topRegions.map((reg) => {
          const heightPct = Math.min(100, Math.round((reg.count / maxVacancies) * 100));
          const avgPct = Math.round((reg.avg_peluang || 0) * 100);

          return (
            <div key={reg.kode || reg.nama} className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-200">{reg.nama}</span>
                <div className="flex items-center gap-3">
                  <span className="text-slate-400">{reg.count} lowongan</span>
                  <span className="font-bold text-emerald-400">Peluang {avgPct}%</span>
                </div>
              </div>

              <div className="w-full bg-slate-950 rounded-full h-3 p-0.5 border border-slate-800">
                <div
                  className="bg-gradient-to-r from-purple-500 via-indigo-500 to-blue-500 h-2 rounded-full transition-all duration-700 shadow-sm"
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
