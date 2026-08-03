import React from "react";

export type ApplicationStatusType = "TERKIRIM" | "SHORTLIST" | "DITOLAK" | "BELUM_MELAMAR" | string;

interface StatusBadgeProps {
  status: ApplicationStatusType;
  className?: string;
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status, className = "" }) => {
  switch (status) {
    case "TERKIRIM":
      return (
        <span className={`status-pill status-pill-terkirim ${className}`}>
          <span className="w-1.5 h-1.5 rounded-full bg-blue-400 animate-pulse"></span>
          Dikirim
        </span>
      );
    case "SHORTLIST":
      return (
        <span className={`status-pill status-pill-shortlist ${className}`}>
          <span className="w-1.5 h-1.5 rounded-full bg-amber-400"></span>
          Shortlist
        </span>
      );
    case "DITOLAK":
      return (
        <span className={`status-pill status-pill-ditolak ${className}`}>
          <span className="w-1.5 h-1.5 rounded-full bg-rose-500"></span>
          Ditolak HR
        </span>
      );
    case "DIBATALKAN":
      return (
        <span className={`status-pill status-pill-belum ${className}`}>
          <span className="w-1.5 h-1.5 rounded-full bg-orange-400"></span>
          Dibatalkan
        </span>
      );
    default:
      return (
        <span className={`status-pill status-pill-belum ${className}`}>
          <span className="w-1.5 h-1.5 rounded-full bg-slate-400"></span>
          Belum Melamar
        </span>
      );
  }
};
