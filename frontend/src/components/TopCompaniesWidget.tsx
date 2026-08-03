"use client";

import { Building2, Layers, Briefcase } from "lucide-react";
import type { TopCompanyStat } from "@/types";

export function TopCompaniesWidget({
  companies,
}: {
  companies: TopCompanyStat[];
}) {
  if (!companies || companies.length === 0) return null;

  const maxKuota = Math.max(...companies.map((c) => c.total_kuota), 1);

  return (
    <div className="rounded-2xl border border-slate-800/80 bg-slate-900/80 p-6 shadow-xl space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="p-2 rounded-xl bg-blue-500/10 text-blue-400 border border-blue-500/20">
            <Building2 className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-100">Top Perusahaan Pembuka Kuota</h3>
            <p className="text-xs text-slate-400">5 Instansi / Perusahaan terbesar dengan kuota magang terbanyak</p>
          </div>
        </div>
      </div>

      {/* Companies List */}
      <div className="space-y-3">
        {companies.map((comp, index) => {
          const pct = Math.min(100, Math.round((comp.total_kuota / maxKuota) * 100));
          return (
            <div
              key={comp.nama_perusahaan}
              className="p-3 rounded-xl border border-slate-800 bg-slate-950/60 hover:border-slate-700 transition-all space-y-2"
            >
              <div className="flex items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="w-5 h-5 rounded-full bg-slate-800 text-slate-300 font-bold flex items-center justify-center text-[10px] shrink-0">
                    {index + 1}
                  </span>
                  <span className="font-bold text-slate-200 truncate">{comp.nama_perusahaan}</span>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <span className="text-slate-400 flex items-center gap-1">
                    <Briefcase className="w-3 h-3 text-indigo-400" />
                    {comp.total_vacancies} posisi
                  </span>
                  <span className="font-extrabold text-blue-400 flex items-center gap-1">
                    <Layers className="w-3 h-3" />
                    {comp.total_kuota} Kuota
                  </span>
                </div>
              </div>

              {/* Quota Distribution Bar */}
              <div className="w-full bg-slate-800/80 rounded-full h-1.5 overflow-hidden">
                <div
                  className="bg-gradient-to-r from-blue-500 to-indigo-500 h-1.5 rounded-full transition-all duration-500"
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
