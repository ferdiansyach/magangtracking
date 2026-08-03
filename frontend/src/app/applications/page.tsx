"use client";

import Link from "next/link";
import { useEffect, useState, useCallback } from "react";
import { api, getKemnakerOfficialUrl, cleanText } from "@/lib/api";
import type { Application, ApplicationStatus } from "@/types";
import { StatusBadge } from "@/components/StatusBadge";
import { ApplicationEditModal } from "@/components/ApplicationEditModal";

export default function ApplicationsPage() {
  const [applications, setApplications] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedApp, setSelectedApp] = useState<Application | null>(null);
  const [filterStatus, setFilterStatus] = useState<string>("ALL");
  const [linkedAccount] = useState<string>(() => {
    return typeof window !== "undefined" ? localStorage.getItem("maganghub_account") || "" : "";
  });

  const fetchApplications = useCallback(async () => {
    // Don't fetch if no account is linked
    const account = typeof window !== "undefined" ? localStorage.getItem("maganghub_account") : null;
    if (!account) {
      setApplications([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const res = await api.applications();
      setApplications(res.items || []);
    } catch (err) {
      console.error("Failed to fetch applications:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let isSubscribed = true;
    const loadData = async () => {
      const account = typeof window !== "undefined" ? localStorage.getItem("maganghub_account") : null;
      if (!account) {
        if (isSubscribed) {
          setApplications([]);
          setLoading(false);
        }
        return;
      }
      try {
        const res = await api.applications();
        if (isSubscribed) setApplications(res.items || []);
      } catch (err) {
        console.error("Failed to fetch applications:", err);
      } finally {
        if (isSubscribed) setLoading(false);
      }
    };
    loadData();
    return () => {
      isSubscribed = false;
    };
  }, []);

  const handleSaveApplication = async (
    appId: number,
    newStatus: ApplicationStatus,
    notes: string
  ) => {
    try {
      await api.updateApplication(appId, {
        status: newStatus,
        catatan_pribadi: notes,
      });
      await fetchApplications();
    } catch (err) {
      console.error("Failed to update application:", err);
    }
  };

  const handleDeleteApplication = async (appId: number) => {
    try {
      await api.deleteApplication(appId);
      await fetchApplications();
    } catch (err) {
      console.error("Failed to delete application:", err);
    }
  };

  const filteredApps = applications.filter((app) => {
    if (filterStatus === "ALL") return true;
    return app.status === filterStatus;
  });

  const getPeluangBadge = (prob?: number) => {
    if (!prob) return null;
    if (prob >= 0.25) {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
          Tinggi ({(prob * 100).toFixed(0)}%)
        </span>
      );
    }
    if (prob >= 0.1) {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold bg-amber-500/10 text-amber-400 border border-amber-500/20">
          Sedang ({(prob * 100).toFixed(0)}%)
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold bg-slate-500/10 text-slate-400 border border-slate-500/20">
        Kecil ({(prob * 100).toFixed(0)}%)
      </span>
    );
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto px-4 py-6">
      {/* Page Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-100 tracking-tight">Status Pelamaran Saya</h1>
          <p className="text-xs text-slate-400 mt-1">
            Lacak riwayat lamaran magang Anda, update status, dan akses halaman resmi perusahaan.
          </p>
        </div>

        {/* Header Actions */}
        <div className="flex flex-wrap items-center gap-3">
          <Link
            href="/settings"
            className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 shadow-lg shadow-emerald-500/20 transition-all flex items-center gap-2"
          >
            <span className="w-2 h-2 rounded-full bg-emerald-300 animate-ping" />
            ⚡ Sync Akun Kemnaker (Email)
          </Link>

          {/* Status Quick Filter Tabs */}
          <div className="flex flex-wrap items-center gap-1.5 p-1.5 rounded-xl bg-[var(--color-surface)] border border-[var(--color-border-subtle)] text-xs">
            {[
              { id: "ALL", label: "Semua (" + applications.length + ")" },
              { id: "TERKIRIM", label: "Terkirim (" + applications.filter((a) => a.status === "TERKIRIM").length + ")" },
              { id: "SHORTLIST", label: "Shortlist (" + applications.filter((a) => a.status === "SHORTLIST").length + ")" },
              { id: "DITOLAK", label: "Ditolak HR (" + applications.filter((a) => a.status === "DITOLAK").length + ")" },
              { id: "DIBATALKAN", label: "Dibatalkan (" + applications.filter((a) => a.status === "DIBATALKAN").length + ")" },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setFilterStatus(tab.id)}
                className={`px-3 py-1.5 rounded-lg font-semibold transition-all ${
                  filterStatus === tab.id
                    ? "bg-blue-600 text-white shadow-md shadow-blue-500/20"
                    : "text-[var(--color-text-secondary)] hover:text-slate-100 hover:bg-[var(--color-surface-hover)]"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Account Connection Status Banner */}
      {linkedAccount ? (
        <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-300">
          <div className="flex items-center gap-2.5">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
            <p className="text-xs font-semibold">Status Akun Kemnaker: 🟢 TERKONEKSI ({linkedAccount})</p>
          </div>
          <Link href="/settings" className="text-xs font-semibold text-emerald-400 hover:underline flex items-center gap-1">
            Pengaturan Akun →
          </Link>
        </div>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-xl bg-amber-500/10 border border-amber-500/25 text-amber-300">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-amber-500/20 flex items-center justify-center font-bold text-amber-400 shrink-0">
              ⚠️
            </div>
            <div>
              <p className="text-xs font-bold text-amber-200">Status Akun Kemnaker: 🔴 BELUM TERKONEKSI</p>
              <p className="text-[11px] text-amber-300/80 mt-0.5">
                Riwayat yang tampil di bawah adalah data lokal/tersimpan. Untuk melakukan sinkronisasi otomatis seluruh lamaran asli Anda, silakan kaitkan akun Kemnaker.
              </p>
            </div>
          </div>
          <Link
            href="/settings"
            className="px-3.5 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-200 border border-amber-500/40 text-xs font-semibold whitespace-nowrap transition-all shadow-sm"
          >
            Kaitkan Akun Kemnaker →
          </Link>
        </div>
      )}

      {/* Applications Table View */}
      {loading ? (
        <div className="glass-panel p-8 text-center animate-pulse rounded-2xl bg-slate-800/40">
          <p className="text-slate-400 text-sm">Memuat riwayat lamaran...</p>
        </div>
      ) : !linkedAccount ? (
        <div className="glass-panel p-12 text-center rounded-2xl border border-[var(--color-border-subtle)] bg-[#0d131f]">
          <div className="w-12 h-12 rounded-full bg-slate-800 flex items-center justify-center text-2xl mx-auto mb-3">
            🔒
          </div>
          <h3 className="text-slate-200 font-bold text-base">Tidak Ada Riwayat Lamaran Active</h3>
          <p className="text-slate-400 text-xs max-w-md mx-auto mt-1 mb-4">
            Anda saat ini sedang tidak terhubung dengan Akun Kemnaker SSO (Logout). Silakan hubungkan akun Anda untuk melihat dan menyingkronkan riwayat lamaran.
          </p>
          <Link
            href="/settings"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold shadow-lg shadow-blue-500/20 transition-all"
          >
            Kaitkan Akun Kemnaker →
          </Link>
        </div>
      ) : filteredApps.length > 0 ? (
        <div className="glass-panel rounded-2xl border border-[var(--color-border)] overflow-hidden shadow-xl bg-[#0d131f]">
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
                    onClick={() => setSelectedApp(app)}
                    className="hover:bg-blue-500/5 cursor-pointer transition-colors group"
                  >
                    <td className="py-4 px-4">
                      <div className="font-semibold text-slate-100 group-hover:text-blue-400 transition-colors">
                        {cleanText(app.vacancy?.posisi) || "Posisi Magang"}
                      </div>
                      <div className="text-[11px] text-slate-400 mt-0.5">
                        {cleanText(app.vacancy?.nama_perusahaan) || "Perusahaan"}
                      </div>
                    </td>

                    <td className="py-4 px-4">
                      <StatusBadge status={app.status} />
                    </td>

                    <td className="py-4 px-4 text-center font-mono font-bold">
                      {app.vacancy?.kuota && app.vacancy?.jumlah_pendaftar
                        ? `1 : ${Math.round(app.vacancy.jumlah_pendaftar / app.vacancy.kuota)}`
                        : "1 : 21"}
                    </td>

                    <td className="py-4 px-4 text-center">
                      {getPeluangBadge(app.vacancy?.peluang_lolos)}
                    </td>

                    <td className="py-4 px-4 max-w-xs truncate text-slate-400">
                      {app.catatan_pribadi || "-"}
                    </td>

                    <td className="py-4 px-4 text-right">
                      <div className="flex items-center justify-end gap-2" onClick={(e) => e.stopPropagation()}>
                        <a
                          href={getKemnakerOfficialUrl(app.vacancy)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-2.5 py-1 rounded-md text-[11px] font-semibold text-blue-400 border border-blue-500/30 hover:bg-blue-500/10 transition-all inline-flex items-center gap-1"
                        >
                          Kemnaker Resmi ↗
                        </a>
                        <button
                          onClick={() => setSelectedApp(app)}
                          className="px-2.5 py-1 rounded-md text-[11px] font-semibold text-slate-300 bg-[var(--color-surface)] border border-[var(--color-border-subtle)] hover:bg-[var(--color-surface-hover)] transition-all"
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
        <div className="glass-panel p-12 text-center rounded-2xl border border-[var(--color-border-subtle)]">
          <p className="text-slate-400 text-sm">Belum ada lamaran yang terdaftar pada kategori status ini.</p>
        </div>
      )}

      {/* Edit Modal Portal */}
      <ApplicationEditModal
        application={selectedApp}
        onClose={() => setSelectedApp(null)}
        onSave={handleSaveApplication}
        onDelete={handleDeleteApplication}
      />
    </div>
  );
}
