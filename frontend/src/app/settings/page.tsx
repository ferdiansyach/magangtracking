"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api";

/* ── User Settings Page ───────────────────────────────────────── */
export default function SettingsPage() {
  const [tokenInput, setTokenInput] = useState("");
  const [syncingToken, setSyncingToken] = useState(false);
  const [tokenMsg, setTokenMsg] = useState("");

  const [usernameInput, setUsernameInput] = useState("");
  const [passwordInput, setPasswordInput] = useState("");
  const [connectingAccount, setConnectingAccount] = useState(false);
  const [connectMsg, setConnectMsg] = useState("");
  const [linkedAccount, setLinkedAccount] = useState<string>("");

  useEffect(() => {
    const saved = typeof window !== "undefined" ? localStorage.getItem("maganghub_account") : null;
    if (saved) {
      setLinkedAccount(saved);
      setUsernameInput(saved);
    }
  }, []);

  const handleConnectAccount = async () => {
    if (!usernameInput.trim() || !passwordInput.trim()) return;
    setConnectingAccount(true);
    setConnectMsg("");
    try {
      const res = await api.connectAccount(usernameInput.trim(), passwordInput.trim());
      setConnectMsg(res.message || "Berhasil mengaitkan akun Kemnaker!");
      if (typeof window !== "undefined") {
        localStorage.setItem("maganghub_account", usernameInput.trim());
        if (res.user_session) {
          localStorage.setItem("user_session", res.user_session);
        }
      }
      setLinkedAccount(usernameInput.trim());
    } catch (e: unknown) {
      setConnectMsg(e instanceof Error ? e.message : "Gagal mengaitkan akun Kemnaker.");
    } finally {
      setConnectingAccount(false);
    }
  };

  const handleLogoutAccount = () => {
    if (typeof window !== "undefined") {
      localStorage.removeItem("maganghub_account");
      localStorage.removeItem("user_session");
    }
    setLinkedAccount("");
    setUsernameInput("");
    setPasswordInput("");
    setConnectMsg("Berhasil Logout dan memutuskan akun Kemnaker.");
  };

  const handleSyncToken = async () => {
    const raw = tokenInput.trim();
    if (!raw) return;
    setSyncingToken(true);
    setTokenMsg("");
    try {
      let res;
      if (raw.startsWith("{") || raw.startsWith("[")) {
        res = await api.syncJson(raw);
      } else {
        res = await api.syncToken(raw);
      }
      setTokenMsg(res.message);
    } catch (e: unknown) {
      setTokenMsg(e instanceof Error ? e.message : "Gagal sinkronisasi data.");
    } finally {
      setSyncingToken(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in max-w-7xl mx-auto px-4 py-6">
      {/* Page Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-100 tracking-tight">Pengaturan Akun Saya</h1>
          <p className="text-xs text-slate-400 mt-1">
            Kelola koneksi akun Kemnaker SSO dan sinkronkan data lamaran Anda secara aman.
          </p>
        </div>

        <Link
          href="/admin"
          className="px-3.5 py-2 rounded-xl bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 text-amber-300 text-xs font-semibold flex items-center gap-2 transition-all shadow-sm"
        >
          <span>🛡️</span> Panel Super Admin →
        </Link>
      </div>

      {/* Connect Account Email & Password Card */}
      <div className="glass-card p-6 space-y-5 border-l-4 border-l-emerald-500">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-200">
              Kaitkan Akun Kemnaker SSO (Email & Password)
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              Masukkan Email/No. HP & Password akun Kemnaker Anda untuk mengaitkan akun secara langsung dan menarik seluruh lamaran otomatis.
            </p>
          </div>
          {linkedAccount ? (
            <span className="text-[11px] px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-400 font-bold flex items-center gap-1.5 border border-emerald-500/30">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              🟢 TERKONEKSI ({linkedAccount})
            </span>
          ) : (
            <span className="text-[11px] px-3 py-1 rounded-full bg-red-500/15 text-red-400 font-bold flex items-center gap-1.5 border border-red-500/30">
              <span className="w-2 h-2 rounded-full bg-red-400" />
              🔴 BELUM TERKONEKSI
            </span>
          )}
        </div>

        {linkedAccount && (
          <div className="flex items-center justify-between p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/20">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-full bg-emerald-500/20 flex items-center justify-center text-emerald-400 font-bold text-base">
                ✓
              </div>
              <div>
                <p className="text-xs font-bold text-emerald-300">Akun Kemnaker Berhasil Terhubung!</p>
                <p className="text-[11px] text-emerald-400/80 font-mono mt-0.5">{linkedAccount}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleLogoutAccount}
              className="px-4 py-2 text-xs font-semibold rounded-xl bg-red-500/20 hover:bg-red-500/30 text-red-300 border border-red-500/30 transition-all flex items-center gap-1.5"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                <polyline points="16 17 21 12 16 7" />
                <line x1="21" y1="12" x2="9" y2="12" />
              </svg>
              Logout / Putuskan Akun
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-[11px] font-semibold text-slate-300 mb-1.5">Email / No. HP / NIK</label>
            <input
              type="text"
              placeholder="contoh@email.com atau 0812..."
              value={usernameInput}
              onChange={(e) => setUsernameInput(e.target.value)}
              className="w-full bg-slate-900/90 border border-slate-700 rounded-xl px-4 py-2.5 text-xs text-slate-100 focus:outline-none focus:border-emerald-500 transition-all"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-300 mb-1.5">Password Akun Kemnaker</label>
            <input
              type="password"
              placeholder="••••••••••••"
              value={passwordInput}
              onChange={(e) => setPasswordInput(e.target.value)}
              className="w-full bg-slate-900/90 border border-slate-700 rounded-xl px-4 py-2.5 text-xs text-slate-100 focus:outline-none focus:border-emerald-500 transition-all"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          <p className="text-[11px] text-slate-400 flex items-center gap-1">
            🔒 Sandi dienkripsi dan digunakan untuk autentikasi langsung ke server SSO Kemnaker.
          </p>
          <div className="flex items-center gap-2.5">
            {linkedAccount && (
              <button
                type="button"
                onClick={handleLogoutAccount}
                className="px-4 py-2 text-xs font-semibold rounded-xl bg-red-500/20 hover:bg-red-500/30 text-red-300 border border-red-500/30 transition-all"
              >
                Logout / Putuskan
              </button>
            )}
            <button
              type="button"
              disabled={connectingAccount || !usernameInput.trim() || !passwordInput.trim()}
              onClick={handleConnectAccount}
              className="btn-primary px-5 py-2.5 text-xs font-bold flex items-center gap-2 whitespace-nowrap bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl shadow-lg shadow-emerald-600/20"
            >
              {connectingAccount && (
                <svg className="animate-spin w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <path d="M21 12a9 9 0 1 1-6.219-8.56" />
                </svg>
              )}
              {connectingAccount ? "Menghubungkan..." : linkedAccount ? "Perbarui / Hubungkan Ulang" : "Kaitkan Akun Kemnaker"}
            </button>
          </div>
        </div>

        {connectMsg && (
          <div className={`text-xs p-3.5 rounded-xl font-medium flex items-center gap-2.5 ${
            connectMsg.includes("Gagal") || connectMsg.includes("salah") || connectMsg.includes("tidak benar")
              ? "bg-red-500/15 text-red-300 border border-red-500/30 shadow-lg shadow-red-500/5"
              : "bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 shadow-lg shadow-emerald-500/5"
          }`}>
            <span className="text-base">
              {connectMsg.includes("Gagal") || connectMsg.includes("salah") || connectMsg.includes("tidak benar") ? "❌" : "✓"}
            </span>
            <span>{connectMsg}</span>
          </div>
        )}
      </div>

      {/* Account Token & JSON Sync Card */}
      <div className="glass-card p-6 space-y-4 border-l-4 border-l-blue-500">
        <div>
          <h2 className="text-sm font-bold uppercase tracking-wider text-slate-200">
            Sinkronisasi Akun Kemnaker Manual (Token / JSON)
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Impor seluruh 8+ lamaran asli Anda dari akun Kemnaker menggunakan Bearer Token atau menempelkan (*paste*) Teks Response JSON dari DevTools.
          </p>
        </div>

        <div className="space-y-3">
          <div className="flex gap-3">
            <input
              type="text"
              placeholder="Bearer eyJ0eXAiOiJKV1QiLC... atau Paste Teks JSON DevTools"
              value={tokenInput}
              onChange={(e) => setTokenInput(e.target.value)}
              className="flex-1 bg-slate-900/90 border border-slate-700 rounded-xl px-4 py-2.5 text-xs font-mono text-slate-100 focus:outline-none focus:border-blue-500 transition-all"
            />
            <button
              type="button"
              disabled={syncingToken || !tokenInput.trim()}
              onClick={handleSyncToken}
              className="btn-primary px-5 py-2.5 text-xs font-bold flex items-center gap-2 whitespace-nowrap bg-blue-600 hover:bg-blue-500 text-white rounded-xl shadow-lg shadow-blue-600/20"
            >
              {syncingToken && (
                <svg className="animate-spin w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <path d="M21 12a9 9 0 1 1-6.219-8.56" />
                </svg>
              )}
              {syncingToken ? "Menyingkronkan..." : "Impor Lamaran Akun"}
            </button>
          </div>
        </div>

        {tokenMsg && (
          <div className="text-xs p-3.5 rounded-xl bg-blue-500/15 border border-blue-500/30 text-blue-300 font-medium">
            {tokenMsg}
          </div>
        )}
      </div>
    </div>
  );
}
