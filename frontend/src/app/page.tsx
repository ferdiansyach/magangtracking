"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { api, cleanText } from "@/lib/api";
import type { DashboardData, Vacancy, AnalyticsData } from "@/types";
import { VacancyDetailModal } from "@/components/VacancyDetailModal";
import { GoldenOpportunitiesWidget } from "@/components/GoldenOpportunitiesWidget";
import { TopCompaniesWidget } from "@/components/TopCompaniesWidget";
import { TrendAnalyticsChart } from "@/components/TrendAnalyticsChart";

import {
  Building2,
  Users,
  Briefcase,
  TrendingUp,
  RefreshCw,
  MapPin,
  Layers,
  Sparkles,
  ArrowUpRight,
  Clock,
  UserCheck
} from "lucide-react";

/* ── Live Stat Card ───────────────────────────────────────────── */
function LiveStatCard({
  icon: Icon,
  label,
  value,
  badgeText = "LIVE",
  iconBg = "bg-blue-500/10 text-blue-400 border-blue-500/20",
  trend,
  href,
}: {
  icon: React.ElementType;
  label: string;
  value: string | number;
  badgeText?: string;
  iconBg?: string;
  trend?: string;
  href?: string;
}) {
  const CardBody = (
    <div className="relative p-5 rounded-2xl border border-slate-800/80 bg-gradient-to-b from-slate-900/90 via-slate-900/60 to-slate-950/90 hover:border-slate-700/80 hover:from-slate-800/80 hover:to-slate-900/80 transition-all duration-300 shadow-lg group overflow-hidden">
      <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-indigo-500/40 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />

      <div className="flex items-center justify-between mb-3">
        <div className={`p-2.5 rounded-xl border ${iconBg} shadow-sm transition-transform group-hover:scale-105`}>
          <Icon className="w-5 h-5" />
        </div>
        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold tracking-wider uppercase bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 shadow-sm flex items-center gap-1">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
          {badgeText}
        </span>
      </div>

      <p className="text-2xl sm:text-3xl font-extrabold text-slate-100 tracking-tight leading-none mb-1">
        {value}
      </p>
      <div className="flex items-center justify-between">
        <h3 className="text-xs font-semibold text-slate-400 group-hover:text-slate-200 transition-colors">
          {label}
        </h3>
        {trend && (
          <span className="text-[11px] font-medium text-emerald-400 flex items-center gap-0.5">
            <TrendingUp className="w-3 h-3" />
            {trend}
          </span>
        )}
      </div>
    </div>
  );

  if (href) {
    return <Link href={href}>{CardBody}</Link>;
  }
  return CardBody;
}

/* ── Peluang Badge ───────────────────────────────────────────── */
function PeluangBadge({ value }: { value: number }) {
  const pct = Math.round(value * 100);
  if (pct >= 70) {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
        Tinggi ({pct}%)
      </span>
    );
  }
  if (pct >= 40) {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-500/10 text-amber-400 border border-amber-500/30">
        <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
        Sedang ({pct}%)
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-slate-500/10 text-slate-400 border border-slate-500/30">
      <span className="w-1.5 h-1.5 rounded-full bg-slate-400" />
      Kecil ({pct}%)
    </span>
  );
}

