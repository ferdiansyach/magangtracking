"use client";

import { Building2, Layers, Briefcase } from "lucide-react";
import { formatTitle } from "@/lib/utils";
import type { TopCompanyStat } from "@/types";

export function TopCompaniesWidget({
  companies,
}: {
  companies: TopCompanyStat[];
}) {
  if (!companies || companies.length === 0) return null;

  const maxKuota = Math.max(...companies.map((c) => c.total_kuota), 1);

  return (
    <div className="rounded-2xl border border-slate-800/90 bg-slate-900 p-5 sm:p-6  space-y-5 ">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 border-b border-slate-800/80 pb-4">
        <div className="flex items-center gap-3 min-w-0">
          <div className="p-2.5 rounded-xl bg-blue-500/10 text-blue-400 border border-blue-500/25 shadow-md shrink-0">
            <Building2 className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h3 className="text-base font-extrabold text-slate-100 font-heading">Kuota terbanyak</h3>
            <p className="text-xs text-slate-400 mt-0.5 font-medium leading-relaxed">Kuota gabungan dari seluruh posisi di tiap instansi.</p>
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
              className="p-3.5 rounded-xl border border-slate-800/90 bg-slate-950/80 hover:border-slate-700/90 hover:bg-slate-900/80 transition-colors duration-200 space-y-2.5 shadow-sm"
            >
              <div className="flex items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="w-5 h-5 rounded-full bg-slate-800/80 border border-slate-700/60 text-slate-300 font-extrabold flex items-center justify-center text-[10px] shrink-0 font-mono tabular-nums">
                    {index + 1}
                  </span>
                  <span className="font-extrabold text-slate-200 truncate font-heading">{formatTitle(comp.nama_perusahaan)}</span>
                </div>
                <div className="flex items-center gap-3 shrink-0 font-mono tabular-nums whitespace-nowrap">
                  <span className="text-slate-400 flex items-center gap-1 font-semibold">
                    <Briefcase className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                    {comp.total_vacancies} Posisi
                  </span>
                  <span className="font-extrabold text-blue-400 flex items-center gap-1">
                    <Layers className="w-3.5 h-3.5 shrink-0" />
                    {comp.total_kuota} Kuota
                  </span>
                </div>
              </div>

              {/* Quota Distribution Bar */}
              <div className="w-full bg-slate-900 rounded-full h-2 overflow-hidden border border-slate-800/80">
                <div
                  className="bg-gradient-to-r from-blue-600 via-indigo-500 to-indigo-400 h-2 rounded-full transition-colors duration-500"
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
