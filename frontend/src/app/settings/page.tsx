"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { KeyRound, LogOut, FileJson } from "lucide-react";
import { api, ApiError } from "@/lib/api";

export default function SettingsPage() {
  const [connected, setConnected] = useState<boolean | null>(null);
  const [code, setCode] = useState("");
  const [newCode, setNewCode] = useState("");
  const [json, setJson] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [legacy, setLegacy] = useState(false);

  useEffect(() => {
    let active = true;
    async function checkSession() {
      const session = localStorage.getItem("user_session");
      const hasSession = !!session?.startsWith("usr2_");
      const previous = !!localStorage.getItem("maganghub_account") || (!!session && !hasSession);
      try {
        if (hasSession) await api.applicationSummary();
        if (active) setConnected(hasSession);
      } catch (e) {
        if (active) {
          setConnected(e instanceof ApiError && e.status === 401 ? false : null);
          setError(e instanceof Error ? e.message : "Gagal memeriksa sesi.");
        }
      }
      if (active) setLegacy(previous);
    }
    void checkSession();
    return () => { active = false; };
  }, []);

  async function run(action: () => Promise<void>) {
    setBusy(true);
    setError("");
    setMessage("");
    try {
      await action();
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) setConnected(false);
      setError(e instanceof Error ? e.message : "Terjadi kesalahan. Coba lagi.");
    } finally {
      setBusy(false);
    }
  }

  function connect(create: boolean) {
    return run(async () => {
      const result = await api.connectAccount(create ? { create: true } : { access_code: code.trim() });
      localStorage.setItem("user_session", result.user_session);
      setNewCode(result.access_code ?? "");
      setConnected(true);
      setCode("");
    });
  }

  return (
    <div className="mx-auto w-full max-w-2xl space-y-6 pb-8">
      <header>
        <h1 className="text-2xl font-bold tracking-tight">Pengaturan akun</h1>
        <p className="mt-2 text-sm text-slate-400">Gunakan satu kode akses untuk membuka pelacak lamaran di beberapa perangkat.</p>
      </header>
      {legacy && <p className="rounded-xl border border-amber-500/30 p-4 text-sm text-amber-200">Riwayat akun lama tetap tersimpan terpisah. Pemindahan memerlukan verifikasi kepemilikan oleh pengelola.</p>}
      {error && <p role="alert" className="text-sm text-rose-300">{error}</p>}
      {connected === null ? (
        error ? <button className="btn-secondary" onClick={() => location.reload()}>Coba lagi</button> : <p role="status">Memeriksa sesi…</p>
      ) : !connected ? (
        <section className="space-y-5 rounded-2xl border border-slate-800 bg-slate-900 p-5 sm:p-6">
          <h2 className="flex items-center gap-2 font-semibold"><KeyRound size={18} /> Buka pelacak</h2>
          <form className="space-y-3" onSubmit={(event) => { event.preventDefault(); void connect(false); }}>
            <label htmlFor="access-code" className="block text-sm">Kode akses pribadi</label>
            <input type="password" autoComplete="off" id="access-code" required value={code} onChange={e => setCode(e.target.value)} placeholder="mt_…" className="w-full rounded-lg border border-slate-700 bg-slate-950 p-3 font-mono text-sm" />
            <button disabled={busy || !code.trim()} className="btn-primary">Masuk dengan kode</button>
          </form>
          <div className="space-y-3 border-t border-slate-800 pt-5">
            <h2 className="font-semibold">Baru pertama kali?</h2>
            <p className="text-sm text-slate-400">Buat pelacak kosong dan simpan kode yang muncul. Anda tidak perlu memasukkan kata sandi Kemnaker.</p>
            <button className="btn-secondary" disabled={busy} onClick={() => connect(true)}>Buat pelacak baru</button>
          </div>
        </section>
      ) : (
        <>
          <section className="space-y-4 rounded-2xl border border-slate-800 bg-slate-900 p-5 sm:p-6">
            <h2 className="font-semibold">Pelacak terhubung</h2>
            {newCode && <div className="space-y-3 text-sm">
              <p className="text-amber-200">Simpan kode ini sekarang. Kode hanya ditampilkan sekali. Siapa pun yang memilikinya bisa membuka dan mengubah lamaran Anda.</p>
              <code className="block select-all break-all rounded-lg bg-slate-950 p-3" data-testid="new-code">{newCode}</code>
              <button className="btn-secondary" onClick={() => setNewCode("")}>Saya sudah menyimpan kode</button>
            </div>}
            <p className="text-sm text-slate-400">Sesi perangkat berlaku selama 30 hari. Masuk lagi dengan kode yang sama setelah sesi berakhir.</p>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <Link href="/applications" className="text-sm font-semibold text-indigo-300 hover:underline">Lihat lamaran</Link>
              <button disabled={busy} className="flex items-center gap-2 text-sm text-slate-300" onClick={() => run(async () => {
                if (newCode && !confirm("Kode tidak akan ditampilkan lagi. Sudah menyimpannya?")) return;
                await api.disconnectAccount();
                localStorage.removeItem("user_session");
                setNewCode("");
                setJson("");
                setConnected(false);
              })}><LogOut size={16} /> Keluar dari perangkat ini</button>
            </div>
          </section>
          <section className="space-y-4 rounded-2xl border border-slate-800 bg-slate-900 p-5 sm:p-6">
            <h2 className="flex items-center gap-2 font-semibold"><FileJson size={18} /> Impor lamaran</h2>
            <p className="text-sm text-slate-400">Masukkan daftar JSON berisi ID lowongan MagangHub dan status. Impor memperbarui status tanpa menimpa catatan pribadi. Jangan sertakan sandi atau token.</p>
            <label className="block text-sm" htmlFor="import-json">Data lamaran (maksimal 500)</label>
            <textarea id="import-json" rows={4} placeholder={'[{"lowongan_id":"…","status":"TERKIRIM"}]'} className="w-full rounded-lg border border-slate-700 bg-slate-950 p-3 font-mono text-sm" value={json} onChange={e => setJson(e.target.value)} />
            <button className="btn-primary" disabled={busy || !json.trim()} onClick={() => run(async () => {
              const result = await api.syncJson(json);
              setMessage(`${result.synced_count} lamaran diimpor.`);
              setJson("");
            })}>Impor JSON</button>
            {message && <p role="status" className="text-sm text-emerald-300">{message}</p>}
          </section>
        </>
      )}
    </div>
  );
}
