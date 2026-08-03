"use client";

import { useEffect, useState, useCallback } from "react";
import { api } from "@/lib/api";
import type { ScrapeConfig, ScrapeLog } from "@/types";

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
  const [sourceType, setSourceType] = useState<"mulaimagang" | "official" | "proxy_ndav">("mulaimagang");

  const fetchAdminData = useCallback(async () => {
    setLoading(true);
    try {
      const [c, l] = await Promise.all([
        api.scrapeConfigs(),
        api.scrapeLogs(),
      ]);
      setConfigs(Array.isArray(c) ? c : []);
      setLogs(Array.isArray(l) ? l : []);
      setIsAuthenticated(true);
    } catch (e: unknown) {
      setIsAuthenticated(false);
      if (e instanceof Error && e.message.includes("401")) {
        setPinError("PIN Super Admin tidak valid atau sesi telah berakhir.");
      }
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
        setIsAuthenticated(true);
        fetchAdminData();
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
    try {
      await api.adminLogout();
    } catch {
      // ignore
    }
    sessionStorage.removeItem("admin_token");
    sessionStorage.removeItem("admin_pin");
    setIsAuthenticated(false);
    setPinInput("");
    setPinError("");
  };

  const toggleActive = async (cfg: ScrapeConfig) => {
    try {
      await api.updateScrapeConfig(cfg.id, { is_active: !cfg.is_active });
      fetchAdminData();
    } catch {
      // ignore
    }
  };

  const triggerScrape = async (kode_provinsi = "") => {
    setScraping(true);
    setScrapeMsg("");
    try {
      const res = await api.triggerScrape(kode_provinsi, sourceType);
      setScrapeMsg(res.message);
    } catch (e: unknown) {
      setScrapeMsg(e instanceof Error ? e.message : "Gagal memulai scraping");
    }
    setTimeout(() => {
      fetchAdminData();
      setScraping(false);
    }, 4000);
  };

  const statusColor = (status: string) => {
    switch (status) {
      case "SUCCESS": return "bg-green-400";
      case "RUNNING": return "bg-yellow-400 animate-pulse-glow";
      case "FAILED": return "bg-red-400";
      default: return "bg-gray-400";
    }
  };

  /* 🔒 PIN Verification Modal Screen */
  if (!isAuthenticated) {
    return (
      <div className="min-h-[80vh] flex items-center justify-center p-4">
        <div className="glass-panel max-w-md w-full p-8 rounded-3xl border border-slate-700/60 shadow-2xl bg-[#0b1019] text-center space-y-6">
          <div className="w-16 h-16 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-3xl mx-auto shadow-inner">
            🛡️
          </div>
          <div>
            <h1 className="text-xl font-black text-slate-100 tracking-tight">Verifikasi Super Admin</h1>
            <p className="text-xs text-slate-400 mt-1">
              Area ini dilindungi. Masukkan PIN Super Admin untuk mengakses kontrol scraping & database system.
            </p>
          </div>

          <form onSubmit={handleVerifyPIN} className="space-y-4 text-left">
            <div>
              <label className="text-[11px] font-bold text-slate-300 uppercase tracking-wider block mb-1.5">
                PIN Super Admin
              </label>
              <input
                type="password"
                placeholder="Masukkan PIN Admin..."
                value={pinInput}
                onChange={(e) => setPinInput(e.target.value)}
                className="w-full px-4 py-3 rounded-xl bg-slate-900/90 border border-slate-700 text-slate-100 text-sm font-mono tracking-widest focus:outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500 transition-all placeholder:text-slate-600"
              />
            </div>

            {pinError && (
              <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/25 text-red-400 text-xs font-semibold flex items-center gap-2">
                {pinError}
              </div>
            )}

            <button
              type="submit"
              disabled={verifying || !pinInput.trim()}
              className="w-full py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs uppercase tracking-wider transition-all shadow-lg shadow-amber-500/20 disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {verifying && (
                <svg className="animate-spin w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <path d="M21 12a9 9 0 1 1-6.219-8.56" />
                </svg>
              )}
              {verifying ? "Verifikasi PIN..." : "Buka Panel Admin"}
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in max-w-7xl mx-auto px-4 py-6">
      {/* Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-2xl bg-amber-500/10 border border-amber-500/20">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-500/30 flex items-center justify-center text-xl text-amber-400 font-bold">
            🛡️
          </div>
          <div>
            <h1 className="text-xl font-black text-amber-200 tracking-tight">Panel Kontrol Super Admin</h1>
            <p className="text-xs text-amber-300/80 mt-0.5">
              Sesi Super Admin Aktif. Hanya Admin yang memiliki akses untuk mengubah konfigurasi & mentrigger scraping.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => triggerScrape()}
            disabled={scraping}
            className="btn-primary flex items-center gap-2 text-xs py-2 px-4 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold border-none"
          >
            {scraping && (
              <svg className="animate-spin w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M21 12a9 9 0 1 1-6.219-8.56" />
              </svg>
            )}
            {scraping ? "Sedang Mengambil..." : "⚡ Ambil Semua Data (Scrape)"}
          </button>
          <button
            onClick={handleAdminLogout}
            className="px-3.5 py-2 rounded-xl bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/30 text-xs font-semibold transition-all"
          >
            🔒 Keluar Admin
          </button>
        </div>
      </div>

      {scrapeMsg && (
        <div className="glass-card p-3 text-xs text-emerald-300 bg-emerald-500/10 border border-emerald-500/20 flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
          {scrapeMsg}
        </div>
      )}

      {/* Data Source Selector */}
      <div className="glass-card p-5 space-y-3">
        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-300">
          Pilihan Sumber Data API / Scraper
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {[
            { id: "mulaimagang", title: "MulaiMagang API", desc: "Data terlengkap & tercepat via API agregator MulaiMagang." },
            { id: "official", title: "Official Kemnaker API", desc: "Langsung dari API Kemnaker RI official." },
            { id: "proxy_ndav", title: "Proxy Engine NDAV", desc: "Scrape mendalam lewat proxy backend." },
          ].map((src) => (
            <div
              key={src.id}
              onClick={() => setSourceType(src.id as "mulaimagang" | "official" | "proxy_ndav")}
              className={`p-4 rounded-xl border cursor-pointer transition-all ${
                sourceType === src.id
                  ? "bg-blue-600/15 border-blue-500 text-white shadow-lg shadow-blue-500/10"
                  : "bg-slate-900/40 border-slate-800 text-slate-400 hover:border-slate-700"
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-200">{src.title}</span>
                {sourceType === src.id && <span className="text-blue-400 text-xs font-bold">✓ Aktif</span>}
              </div>
              <p className="text-[11px] text-slate-400 mt-1">{src.desc}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Province Configs */}
      <div className="glass-card overflow-hidden">
        <div className="p-4 border-b border-[var(--color-border)]">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-300">
            Sumber Data — Konfigurasi Provinsi
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Aktifkan provinsi yang ingin diambil datanya. Hanya provinsi aktif yang akan di-scrape.
          </p>
        </div>

        <div className="max-h-[400px] overflow-y-auto">
          {loading ? (
            <div className="p-8 text-center text-xs text-slate-400">
              Memuat konfigurasi provinsi...
            </div>
          ) : configs.length === 0 ? (
            <div className="p-8 text-center text-slate-400 text-xs">
              Belum ada konfigurasi provinsi.
            </div>
          ) : (
            <table className="data-table text-xs">
              <thead>
                <tr>
                  <th>Aktif</th>
                  <th>Kode</th>
                  <th>Provinsi</th>
                  <th>Delay (s)</th>
                  <th>Max Pages</th>
                  <th>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {configs.map((cfg) => (
                  <tr key={cfg.id}>
                    <td>
                      <button
                        onClick={() => toggleActive(cfg)}
                        className={`w-10 h-5 rounded-full transition-all relative ${
                          cfg.is_active
                            ? "bg-amber-500"
                            : "bg-slate-700"
                        }`}
                      >
                        <div
                          className={`w-4 h-4 rounded-full bg-slate-950 absolute top-0.5 transition-all ${
                            cfg.is_active ? "left-5" : "left-0.5"
                          }`}
                        />
                      </button>
                    </td>
                    <td className="font-mono text-xs text-slate-400">{cfg.kode_provinsi}</td>
                    <td className="font-medium text-slate-200">{cfg.nama_provinsi}</td>
                    <td className="text-slate-400">{cfg.delay_seconds}s</td>
                    <td className="text-slate-400">{cfg.max_pages}</td>
                    <td>
                      <button
                        onClick={() => triggerScrape(cfg.kode_provinsi)}
                        disabled={scraping || !cfg.is_active}
                        className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold disabled:opacity-30"
                      >
                        Ambil Data
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Scrape Logs */}
      <div className="glass-card overflow-hidden">
        <div className="p-4 border-b border-[var(--color-border)]">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-300">
            Riwayat Scraping System
          </h2>
        </div>

        {loading ? (
          <div className="p-8 text-center text-xs text-slate-400">
            Memuat riwayat scraping...
          </div>
        ) : logs.length === 0 ? (
          <div className="p-8 text-center text-slate-400 text-xs">
            Belum ada riwayat scraping.
          </div>
        ) : (
          <table className="data-table text-xs">
            <thead>
              <tr>
                <th>Status</th>
                <th>Provinsi</th>
                <th>Mulai</th>
                <th>Selesai</th>
                <th>Total</th>
                <th>Baru</th>
                <th>Diperbarui</th>
                <th>Error</th>
              </tr>
            </thead>
            <tbody>
              {logs.map((log) => (
                <tr key={log.id}>
                  <td>
                    <div className="flex items-center gap-2">
                      <div className={`w-2 h-2 rounded-full ${statusColor(log.status)}`} />
                      <span className="text-xs font-medium">{log.status}</span>
                    </div>
                  </td>
                  <td className="text-slate-400 font-mono text-xs">
                    {log.kode_provinsi || "ALL"}
                  </td>
                  <td className="text-xs text-slate-400">
                    {log.started_at ? new Date(log.started_at).toLocaleString("id-ID") : "—"}
                  </td>
                  <td className="text-xs text-slate-400">
                    {log.finished_at ? new Date(log.finished_at).toLocaleString("id-ID") : "—"}
                  </td>
                  <td className="font-medium text-slate-200">{log.total_vacancies}</td>
                  <td className="text-green-400">{log.new_vacancies}</td>
                  <td className="text-blue-400">{log.updated_vacancies}</td>
                  <td className="text-xs text-red-400 max-w-[200px] truncate">
                    {log.error_message || "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
