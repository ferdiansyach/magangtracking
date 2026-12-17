import React from "react";
import { Vacancy } from "@/types";
import { cleanText } from "@/lib/api";
import { cn, formatTitle, formatLocation } from "@/lib/utils";
import { PeluangBadge } from "@/components/StatusBadge";
import { ObservationDate } from "@/components/CatalogStatus";
import { MapPin, Users, ArrowUpRight } from "lucide-react";

interface VacancyCardProps {
  vacancy: Vacancy;
  onSelect: (vacancy: Vacancy) => void;
  className?: string;
}

export const VacancyCard: React.FC<VacancyCardProps> = ({ vacancy, onSelect, className }) => {
  const prodiList = vacancy.program_studi ? vacancy.program_studi.split(",") : [];

  return (
    <article
      className={cn(
        "flex flex-col justify-between rounded-2xl border border-slate-800/90 border-t-slate-700/50",
        "bg-slate-900 p-5 sm:p-6 text-start cursor-pointer group",
        "hover:border-indigo-500/60 hover:bg-slate-800/60",
        "active:scale-[0.99] transition-colors duration-300 ease-out relative overflow-hidden",
        className
      )}
    >

      <div>
        {/* Header: Title, Perusahaan & Peluang Badge */}
        <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
          <div className="space-y-1 min-w-0">
            <h3 className="font-heading font-extrabold text-base sm:text-lg text-slate-100 group-hover:text-indigo-300 transition-colors line-clamp-2 leading-snug tracking-tight">
              {formatTitle(vacancy.posisi)}
            </h3>
            <p className="text-xs sm:text-sm text-slate-400 line-clamp-1 font-medium">
              {cleanText(vacancy.nama_perusahaan)}
            </p>
            <p className="mt-1 text-xs text-slate-400"><ObservationDate value={vacancy.scraped_at} /></p>
          </div>
          <div className="shrink-0 pt-0.5">
            <PeluangBadge value={vacancy.peluang_lolos} />
          </div>
        </div>

        {/* Tags / Program Studi */}
        {prodiList.length > 0 && (
          <div className="mb-5">
            <div className="flex flex-wrap gap-1.5">
              {prodiList.slice(0, 3).map((p, idx) => (
                <span
                  key={idx}
                  className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-slate-950/60 text-slate-300 border border-slate-800/80 group-hover:border-slate-700/80 transition-colors"
                >
                  {p.trim()}
                </span>
              ))}
              {prodiList.length > 3 && (
                <span className="px-2 py-1 rounded-lg text-xs font-bold bg-slate-950/40 text-slate-400 border border-slate-800 font-mono tabular-nums">
                  +{prodiList.length - 3}
                </span>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Footer Info & Action */}
      <div className="pt-4 border-t border-slate-800/80 flex items-center justify-between gap-3 text-xs text-slate-400 font-medium">
        <div className="flex items-center gap-2 flex-wrap min-w-0">
          <span className="flex items-center gap-1.5 text-slate-300">
            <MapPin className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
            <span className="truncate max-w-[120px] font-semibold">{formatLocation(vacancy.nama_kabupaten || "Indonesia")}</span>
          </span>

          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold tracking-wider uppercase bg-indigo-500/10 text-indigo-300 border border-indigo-500/20 shrink-0">
            {vacancy.batch || "Batch belum diketahui"}
          </span>

          <span className="flex items-center gap-1 text-slate-400 font-mono tabular-nums shrink-0 whitespace-nowrap font-semibold">
            <Users className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            {vacancy.jumlah_pendaftar} Pelamar
          </span>
        </div>

        <span className="text-indigo-400 font-bold group-hover:text-white inline-flex items-center gap-1 text-xs shrink-0 bg-indigo-500/10 group-hover:bg-indigo-600 px-3 py-1.5 rounded-xl border border-indigo-500/30 group-hover:border-indigo-400 shadow-sm transition-colors duration-200">
          <button type="button" aria-label={`Detail ${formatTitle(vacancy.posisi)}`} onClick={() => onSelect(vacancy)} className="after:absolute after:inset-0">Detail</button> <ArrowUpRight className="w-3 h-3 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
        </span>
      </div>
    </article>
  );
};