/* ── Main Dashboard Page ─────────────────────────────────────── */
export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [scraping, setScraping] = useState(false);
  const [selectedVacancy, setSelectedVacancy] = useState<Vacancy | null>(null);

  const fetchDashboardData = async (showLoading = false) => {
    if (showLoading) setLoading(true);
    const account = typeof window !== "undefined" ? localStorage.getItem("maganghub_account") : null;
    try {
      const [dashRes, appSummaryRes, analyticsRes] = await Promise.all([
        api.dashboard(),
        account ? api.applicationSummary().catch(() => null) : Promise.resolve(null),
        api.dashboardAnalytics("Semua Jurusan").catch(() => null),
      ]);

      if (!account) {
        dashRes.application_summary = {
          total: 0,
          belum_melamar: 0,
          terkirim: 0,
          shortlist: 0,
          ditolak: 0,
          dibatalkan: 0,
          avg_peluang: 0,
        };
      } else if (appSummaryRes) {
        dashRes.application_summary = appSummaryRes;
      }
      setData(dashRes);
      if (analyticsRes) setAnalytics(analyticsRes);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Gagal memuat data dashboard");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let ignore = false;
    async function loadInitialData() {
      const account = typeof window !== "undefined" ? localStorage.getItem("maganghub_account") : null;
      try {
        const [dashRes, appSummaryRes, analyticsRes] = await Promise.all([
          api.dashboard(),
          account ? api.applicationSummary().catch(() => null) : Promise.resolve(null),
          api.dashboardAnalytics("Semua Jurusan").catch(() => null),
        ]);

        if (!ignore) {
          if (!account) {
            dashRes.application_summary = {
              total: 0,
              belum_melamar: 0,
              terkirim: 0,
              shortlist: 0,
              ditolak: 0,
              dibatalkan: 0,
              avg_peluang: 0,
            };
          } else if (appSummaryRes) {
            dashRes.application_summary = appSummaryRes;
          }
          setData(dashRes);
          if (analyticsRes) setAnalytics(analyticsRes);
        }
      } catch (e: unknown) {
        if (!ignore) {
          setError(e instanceof Error ? e.message : "Gagal memuat data dashboard");
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    }

    loadInitialData();
    return () => {
      ignore = true;
    };
  }, []);

  const triggerScrape = async () => {
    setScraping(true);
    try {
      await api.triggerScrape("", "mulaimagang");
    } catch {
      // ignore
    }
    setTimeout(() => {
      fetchDashboardData();
      setScraping(false);
    }, 3000);
  };

  if (loading) {
    return (
      <div className="space-y-6 max-w-7xl mx-auto px-4 py-6 animate-pulse">
        <div className="h-10 w-64 bg-slate-800/60 rounded-xl" />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 bg-slate-800/40 rounded-2xl border border-slate-800" />
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-12 text-center">
        <div className="p-8 rounded-2xl border border-slate-800 bg-slate-900/80 max-w-md mx-auto">
          <p className="text-rose-400 font-bold mb-2">Gagal Memuat Data Dashboard</p>
          <p className="text-xs text-slate-400 mb-4">{error}</p>
          <button
            onClick={() => fetchDashboardData(true)}
            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-semibold shadow-lg transition-all"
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

  const lastSyncDate = d.last_scrape?.finished_at
    ? new Date(d.last_scrape.finished_at).toLocaleString("id-ID", {
        day: "numeric",
        month: "long",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "Live Sync Active";

  return (
    <div className="space-y-8 max-w-7xl mx-auto px-4 py-6">
      {/* Dashboard Top Title & Live Sync Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-3xl font-black text-slate-100 tracking-tight">Statistik MagangHub</h1>
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
              Official Kemnaker Data
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            Data real-time program magang resmi Kementerian Ketenagakerjaan RI (Kemnaker)
          </p>
        </div>

        {/* Sync Controls */}
        <div className="flex items-center gap-3">
          <div className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900/90 border border-slate-800 text-xs text-slate-400 font-medium">
            <Clock className="w-3.5 h-3.5 text-indigo-400" />
            <span>Terakhir diperbarui: <strong className="text-slate-200">{lastSyncDate}</strong></span>
          </div>

          <button
            onClick={triggerScrape}
            disabled={scraping}
            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-semibold shadow-lg shadow-indigo-500/20 disabled:opacity-50 transition-all flex items-center gap-2"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${scraping ? "animate-spin" : ""}`} />
            {scraping ? "Sinkronisasi..." : "Segarkan Data Live"}
          </button>
        </div>
      </div>

      {/* Live Catalog Statistics Grid */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-amber-400" />
            Ringkasan Statistik Real-Time Katalog
          </h2>
          <span className="text-xs text-indigo-400 font-semibold bg-indigo-500/10 px-2.5 py-1 rounded-full border border-indigo-500/20">
            Terhubung dengan {vs.total_vacancies.toLocaleString("id-ID")} Lowongan
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          <LiveStatCard
            icon={Building2}
            label="Perusahaan Terdaftar"
            value={(vs.total_perusahaan || 0).toLocaleString("id-ID")}
            badgeText="REALTIME"
            iconBg="bg-blue-500/10 text-blue-400 border-blue-500/20"
            href="/vacancies"
          />
          <LiveStatCard
            icon={Briefcase}
            label="Total Lowongan Aktif"
            value={vs.total_vacancies.toLocaleString("id-ID")}
            badgeText="REALTIME"
            iconBg="bg-amber-500/10 text-amber-400 border-amber-500/20"
            href="/vacancies"
          />
          <LiveStatCard
            icon={Layers}
            label="Total Kuota Magang"
            value={(vs.total_kuota || 0).toLocaleString("id-ID")}
            badgeText="REALTIME"
            iconBg="bg-indigo-500/10 text-indigo-400 border-indigo-500/20"
          />
          <LiveStatCard
            icon={Users}
            label="Total Pendaftar Magang"
            value={(vs.total_pendaftar || 0).toLocaleString("id-ID")}
            badgeText="REALTIME"
            iconBg="bg-sky-500/10 text-sky-400 border-sky-500/20"
          />
        </div>
      </div>



      {/* FITUR 2: Golden Opportunities Widget */}
      {analytics?.golden_opportunities && analytics.golden_opportunities.length > 0 && (
        <GoldenOpportunitiesWidget
          vacancies={analytics.golden_opportunities}
          onSelectVacancy={(v) => setSelectedVacancy(v)}
        />
      )}

      {/* FITUR 3 & 4: Top Companies & Trend Analytics Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {analytics?.top_companies && (
          <TopCompaniesWidget companies={analytics.top_companies} />
        )}

        <TrendAnalyticsChart regions={vs.by_provinsi || []} />
      </div>

      {/* Local Catalog & Tracking Summary Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Side: Recent Vacancies */}
        <div className="lg:col-span-2 space-y-6">
          <div className="rounded-2xl border border-slate-800/80 bg-slate-900/80 p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-100 flex items-center gap-2">
                  <Briefcase className="w-4 h-4 text-indigo-400" />
                  Lowongan Terbaru dalam Katalog
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Menampilkan {vs.total_vacancies.toLocaleString("id-ID")} lowongan aktif tersimpan
                </p>
              </div>
              <Link
                href="/vacancies"
                className="text-xs font-semibold text-indigo-400 hover:text-indigo-300 flex items-center gap-1"
              >
                Lihat Semua <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-800 text-slate-400 font-bold uppercase tracking-wider">
                    <th className="py-3 px-3">Posisi</th>
                    <th className="py-3 px-3">Perusahaan</th>
                    <th className="py-3 px-3">Lokasi</th>
                    <th className="py-3 px-3 text-center">Kuota</th>
                    <th className="py-3 px-3 text-center">Peluang</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {d.recent_vacancies.map((v) => (
                    <tr
                      key={v.id}
                      onClick={() => setSelectedVacancy(v)}
                      className="hover:bg-slate-800/50 cursor-pointer transition-colors"
                    >
                      <td className="py-3 px-3 font-semibold text-slate-100 max-w-[180px] truncate">
                        {cleanText(v.posisi)}
                      </td>
                      <td className="py-3 px-3 text-slate-400 max-w-[160px] truncate">
                        {cleanText(v.nama_perusahaan)}
                      </td>
                      <td className="py-3 px-3 text-slate-300">
                        <span className="flex items-center gap-1">
                          <MapPin className="w-3 h-3 text-indigo-400 shrink-0" />
                          {v.nama_kabupaten || "Indonesia"}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-center font-semibold text-slate-200">{v.kuota}</td>
                      <td className="py-3 px-3 text-center">
                        <PeluangBadge value={v.peluang_lolos} />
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
          <div className="rounded-2xl border border-slate-800/80 bg-slate-900/80 p-6 shadow-xl space-y-5">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-100 flex items-center gap-2">
                <UserCheck className="w-4 h-4 text-sky-400" />
                Status Lamaran Saya
              </h3>
              <Link
                href="/applications"
                className="text-xs font-semibold text-indigo-400 hover:text-indigo-300 flex items-center gap-1"
              >
                Kelola <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="space-y-4 text-xs">
              <div>
                <div className="flex justify-between items-center mb-1">
                  <span className="text-slate-400 font-medium">Lamaran Terkirim</span>
                  <span className="font-bold text-blue-400">{as_.terkirim}</span>
                </div>
                <div className="w-full bg-slate-800 rounded-full h-2">
                  <div
                    className="bg-blue-500 h-2 rounded-full transition-all duration-500"
                    style={{ width: `${Math.min(100, (as_.terkirim / (as_.total || 1)) * 100)}%` }}
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between items-center mb-1">
                  <span className="text-slate-400 font-medium">Shortlist / Lolos</span>
                  <span className="font-bold text-emerald-400">{as_.shortlist}</span>
                </div>
                <div className="w-full bg-slate-800 rounded-full h-2">
                  <div
                    className="bg-emerald-500 h-2 rounded-full transition-all duration-500"
                    style={{ width: `${Math.min(100, (as_.shortlist / (as_.total || 1)) * 100)}%` }}
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between items-center mb-1">
                  <span className="text-slate-400 font-medium">Ditolak HR</span>
                  <span className="font-bold text-rose-400">{as_.ditolak}</span>
                </div>
                <div className="w-full bg-slate-800 rounded-full h-2">
                  <div
                    className="bg-rose-500 h-2 rounded-full transition-all duration-500"
                    style={{ width: `${Math.min(100, (as_.ditolak / (as_.total || 1)) * 100)}%` }}
                  />
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-800/80 flex items-center justify-between text-xs text-slate-400">
              <span>Total Lowongan Dilacak:</span>
              <span className="font-bold text-slate-100">{as_.total} Lowongan</span>
            </div>
          </div>
        </div>
      </div>

      {/* Vacancy Detail Modal */}
      <VacancyDetailModal
        vacancy={selectedVacancy}
        onClose={() => setSelectedVacancy(null)}
      />
    </div>
  );
}
