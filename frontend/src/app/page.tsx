"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { api, cleanText } from "@/lib/api";
import { formatTitle, formatLocation } from "@/lib/utils";
import type { DashboardData, Vacancy, AnalyticsData } from "@/types";
import { CatalogStatus } from "@/components/CatalogStatus";
import { VacancyDetailModal } from "@/components/VacancyDetailModal";
import { GoldenOpportunitiesWidget } from "@/components/GoldenOpportunitiesWidget";
import { TopCompaniesWidget } from "@/components/TopCompaniesWidget";
import { TrendAnalyticsChart } from "@/components/TrendAnalyticsChart";
import { PeluangBadge } from "@/components/StatusBadge";

import {
  Building2,
  Users,
  Briefcase,
  RefreshCw,
  MapPin,
  Layers,
  ArrowUpRight,
  UserCheck
} from "lucide-react";

function Stat({ icon: Icon, label, value, href }: {
  icon: React.ElementType;
  label: string;
  value: number;
  href?: string;
}) {
  const content = (
    <div className="space-y-2 p-3 sm:p-5">
      <div className="flex items-center gap-2 text-xs sm:text-sm text-slate-400">
        <Icon className="size-4 text-indigo-300" />{label}
      </div>
      <p className="text-2xl sm:text-3xl font-bold tabular-nums">{value.toLocaleString("id-ID")}</p>
    </div>
  );
  return href ? <Link className="hover:bg-slate-800" href={href}>{content}</Link> : content;
}

