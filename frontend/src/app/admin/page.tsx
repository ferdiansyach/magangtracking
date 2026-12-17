"use client";

import { useEffect, useState, useCallback } from "react";
import { formatWIB } from "@/components/CatalogStatus";
import { Dialog } from "@/components/Dialog";
import { api, ApiError } from "@/lib/api";
import type { ScrapeCleanupPreview, ScrapeConfig, ScrapeLog } from "@/types";
import {
  ShieldCheck,
  RefreshCw,
  LogOut,
  Database,
  Play,
  CheckCircle2,
  AlertCircle,
  Clock,
  Trash2,
  AlertTriangle,
  Calendar,
  Sparkles,
} from "lucide-react";

/* ── Super Admin Control Panel ─────────────────────────────────── */
export default function AdminPage() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [pinInput, setPinInput] = useState("");
  const [pinError, setPinError] = useState("");
  const [verifying, setVerifying] = useState(false);

  const [configs, setConfigs] = useState<ScrapeConfig[]>([]);
  const [logs, setLogs] = useState<ScrapeLog[]>([]);
  const [loading, setLoading] = useState(false);
  const [scraping, setScraping] = useState(false);
  const [scrapeMsg, setScrapeMsg] = useState("");
  const running = logs.find(log => log.kode_provinsi !== "CLEANUP")?.status === "RUNNING";

  // Scrape Cleanup State
  const [retentionDays, setRetentionDays] = useState<number>(30);
  const [deleteVacancies, setDeleteVacancies] = useState<boolean>(true);
  const [deleteLogs, setDeleteLogs] = useState<boolean>(true);


  const [previewLoading, setPreviewLoading] = useState<boolean>(false);
  const [previewData, setPreviewData] = useState<ScrapeCleanupPreview | null>(null);

  const [confirmModalOpen, setConfirmModalOpen] = useState<boolean>(false);
  const [cleanupLoading, setCleanupLoading] = useState<boolean>(false);
  const [cleanupStatus, setCleanupStatus] = useState<{ type: "success" | "error"; message: string } | null>(null);

  const fetchAdminData = useCallback(async () => {
    const requestedSession = sessionStorage.getItem("admin_token");
    setLoading(true);
    try {
      const [c, l] = await Promise.all([
        api.scrapeConfigs(),
        api.scrapeLogs(),
      ]);
      if (!requestedSession || sessionStorage.getItem("admin_token") !== requestedSession) return;
      const rawConfigs = Array.isArray(c) ? c : [];
      const uniqueConfigs: ScrapeConfig[] = [];
      const seenKodes = new Set<string>();
      for (const item of rawConfigs) {
        const kode = item.kode_provinsi || "ALL";
        if (!seenKodes.has(kode)) {
          seenKodes.add(kode);
          uniqueConfigs.push({
            ...item,
            kode_provinsi: kode,
            nama_provinsi: item.nama_provinsi || "Semua Provinsi (Nasional)",
          });
        }
      }
      setConfigs(uniqueConfigs);
      setLogs(Array.isArray(l) ? l : []);
      setIsAuthenticated(true);
    } catch (e: unknown) {
      if (sessionStorage.getItem("admin_token") && sessionStorage.getItem("admin_token") !== requestedSession) return;
      setIsAuthenticated(false);
      if (e instanceof ApiError && e.status === 401) {
        setPinError("Sesi admin telah berakhir.");
      } else setPinError(e instanceof Error ? e.message : "Data admin tidak dapat dimuat.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const savedToken = typeof window !== "undefined" ? sessionStorage.getItem("admin_token") : null;
    if (savedToken) {
      let isMounted = true;
      Promise.resolve().then(() => {
        if (isMounted) fetchAdminData();
      });
      return () => { isMounted = false; };
    }
  }, [fetchAdminData]);

  useEffect(() => {
    if (!running || !isAuthenticated) return;
    const timer = window.setInterval(() => {
      api.scrapeLogs().then(latest => {
        setLogs(latest);
        const current = latest.find(log => log.kode_provinsi !== "CLEANUP");
        if (current && current.status !== "RUNNING") {
          setScrapeMsg(current.status === "FAILED" ? current.error_message : `Impor selesai. ${current.new_vacancies} baru, ${current.updated_vacancies} diperbarui.`);
          void fetchAdminData();
        }
      }).catch((e) => {
        if (e instanceof ApiError && e.status === 401) setIsAuthenticated(false);
        setScrapeMsg("Riwayat impor tidak dapat dimuat.");
      });
    }, 5000);
    return () => window.clearInterval(timer);
  }, [running, isAuthenticated, fetchAdminData]);

  const handleVerifyPIN = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pinInput.trim()) return;

    setVerifying(true);
    setPinError("");

    try {
      const res = await api.adminLogin(pinInput.trim());
      if (res.token) {
        sessionStorage.setItem("admin_token", res.token);
        sessionStorage.removeItem("admin_pin");
        setPinInput("");
        await fetchAdminData();
      }
    } catch (e: unknown) {
      sessionStorage.removeItem("admin_token");
      sessionStorage.removeItem("admin_pin");
      setIsAuthenticated(false);
      setPinError(e instanceof Error ? e.message : "❌ PIN Super Admin Salah! Akses Ditolak.");
    } finally {
      setVerifying(false);
    }
  };

  const handleAdminLogout = async () => {
    let logoutError = "";
    try {
      await api.adminLogout();
    } catch {
      logoutError = "Sesi lokal ditutup. Pencabutan sesi di server belum terkonfirmasi.";
    }
    sessionStorage.removeItem("admin_token");
    sessionStorage.removeItem("admin_pin");
    setIsAuthenticated(false);
    setPinInput("");
    setPinError(logoutError);
    setConfigs([]);
    setLogs([]);
    setPreviewData(null);
    setConfirmModalOpen(false);
    setScrapeMsg("");
    setCleanupStatus(null);
  };

  const toggleActive = async (cfg: ScrapeConfig) => {
    try {
      await api.updateScrapeConfig(cfg.id, { is_active: !cfg.is_active });
      fetchAdminData();
    } catch {
      setScrapeMsg("Konfigurasi gagal disimpan.");
    }
  };

  const triggerScrape = async (kode_provinsi = "") => {
    setScraping(true);
    setScrapeMsg("");
    try {
      const res = await api.triggerScrape(kode_provinsi, "explorer");
      setScrapeMsg(res.message);
    } catch (e: unknown) {
      setScrapeMsg(e instanceof Error ? e.message : "Gagal memulai impor");
    }
    await fetchAdminData();
    setScraping(false);
  };

  const handlePreviewCleanup = async () => {
    setPreviewData(null);
    setPreviewLoading(true);
    setCleanupStatus(null);
    try {
      const res = await api.previewScrapeCleanup({
        older_than_days: retentionDays,
        keep_applied: true,
        delete_vacancies: deleteVacancies,
        delete_logs: deleteLogs,
      });
      setPreviewData(res);
    } catch (err: unknown) {
      setCleanupStatus({
        type: "error",
        message: err instanceof Error ? err.message : "Gagal memuat preview estimasi pembersihan.",
      });
    } finally {
      setPreviewLoading(false);
    }
  };

  const handleExecuteCleanup = async () => {
    if (!previewData || previewLoading) return;
    setCleanupLoading(true);
    setCleanupStatus(null);
    try {
      const res = await api.executeScrapeCleanup({
        older_than_days: retentionDays,
        keep_applied: true,
        delete_vacancies: deleteVacancies,
        delete_logs: deleteLogs,
      });
      setCleanupStatus({
        type: "success",
        message: res.message || "Pembersihan data lama berhasil dieksekusi!",
      });
      setConfirmModalOpen(false);
      setPreviewData(null);
      fetchAdminData();
    } catch (err: unknown) {
      setCleanupStatus({
        type: "error",
        message: err instanceof Error ? err.message : "Gagal mengeksekusi pembersihan data lama.",
      });
    } finally {
      setConfirmModalOpen(false);
      setCleanupLoading(false);
    }
  };

  const renderStatusBadge = (status: string) => {
    switch (status) {
      case "SUCCESS":
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 font-mono">
            <CheckCircle2 className="w-3.5 h-3.5" /> SUCCESS
          </span>
        );
      case "RUNNING":
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-amber-500/15 text-amber-400 border border-amber-500/30 font-mono">
            <RefreshCw className="w-3.5 h-3.5 animate-spin" /> RUNNING
          </span>
        );
      case "FAILED":
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-rose-500/15 text-rose-400 border border-rose-500/30 font-mono">
            <AlertCircle className="w-3.5 h-3.5" /> FAILED
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-slate-800 text-slate-400 border border-slate-700 font-mono">
            {status}
          </span>
        );
    }
  };

  /* 🔒 PIN Verification Modal Screen */
  if (!isAuthenticated) {
    return (
      <div className="min-h-[80vh] flex items-center justify-center p-4">
        <div className="glass-card max-w-md w-full p-8 rounded-3xl border border-slate-800/90  bg-slate-950/95 text-center space-y-6 ">
          <div className="w-16 h-16 rounded-2xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400 mx-auto shadow-lg shadow-amber-500/10">
            <ShieldCheck className="w-8 h-8" />
          </div>
          <div>
            <h1 className="text-xl font-extrabold text-slate-100 tracking-tight font-heading">Verifikasi Super Admin</h1>
            <p className="text-xs text-slate-400 mt-1">
              Area ini dilindungi. Masukkan PIN Super Admin untuk mengakses pengelolaan katalog dan riwayat impor.
            </p>
          </div>

          <form onSubmit={handleVerifyPIN} className="space-y-4 text-left">
            <div>
              <label htmlFor="admin-pin" className="text-[11px] font-extrabold text-slate-300 uppercase tracking-wider block mb-1.5 font-heading">
                PIN Super Admin
              </label>
              <input
                id="admin-pin" type="password" autoComplete="current-password"
                placeholder="Masukkan PIN Admin..."
                value={pinInput}
                onChange={(e) => setPinInput(e.target.value)}
                className="w-full px-4 py-3 rounded-xl bg-slate-900 border border-slate-800 text-slate-100 text-sm font-mono tracking-widest  focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 transition-colors placeholder:text-slate-600"
              />
            </div>

            {pinError && (
              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/25 text-rose-400 text-xs font-semibold flex items-center gap-2">
                {pinError}
              </div>
            )}

            <button
              type="submit"
              disabled={verifying || !pinInput.trim()}
              className="w-full py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-xs uppercase tracking-wider transition-colors shadow-lg shadow-amber-500/25 disabled:opacity-50 active:scale-95 flex items-center justify-center gap-2 cursor-pointer font-heading"
            >
              {verifying && <RefreshCw className="animate-spin w-4 h-4" />}
              {verifying ? "Verifikasi PIN..." : "Buka Panel Admin"}
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-fade-in max-w-7xl mx-auto w-full pb-12">
      {/* 1. Header Banner */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 p-6 rounded-2xl bg-slate-900 border border-amber-500/30   relative overflow-hidden">
        <div className="absolute top-0 right-0 w-80 h-80 bg-amber-500/5 rounded-full blur-3xl pointer-events-none" />

        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400 shrink-0 shadow-md">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-xl sm:text-2xl font-extrabold text-amber-200 tracking-tight font-heading">
                Panel Kontrol Super Admin
              </h1>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-amber-500/20 text-amber-300 border border-amber-500/40 font-mono">
                Sesi aktif
              </span>
            </div>
            <p className="text-xs sm:text-sm text-slate-400 mt-1">
              Kelola impor lowongan dan retensi data.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 shrink-0 flex-wrap">
          <button
            onClick={() => triggerScrape()}
            disabled={scraping || running}
            className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-xs tracking-wide transition-colors shadow-lg shadow-amber-500/25 disabled:opacity-50 active:scale-95 flex items-center gap-2 cursor-pointer font-heading"
          >
            <RefreshCw className={`w-4 h-4 ${scraping ? "animate-spin" : ""}`} />
            {scraping ? "Memulai impor…" : running ? "Impor berjalan…" : "Impor arsip"}
          </button>
          <button
            onClick={handleAdminLogout}
            className="px-4 py-2.5 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/30 text-xs font-bold transition-colors active:scale-95 flex items-center gap-1.5 cursor-pointer font-heading"
          >
            <LogOut className="w-4 h-4" /> Keluar Admin
          </button>
        </div>
      </div>

      {scrapeMsg && <p role="status" className="text-sm text-slate-200">{scrapeMsg}</p>}
      <p className="text-sm leading-relaxed text-slate-400">
        Impor mengambil arsip publik dari <a className="text-indigo-300 underline" href="https://maganghub.ngerti.in/api-docs" target="_blank" rel="noopener noreferrer">MagangHub Explorer</a>.
        Setiap impor melanjutkan halaman terakhir yang berhasil disimpan. Setelah halaman terakhir, impor berikutnya kembali ke halaman pertama.
      </p>

      {/* 3. Data Cleanup & Retention Control Card */}
      <div className="rounded-2xl border border-rose-500/25 bg-slate-900 p-6  relative overflow-hidden ">
        <div className="absolute top-0 right-0 w-72 h-72 bg-rose-500/5 rounded-full blur-3xl pointer-events-none" />

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-5 border-b border-slate-800/80">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-rose-500/15 border border-rose-500/30 flex items-center justify-center text-rose-400 shrink-0 shadow-md">
              <Trash2 className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm font-extrabold uppercase tracking-wider text-rose-200 font-heading flex items-center gap-2">
                Retensi data katalog
                <span className="px-2 py-0.5 rounded-full text-[9px] font-black bg-rose-500/20 text-rose-300 border border-rose-500/30 font-mono">
                  MAINTENANCE
                </span>
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Hapus data historis lowongan dan log usang untuk mengoptimalkan ruang database dan menjaga performa sistem.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => handlePreviewCleanup()}
              disabled={previewLoading || (!deleteVacancies && !deleteLogs)}
              className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold transition-colors border border-slate-700/80 flex items-center gap-2 active:scale-95 disabled:opacity-40 cursor-pointer font-heading shadow-sm"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${previewLoading ? "animate-spin" : ""}`} />
              {previewLoading ? "Menghitung..." : "Cek Estimasi Data"}
            </button>
            <button
              type="button"
              onClick={() => setConfirmModalOpen(true)}
              disabled={cleanupLoading || previewLoading || !previewData || (!previewData.vacancies_to_delete && !previewData.logs_to_delete)}
              className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-extrabold transition-colors shadow-lg shadow-rose-600/20 flex items-center gap-1.5 active:scale-95 disabled:opacity-40 cursor-pointer font-heading"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Bersihkan Data Lama
            </button>
          </div>
        </div>

        {/* Feedback Alert */}
        {cleanupStatus && (
          <div
            className={`mt-4 p-4 rounded-xl text-xs flex items-center gap-2.5 font-semibold ${
              cleanupStatus.type === "success"
                ? "bg-emerald-500/10 text-emerald-300 border border-emerald-500/25"
                : "bg-rose-500/10 text-rose-300 border border-rose-500/25"
            }`}
          >
            {cleanupStatus.type === "success" ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
            )}
            <span>{cleanupStatus.message}</span>
          </div>
        )}

        {/* Controls: Retention Pills & Checkboxes */}
        <div className="mt-5 grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Retention Period Selection */}
          <div className="lg:col-span-7 space-y-2.5">
            <label className="text-[11px] font-extrabold uppercase tracking-wider text-slate-300 font-heading flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-rose-400" />
              Usia minimum data
            </label>
            <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
              {[
                { days: 7, label: "7 Hari" },
                { days: 14, label: "14 Hari" },
                { days: 30, label: "30 Hari", recommended: true },
                { days: 60, label: "60 Hari" },
                { days: 90, label: "90 Hari" },
              ].map((opt) => {
                const isSelected = retentionDays === opt.days;
                return (
                  <button
                    key={opt.days} disabled={previewLoading} aria-pressed={isSelected}
                    type="button"
                    onClick={() => {
                      setRetentionDays(opt.days);
                      setPreviewData(null);
                    }}
                    className={`py-2 px-2 rounded-xl text-xs font-extrabold transition-colors border text-center flex flex-col items-center justify-center gap-0.5 cursor-pointer active:scale-95 ${
                      isSelected
                        ? "bg-rose-500/20 border-rose-500 text-rose-200 shadow-md shadow-rose-500/10"
                        : "bg-slate-950/60 border-slate-800 text-slate-400 hover:bg-slate-900 hover:text-slate-200"
                    }`}
                  >
                    <span>{opt.label}</span>
                    {opt.recommended && (
                      <span className="text-[9px] text-rose-400 font-normal scale-90 -mt-0.5">Default</span>
                    )}
                  </button>
                );
              })}
            </div>
            <p className="text-[11px] text-slate-400">
              {retentionDays > 0
                ? `Data impor yang diperoleh lebih dari ${retentionDays} hari yang lalu akan ditargetkan untuk dihapus.`
                : "Semua data impor tanpa batasan umur akan ditargetkan untuk dihapus."}
            </p>
          </div>

          {/* Targets & Protection Toggle */}
          <div className="lg:col-span-5 space-y-3.5 bg-slate-950/50 p-4 rounded-xl border border-slate-800/80">
            <label className="text-[11px] font-extrabold uppercase tracking-wider text-slate-300 font-heading block">
              Data yang dibersihkan
            </label>

            <div className="space-y-2">
              <label className="flex items-center gap-2.5 text-xs text-slate-300 cursor-pointer select-none">
                <input
                  type="checkbox" disabled={previewLoading}
                  checked={deleteVacancies}
                  onChange={(e) => {
                    setDeleteVacancies(e.target.checked);
                    setPreviewData(null);
                  }}
                  className="w-4 h-4 rounded border-slate-700 bg-slate-900 text-rose-500 focus:ring-rose-500/30 accent-rose-500"
                />
                <span className="font-semibold">Hapus lowongan lama</span>
              </label>

              <label className="flex items-center gap-2.5 text-xs text-slate-300 cursor-pointer select-none">
                <input
                  type="checkbox" disabled={previewLoading}
                  checked={deleteLogs}
                  onChange={(e) => {
                    setDeleteLogs(e.target.checked);
                    setPreviewData(null);
                  }}
                  className="w-4 h-4 rounded border-slate-700 bg-slate-900 text-rose-500 focus:ring-rose-500/30 accent-rose-500"
                />
                <span className="font-semibold">Hapus riwayat impor lama</span>
              </label>
            </div>

            <p className="text-xs leading-relaxed text-emerald-300">Lowongan yang dilacak pengguna selalu dilindungi.</p>
          </div>
        </div>

        {/* Preview Stat Cards */}
        {previewData && (
          <div className="mt-5 p-4 rounded-xl bg-slate-950/70 border border-slate-800 space-y-3 animate-fade-in">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <span className="text-xs font-bold text-slate-300 font-heading flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                Estimasi Hasil Pembersihan:
              </span>
              <span className="text-[11px] text-slate-400 font-mono">
                Batas Tanggal: {new Date(previewData.cutoff_date).toLocaleDateString("id-ID", { dateStyle: "medium" })}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/25">
                <div className="text-[10px] uppercase font-bold text-rose-300 font-mono">Lowongan Dihapus</div>
                <div className="text-xl font-black text-rose-200 mt-0.5 font-mono tabular-nums">
                  {previewData.vacancies_to_delete.toLocaleString("id-ID")}
                </div>
                <div className="text-[10px] text-slate-400 mt-0.5">
                  Dari total {previewData.total_vacancies_matched.toLocaleString("id-ID")} lowongan cocok
                </div>
              </div>

              <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/25">
                <div className="text-[10px] uppercase font-bold text-emerald-300 font-mono">Lowongan Dilindungi</div>
                <div className="text-xl font-black text-emerald-200 mt-0.5 font-mono tabular-nums">
                  {previewData.protected_vacancies.toLocaleString("id-ID")}
                </div>
                <div className="text-[10px] text-slate-400 mt-0.5">
                  Dilindungi
                </div>
              </div>

              <div className="p-3 rounded-xl bg-sky-500/10 border border-sky-500/25">
                <div className="text-[10px] uppercase font-bold text-sky-300 font-mono">Log Dihapus</div>
                <div className="text-xl font-black text-sky-200 mt-0.5 font-mono tabular-nums">
                  {previewData.logs_to_delete.toLocaleString("id-ID")}
                </div>
                <div className="text-[10px] text-slate-400 mt-0.5">
                  Riwayat impor lama
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* 4. Province import configuration */}
      <div className="rounded-2xl border border-slate-800/90 bg-slate-900/90  overflow-hidden">
        <div className="p-5 border-b border-slate-800/80 bg-slate-950/50 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-extrabold uppercase tracking-wider text-slate-200 flex items-center gap-2 font-heading">
              <Database className="w-4 h-4 text-amber-400" />
              Sumber Data — Konfigurasi Provinsi
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Jika Nasional aktif, impor gabungan hanya menjalankan konfigurasi Nasional. Nonaktifkan untuk memilih provinsi satu per satu.
            </p>
          </div>
          <span className="text-xs text-slate-400 font-mono tabular-nums bg-slate-800/60 px-3 py-1 rounded-full border border-slate-700/60 self-start sm:self-auto font-semibold whitespace-nowrap shrink-0">
            {configs.length} Provinsi Tersedia
          </span>
        </div>

        <div className="overflow-x-auto custom-scrollbar max-h-[420px]">
          {loading ? (
            <div className="p-12 text-center text-xs text-slate-400 animate-pulse font-semibold">
              Memuat konfigurasi provinsi...
            </div>
          ) : configs.length === 0 ? (
            <div className="p-12 text-center text-slate-400 text-xs font-semibold">
              Belum ada konfigurasi provinsi.
            </div>
          ) : (
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400 font-extrabold uppercase tracking-wider bg-slate-950/70 font-heading">
                  <th className="py-3.5 px-4 w-20 text-center">Status</th>
                  <th className="py-3.5 px-4 w-28">Kode</th>
                  <th className="py-3.5 px-4">Nama Provinsi</th>
                  <th className="py-3.5 px-4 w-28 text-center">Jeda</th>
                  <th className="py-3.5 px-4 w-28 text-center">Batas halaman</th>
                  <th className="py-3.5 px-4 text-center">Halaman berikutnya</th>
                  <th className="py-3.5 px-4 w-32 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {configs.map((cfg) => (
                  <tr key={cfg.id} className="hover:bg-slate-800/40 transition-colors">
                    <td className="py-3.5 px-4 text-center">
                      <button
                        aria-pressed={cfg.is_active} aria-label={`Aktifkan impor ${cfg.nama_provinsi}`} onClick={() => toggleActive(cfg)}
                        className={`w-11 h-6 rounded-full transition-colors relative inline-block cursor-pointer border ${
                          cfg.is_active
                            ? "bg-amber-500 border-amber-400 shadow-md shadow-amber-500/20"
                            : "bg-slate-800 border-slate-700"
                        }`}
                        title={cfg.is_active ? "Matikan Impor" : "Aktifkan Impor"}
                      >
                        <div
                          className={`w-4 h-4 rounded-full bg-slate-950 absolute top-0.5 transition-colors ${
                            cfg.is_active ? "left-6" : "left-1"
                          }`}
                        />
                      </button>
                    </td>
                    <td className="py-3.5 px-4 font-mono font-bold whitespace-nowrap">
                      <span className="px-2 py-0.5 rounded-md bg-indigo-500/10 text-indigo-300 border border-indigo-500/25 text-[11px]">
                        {cfg.kode_provinsi || "ALL"}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 font-bold text-slate-100 font-heading">
                      {cfg.nama_provinsi || "Semua Provinsi (Nasional)"}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap text-center font-mono tabular-nums text-slate-400 font-semibold">
                      {cfg.delay_seconds}s
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap text-center font-mono tabular-nums text-slate-400 font-semibold">
                      {cfg.max_pages}
                    </td>
                    <td className="px-4 py-3.5 text-center font-mono text-slate-300">
                      {cfg.next_page || 1}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <button
                        onClick={() => triggerScrape(cfg.kode_provinsi)}
                        disabled={scraping || running || !cfg.is_active}
                        className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-indigo-600 text-slate-200 hover:text-white text-xs font-bold disabled:opacity-30 transition-colors flex items-center gap-1 ml-auto cursor-pointer active:scale-95"
                      >
                        <Play className="w-3 h-3 fill-current" /> Impor
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* 5. Import history */}
      <div className="rounded-2xl border border-slate-800/90 bg-slate-900/90  overflow-hidden">
        <div className="p-5 border-b border-slate-800/80 bg-slate-950/50 flex items-center justify-between">
          <h2 className="text-sm font-extrabold uppercase tracking-wider text-slate-200 flex items-center gap-2 font-heading">
            <Clock className="w-4 h-4 text-indigo-400" />
            Riwayat impor
          </h2>
          <span className="text-xs text-slate-400 font-mono tabular-nums bg-slate-800/60 px-3 py-1 rounded-full border border-slate-700/60 font-semibold">
            {logs.length} catatan
          </span>
        </div>

        <div className="overflow-x-auto custom-scrollbar">
          {loading ? (
            <div className="p-12 text-center text-xs text-slate-400 animate-pulse font-semibold">
              Memuat riwayat impor...
            </div>
          ) : logs.length === 0 ? (
            <div className="p-12 text-center text-slate-400 text-xs font-semibold">
              Belum ada riwayat impor.
            </div>
          ) : (
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400 font-extrabold uppercase tracking-wider bg-slate-950/70 font-heading">
                  <th className="py-3.5 px-4 w-36 whitespace-nowrap">Status</th>
                  <th className="py-3.5 px-4 w-28 whitespace-nowrap">Provinsi</th>
                  <th className="py-3.5 px-4 w-44 whitespace-nowrap">Mulai</th>
                  <th className="py-3.5 px-4 w-44 whitespace-nowrap">Selesai</th>
                  <th className="py-3.5 px-4 w-24 text-center whitespace-nowrap">Total</th>
                  <th className="py-3.5 px-4 w-24 text-center whitespace-nowrap">Baru</th>
                  <th className="py-3.5 px-4 w-24 text-center whitespace-nowrap">Diperbarui</th>
                  <th className="py-3.5 px-4">Keterangan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {logs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-800/40 transition-colors">
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      {renderStatusBadge(log.status)}
                    </td>
                    <td className="py-3.5 px-4 text-slate-300 font-mono font-bold whitespace-nowrap">
                      {log.kode_provinsi || "ALL"}
                    </td>
                    <td className="py-3.5 px-4 text-slate-400 font-mono tabular-nums whitespace-nowrap">
                      {log.started_at ? new Date(log.started_at).toLocaleString("id-ID") : "—"}
                    </td>
                    <td className="py-3.5 px-4 text-slate-400 font-mono tabular-nums whitespace-nowrap">
                      {log.finished_at ? new Date(log.finished_at).toLocaleString("id-ID") : "—"}
                    </td>
                    <td className="py-3.5 px-4 text-center font-bold text-slate-100 font-mono tabular-nums whitespace-nowrap">
                      {log.total_vacancies}
                    </td>
                    <td className="py-3.5 px-4 text-center font-extrabold text-emerald-400 font-mono tabular-nums whitespace-nowrap">
                      +{log.new_vacancies}
                    </td>
                    <td className="py-3.5 px-4 text-center font-extrabold text-sky-400 font-mono tabular-nums whitespace-nowrap">
                      {log.updated_vacancies}
                    </td>
                    <td className="py-3.5 px-4 text-slate-400 min-w-52 max-w-xs font-medium">
                      {log.error_message || "—"}
                      {log.retry_at && <span className="block text-amber-200">Coba lagi setelah {formatWIB(log.retry_at)}</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* 🔒 Confirmation Modal for Cleanup */}
      {confirmModalOpen && (
        <Dialog titleId="cleanup-title" busy={cleanupLoading} onClose={() => setConfirmModalOpen(false)} className="max-w-lg space-y-5 p-5">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-rose-500/15 border border-rose-500/30 flex items-center justify-center text-rose-400 shrink-0 shadow-lg shadow-rose-500/10">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <div>
                <h3 id="cleanup-title" className="text-lg font-extrabold text-slate-100 font-heading">
                  Konfirmasi Pembersihan Data Lama
                </h3>
                <p className="text-xs text-slate-400">
                  Pastikan kriteria pembersihan di bawah ini sudah sesuai sebelum dieksekusi.
                </p>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-2.5 text-xs">
              <div className="flex justify-between py-1 border-b border-slate-800/80">
                <span className="text-slate-400">Rentang Retensi:</span>
                <span className="font-bold text-slate-200 font-mono">
                  {retentionDays > 0 ? `Lebih dari ${retentionDays} Hari` : "Semua Data Lama"}
                </span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-800/80">
                <span className="text-slate-400">Target Lowongan:</span>
                <span className="font-bold text-slate-200">
                  {deleteVacancies ? "Ya (Dibersihkan)" : "Tidak"}
                </span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-800/80">
                <span className="text-slate-400">Target Log Impor:</span>
                <span className="font-bold text-slate-200">
                  {deleteLogs ? "Ya (Dibersihkan)" : "Tidak"}
                </span>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-slate-400">Proteksi Data Pelamar:</span>
                <span className="font-bold text-emerald-300">Selalu aktif</span>
              </div>
            </div>

            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-[11px] text-rose-300 font-medium leading-relaxed">
              Estimasi penghapusan permanen mencakup {previewData?.vacancies_to_delete} lowongan dan {previewData?.logs_to_delete} log.
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setConfirmModalOpen(false)}
                disabled={cleanupLoading}
                className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold transition-colors cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleExecuteCleanup}
                disabled={cleanupLoading}
                className="px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-extrabold transition-colors shadow-lg shadow-rose-600/30 flex items-center gap-2 cursor-pointer font-heading active:scale-95"
              >
                {cleanupLoading && <RefreshCw className="w-3.5 h-3.5 animate-spin" />}
                {cleanupLoading ? "Sedang Membersihkan..." : "Konfirmasi Hapus Data"}
              </button>
            </div>
        </Dialog>
      )}
    </div>
  );
}
