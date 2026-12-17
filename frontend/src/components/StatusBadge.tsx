import React from "react";
import { getPeluangBadgeInfo, cn } from "@/lib/utils";

export type ApplicationStatusType = "TERKIRIM" | "SHORTLIST" | "DITOLAK" | "BELUM_MELAMAR" | "DIBATALKAN" | string;

interface StatusBadgeProps {
  status: ApplicationStatusType;
  className?: string;
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status, className = "" }) => {
  const baseClasses = "inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold tracking-tight shadow-sm select-none border transition-colors duration-200";

  switch (status) {
    case "TERKIRIM":
      return (
        <span className={cn(baseClasses, "bg-blue-500/15 text-blue-300 border-blue-500/35", className)}>
          <span className="w-1.5 h-1.5 rounded-full bg-blue-400" />
          Dikirim
        </span>
      );
    case "SHORTLIST":
      return (
        <span className={cn(baseClasses, "bg-emerald-500/15 text-emerald-300 border-emerald-500/35", className)}>
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
          Shortlist
        </span>
      );
    case "DITOLAK":
      return (
        <span className={cn(baseClasses, "bg-rose-500/15 text-rose-300 border-rose-500/35", className)}>
          <span className="w-1.5 h-1.5 rounded-full bg-rose-400" />
          Ditolak HR
        </span>
      );
    case "DIBATALKAN":
      return (
        <span className={cn(baseClasses, "bg-amber-500/15 text-amber-300 border-amber-500/35", className)}>
          <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
          Dibatalkan
        </span>
      );
    default:
      return (
        <span className={cn(baseClasses, "bg-slate-800/60 text-slate-400 border-slate-700/60", className)}>
          <span className="w-1.5 h-1.5 rounded-full bg-slate-400" />
          Belum Melamar
        </span>
      );
  }
};

interface PeluangBadgeProps {
  value: number;
  className?: string;
  size?: "sm" | "md";
}

export const PeluangBadge: React.FC<PeluangBadgeProps> = ({ value, className = "", size = "md" }) => {
  const info = getPeluangBadgeInfo(value);
  const paddingClass = size === "sm" ? "px-2 py-0.5 text-[10px]" : "px-2.5 py-1 text-xs";
  const formulaExplanation = `Peluang Lolos: ${info.pct}% — Formulasi rasio otomatis: (Kuota ÷ [Jumlah Pendaftar + 1])`;

  return (
    <span
      title={formulaExplanation}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full font-bold border font-mono tabular-nums shrink-0 shadow-sm cursor-help relative transition-colors duration-200",
        paddingClass,
        info.colorClass,
        className
      )}
    >
      <span className={cn("w-1.5 h-1.5 rounded-full shrink-0", info.dotClass)} />
      {info.label}
    </span>
  );
};
