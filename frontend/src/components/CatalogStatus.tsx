import { useState } from "react";
import type { CatalogInfo } from "@/types";

const date = new Intl.DateTimeFormat("id-ID", {
  day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Jakarta",
});
const dateTime = new Intl.DateTimeFormat("id-ID", {
  day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Jakarta",
});

export function formatWIB(timestamp: string) {
  return dateTime.format(new Date(timestamp)) + " WIB";
}

export function ObservationDate({ value, latest = false }: { value: string | null; latest?: boolean }) {
  const [openedAt] = useState(Date.now);
  if (!value || !(Date.parse(value) > 0)) return <>Tanggal pengamatan belum tersedia</>;
  const stale = openedAt - Date.parse(value) > 7 * 24 * 60 * 60 * 1000;
  return (
    <span className={stale ? "text-amber-200" : undefined}>
      {latest ? "Pengamatan terbaru" : "Data per"}{" "}
      <time dateTime={value} title={formatWIB(value)}>{date.format(new Date(value))}</time>
      {stale && " · Lebih dari 7 hari"}
    </span>
  );
}

export function CatalogStatus({ info }: { info: CatalogInfo }) {
  return (
    <div className="space-y-1 text-xs leading-relaxed text-slate-400">
      {info.latest_observation && (
        <p><ObservationDate value={info.latest_observation} latest /> · Cek masa pendaftaran di MagangHub.</p>
      )}
      {info.last_success && <p>Impor terakhir yang berhasil pada {formatWIB(info.last_success)}</p>}
      {info.import_status === "FAILED" && <p role="status" className="text-amber-200">Impor terakhir gagal. Katalog tetap memakai data yang tersimpan.</p>}
      {info.import_status === "RUNNING" && <p role="status">Impor sedang berjalan. Data akan berubah setelah impor selesai.</p>}
    </div>
  );
}
