import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import type { VacancyObservation } from "@/types";
import { formatWIB } from "./CatalogStatus";

export function VacancyHistory({ id }: { id: number }) {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<VacancyObservation[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!open || items || failed) return;
    const controller = new AbortController();
    api.vacancyHistory(id, AbortSignal.any([controller.signal, AbortSignal.timeout(15000)]))
      .then(data => { if (!controller.signal.aborted) setItems(data.items); })
      .catch(() => { if (!controller.signal.aborted) setFailed(true); });
    return () => controller.abort();
  }, [id, open, items, failed]);

  return (
    <details onToggle={e => setOpen(e.currentTarget.open)}>
      <summary className="cursor-pointer py-2 font-semibold text-indigo-300">Riwayat kuota dan pelamar</summary>
      {failed ? (
        <p role="alert">Riwayat belum bisa dimuat. <button type="button" className="underline" onClick={() => setFailed(false)}>Coba lagi</button></p>
      ) : items === null ? (
        <p role="status">Memuat riwayat…</p>
      ) : items.length === 0 ? (
        <p>Belum ada riwayat untuk lowongan ini.</p>
      ) : (
        <table className="w-full text-right tabular-nums">
          <caption className="pb-2 text-left text-slate-400">Maksimal 30 catatan terbaru. Angka dicatat saat pertama diimpor dan ketika berubah.</caption>
          <thead><tr>
            <th scope="col" className="py-2 text-left">Pengamatan</th>
            <th scope="col">Kuota</th>
            <th scope="col">Pelamar</th>
          </tr></thead>
          <tbody>
            {items.map(item => (
              <tr key={item.observed_at} className="border-t border-slate-800">
                <td className="py-2 pr-2 text-left">
                  <time dateTime={item.observed_at}>{formatWIB(item.observed_at)}</time>
                  {item.batch && <span className="block text-slate-400">{item.batch}</span>}
                </td>
                <td>{item.kuota.toLocaleString("id-ID")}</td>
                <td>{item.jumlah_pendaftar.toLocaleString("id-ID")}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </details>
  );
}