/* ── Main Dashboard Page ─────────────────────────────────────── */
export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [selectedVacancy, setSelectedVacancy] = useState<Vacancy | null>(null);
  function refresh() {
    setLoading(true);
    setError("");
    setAttempt(previous => previous + 1);
  }

  useEffect(() => {
    let active = true;
    Promise.all([api.dashboard(), api.dashboardAnalytics("Semua Jurusan").catch(() => null)])
      .then(([summary, analysis]) => {
        if (!active) return;
        setData(summary);
        setAnalytics(analysis);
      })
      .catch(e => { if (active) setError(e instanceof Error ? e.message : "Gagal memuat data."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [attempt]);

  if (loading) {
    return (
      <div className="space-y-6 max-w-7xl mx-auto px-4 py-6 animate-pulse">
        <div className="h-12 w-full max-w-72 bg-slate-800/60 rounded-2xl" />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-32 bg-slate-800/40 rounded-2xl border border-slate-800/80" />
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-12 text-center">
        <div className="p-8 rounded-2xl border border-slate-800 bg-slate-900/90 max-w-md mx-auto ">
          <p className="text-rose-400 font-extrabold mb-2 text-base">Gagal Memuat Data Dashboard</p>
          <p className="text-xs text-slate-400 mb-5">{error}</p>
          <button
            onClick={refresh}
            className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold shadow-lg shadow-indigo-500/25 active:scale-95 transition-colors"
          >
            Coba Lagi
          </button>
        </div>
      </div>
    );
  }

  const d = data!;
  const vs = d.vacancy_stats;
  const as_ = d.application_summary;

  return (
    <div className="space-y-8 max-w-7xl mx-auto w-full pb-12 animate-fade-in">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Ringkasan magang</h1>
          {d.catalog && <div className="mt-2"><CatalogStatus info={d.catalog} /></div>}
        </div>
        <button onClick={refresh} className="btn-secondary inline-flex items-center gap-2">
          <RefreshCw size={15} /> Muat ulang
        </button>
      </header>
      <section aria-label="Statistik katalog" className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-slate-800 bg-slate-800 sm:grid-cols-2 xl:grid-cols-4 [&>*]:bg-slate-900">
        <Stat icon={Briefcase} label="Lowongan" value={vs.total_vacancies} href="/vacancies" />
        <Stat icon={Building2} label="Perusahaan" value={vs.total_perusahaan} href="/vacancies" />
        <Stat icon={Layers} label="Total kuota" value={vs.total_kuota} />
        <Stat icon={Users} label="Pendaftaran" value={vs.total_pendaftar} />
      </section>
      {!vs.total_vacancies && <p role="status" className="text-slate-400">Belum ada lowongan di katalog.</p>}
      {!analytics && <p role="status" className="text-amber-300">Analisis perusahaan dan peluang belum tersedia.</p>}

      {/* Golden Opportunities Widget */}
      {analytics?.golden_opportunities && analytics.golden_opportunities.length > 0 && (
        <GoldenOpportunitiesWidget
          vacancies={analytics.golden_opportunities}
          onSelectVacancy={(v) => setSelectedVacancy(v)}
        />
      )}

      {/* Top Companies & Trend Analytics Grid */}
      <div className="grid gap-6 lg:gap-8 xl:grid-cols-[repeat(auto-fit,minmax(min(100%,24rem),1fr))]">
        {analytics?.top_companies && (
          <TopCompaniesWidget companies={analytics.top_companies} />
        )}

        <TrendAnalyticsChart regions={vs.by_provinsi || []} />
      </div>

      {/* Local Catalog & Tracking Summary Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 lg:gap-8">
        {/* Left Side: Recent Vacancies */}
        <div className="xl:col-span-2 min-w-0 space-y-6">
          <div className="rounded-2xl border border-slate-800/90 bg-slate-900 p-5 sm:p-6  space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 border-b border-slate-800/80 pb-4">
              <div>
                <h3 className="text-base sm:text-lg font-extrabold text-slate-100 flex items-center gap-2.5 font-heading tracking-tight">
                  <Briefcase className="w-5 h-5 text-indigo-400 shrink-0" />
                  <span>Lowongan Terbaru dalam Katalog</span>
                </h3>
                <p className="text-xs text-slate-400 mt-1 font-medium leading-relaxed">
                  {d.recent_vacancies.length} lowongan terakhir yang ditambahkan
                </p>
              </div>
              <Link
                href="/vacancies"
                className="text-xs font-bold text-indigo-400 hover:text-indigo-300 flex items-center gap-1.5 whitespace-nowrap shrink-0 hover:underline"
              >
                Buka Katalog Lowongan <ArrowUpRight className="w-3.5 h-3.5 shrink-0" />
              </Link>
            </div>

            <div className="overflow-x-auto custom-scrollbar">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-800 text-slate-400 font-extrabold uppercase tracking-wider font-heading bg-slate-950/40">
                    <th className="py-3.5 px-4">Posisi</th>
                    <th className="py-3.5 px-4">Perusahaan</th>
                    <th className="py-3.5 px-4">Lokasi</th>
                    <th className="py-3.5 px-4 text-center">Kuota</th>
                    <th className="py-3.5 px-4 text-center">Peluang</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {d.recent_vacancies.map((v) => (
                    <tr
                      key={v.id}
                      className="hover:bg-slate-800/50 transition-colors group"
                    >
                      <td className="py-3.5 px-4 font-bold text-slate-100 max-w-[200px] truncate group-hover:text-indigo-300 transition-colors font-heading">
                        <button className="text-left hover:underline" onClick={() => setSelectedVacancy(v)}>{formatTitle(v.posisi)}</button>
                      </td>
                      <td className="py-3.5 px-4 text-slate-400 max-w-44 truncate font-medium">
                        {cleanText(v.nama_perusahaan)}
                      </td>
                      <td className="py-3.5 px-4 text-slate-300 whitespace-nowrap">
                        <span className="flex items-center gap-1.5 font-semibold">
                          <MapPin className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                          {formatLocation(v.nama_kabupaten || "Indonesia")}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-center font-bold text-slate-200 font-mono tabular-nums">{v.kuota}</td>
                      <td className="py-3.5 px-4 text-center whitespace-nowrap">
                        <PeluangBadge value={v.peluang_lolos} size="sm" />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Right Side: Status Pelacak Lamaran Saya */}
        <div className="space-y-6">
          <div className="rounded-2xl border border-slate-800/90 bg-gradient-to-b from-slate-900/95 to-slate-950/95 p-5 sm:p-6  space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 border-b border-slate-800/80 pb-4">
              <h3 className="text-base font-extrabold text-slate-100 flex items-center gap-2 font-heading tracking-tight">
                <UserCheck className="w-5 h-5 text-sky-400 shrink-0" />
                <span>Status Lamaran Saya</span>
              </h3>
              <Link
                href="/applications"
                className="text-xs font-bold text-indigo-400 hover:text-indigo-300 flex items-center gap-1.5 whitespace-nowrap shrink-0 hover:underline"
              >
                Kelola Lamaran <ArrowUpRight className="w-3.5 h-3.5 shrink-0" />
              </Link>
            </div>

            {d.tracker_connected ? (
              <dl className="space-y-3 text-sm">
                {Object.entries({
                  "Belum melamar": as_.belum_melamar,
                  Terkirim: as_.terkirim,
                  Shortlist: as_.shortlist,
                  Ditolak: as_.ditolak,
                  Dibatalkan: as_.dibatalkan ?? 0,
                }).map(([label, value]) => (
                  <div key={label} className="flex justify-between">
                    <dt className="text-slate-400">{label}</dt>
                    <dd className="font-semibold tabular-nums">{value}</dd>
                  </div>
                ))}
                <div className="flex justify-between border-t border-slate-800 pt-3 font-semibold">
                  <dt>Total dilacak</dt><dd className="tabular-nums">{as_.total}</dd>
                </div>
              </dl>
            ) : (
              <div className="space-y-3 text-sm">
                <p className="text-slate-400">Buka pelacak untuk melihat status lamaran Anda.</p>
                <Link className="inline-block font-semibold text-indigo-300 hover:underline" href="/settings">Masuk atau buat pelacak</Link>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Vacancy Detail Modal */}
      {selectedVacancy && <VacancyDetailModal vacancy={selectedVacancy} onClose={() => setSelectedVacancy(null)} />}
    </div>
  );
}
