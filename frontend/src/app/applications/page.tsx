"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { api, ApiError, getKemnakerOfficialUrl, cleanText } from "@/lib/api";
import { formatTitle } from "@/lib/utils";
import type { Application, ApplicationStatus } from "@/types";
import { StatusBadge, PeluangBadge } from "@/components/StatusBadge";
import { ApplicationEditModal } from "@/components/ApplicationEditModal";

export default function ApplicationsPage() {
  const [applications, setApplications] = useState<Application[]>([]);
  const [selectedApp, setSelectedApp] = useState<Application | null>(null);
  const [filterStatus, setFilterStatus] = useState("ALL");
  const [state, setState] = useState<"loading" | "ready" | "login" | "error">("loading");
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    api.applications().then(result => {
      if (!active) return;
      setApplications(result.items);
      setState("ready");
    }).catch(e => {
      if (!active) return;
      setState(e instanceof ApiError && e.status === 401 ? "login" : "error");
      setError(e instanceof Error ? e.message : "Gagal membuka lamaran.");
    });
    return () => { active = false; };
  }, [attempt]);

  async function handleSaveApplication(id: number, status: ApplicationStatus, notes: string) {
    const updated = await api.updateApplication(id, { status, catatan_pribadi: notes });
    setApplications(previous => [updated, ...previous.filter(item => item.id !== id)]);
  }

  async function handleDeleteApplication(id: number) {
    await api.deleteApplication(id);
    setApplications(previous => previous.filter(item => item.id !== id));
  }

  const filteredApps = applications.filter(app => filterStatus === "ALL" || app.status === filterStatus);
  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 pb-8">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold tracking-tight">Lamaran saya</h1>
        <Link href="/vacancies" className="btn-primary">Cari lowongan</Link>
      </header>
      {state === "ready" && <div className="flex flex-wrap gap-2">
        {Object.entries({ALL:"Semua", BELUM_MELAMAR:"Belum melamar", TERKIRIM:"Terkirim", SHORTLIST:"Shortlist", DITOLAK:"Ditolak", DIBATALKAN:"Dibatalkan"}).map(([key, label]) => (
          <button key={key} aria-pressed={filterStatus === key} className="rounded-lg border border-slate-700 px-3 py-2 text-xs font-semibold text-slate-300 aria-pressed:border-indigo-500 aria-pressed:bg-indigo-600 aria-pressed:text-white" onClick={() => setFilterStatus(key)}>
            {label} ({key === "ALL" ? applications.length : applications.filter(a => a.status === key).length})
          </button>
        ))}
      </div>}
      {state === "loading" ? <p role="status">Memuat lamaran…</p> : state === "error" ? (
        <div role="alert" className="space-y-3">
          <p>{error}</p>
          <button className="btn-secondary" onClick={() => { setState("loading"); setAttempt(n => n + 1); }}>Coba lagi</button>
        </div>
      ) : state === "login" ? (
        <section className="space-y-4 rounded-xl border border-slate-800 bg-slate-900 p-6">
          <h2 className="font-semibold">Buka pelacak pribadi</h2>
          <p className="text-sm text-slate-400">{error || "Gunakan kode akses untuk melihat lamaran Anda atau buat pelacak baru di Pengaturan."}</p>
          <Link href="/settings" className="inline-block text-sm font-semibold text-indigo-300">Buka pengaturan akun</Link>
        </section>
      ) : filteredApps.length > 0 ? (
        <div className="glass-panel rounded-2xl border border-[var(--color-border)] overflow-hidden shadow-xl bg-slate-900">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[var(--color-border-subtle)] bg-[var(--color-surface-hover)] text-[11px] font-bold uppercase tracking-wider text-[var(--color-text-muted)]">
                  <th className="py-3.5 px-4">Posisi & Perusahaan</th>
                  <th className="py-3.5 px-4">Status Lamaran</th>
                  <th className="py-3.5 px-4 text-center">Persaingan</th>
                  <th className="py-3.5 px-4 text-center">Peluang</th>
                  <th className="py-3.5 px-4">Catatan Pribadi</th>
                  <th className="py-3.5 px-4 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--color-border-subtle)] text-xs text-slate-200">
                {filteredApps.map((app) => (
                  <tr
                    key={app.id}
                    className="hover:bg-blue-500/5 transition-colors group"
                  >
                    <td className="py-4 px-4">
                      <button onClick={() => setSelectedApp(app)} className="text-left font-semibold text-slate-100 group-hover:text-blue-400 transition-colors">
                        {formatTitle(app.vacancy?.posisi) || "Posisi Magang"}
                      </button>
                      <div className="text-[11px] text-slate-400 mt-0.5">
                        {cleanText(app.vacancy?.nama_perusahaan) || "Perusahaan"}
                      </div>
                    </td>

                    <td className="py-4 px-4">
                      <StatusBadge status={app.status} />
                    </td>

                    <td className="py-4 px-4 text-center font-mono font-bold tabular-nums">
                      {app.vacancy && app.vacancy.kuota > 0 && app.vacancy.jumlah_pendaftar != null
                        ? `1 : ${Math.round(app.vacancy.jumlah_pendaftar / app.vacancy.kuota)}`
                        : "—"}
                    </td>

                    <td className="py-4 px-4 text-center">
                      {app.vacancy?.peluang_lolos != null ? <PeluangBadge value={app.vacancy.peluang_lolos} size="sm" /> : null}
                    </td>


                    <td className="py-4 px-4 max-w-xs truncate text-slate-400">
                      {app.catatan_pribadi || "-"}
                    </td>

                    <td className="py-4 px-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <a
                          href={getKemnakerOfficialUrl(app.vacancy)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-2.5 py-1 rounded-md text-[11px] font-semibold text-blue-400 border border-blue-500/30 hover:bg-blue-500/10 transition-colors inline-flex items-center gap-1"
                        >
                          Kemnaker Resmi ↗
                        </a>
                        <button
                          onClick={() => setSelectedApp(app)}
                          className="px-2.5 py-1 rounded-md text-[11px] font-semibold text-slate-300 bg-[var(--color-surface)] border border-[var(--color-border-subtle)] hover:bg-[var(--color-surface-hover)] transition-colors"
                        >
                          Edit
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="glass-panel p-12 text-center rounded-2xl border border-slate-800/80 bg-slate-900/60 space-y-3">
          <div className="w-12 h-12 rounded-full bg-slate-800/80 flex items-center justify-center text-xl mx-auto text-slate-400">
            —
          </div>
          <h4 className="text-slate-200 font-bold text-sm">Belum Ada Lamaran Ditemukan</h4>
          <p className="text-slate-400 text-xs max-w-sm mx-auto">
            Tidak ada data lamaran pada status & filter ini. Jelajahi katalog lowongan untuk menambahkan daftar pelacakan Anda.
          </p>
          <div className="pt-2">
            <Link
              href="/vacancies"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold shadow-lg shadow-indigo-500/20 transition-colors"
            >
              Cari Lowongan Magang ↗
            </Link>
          </div>
        </div>
      )}


      {/* Edit Modal Portal */}
      {selectedApp && <ApplicationEditModal
        application={selectedApp}
        onClose={() => setSelectedApp(null)}
        onSave={handleSaveApplication}
        onDelete={handleDeleteApplication}
      />}
    </div>
  );
}
