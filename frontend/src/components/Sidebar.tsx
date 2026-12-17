"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X, LayoutDashboard, Briefcase, FileCheck2, Settings, ShieldCheck, BriefcaseBusiness } from "lucide-react";

const NAV_ITEMS = [
  {
    href: "/",
    label: "Dashboard",
    icon: LayoutDashboard,
  },
  {
    href: "/vacancies",
    label: "Daftar Lowongan",
    icon: Briefcase,
  },
  {
    href: "/applications",
    label: "Pelacak Lamaran",
    icon: FileCheck2,
  },
  {
    href: "/settings",
    label: "Pengaturan Akun",
    icon: Settings,
  },
  {
    href: "/admin",
    label: "Panel Admin",
    icon: ShieldCheck,
  },
];

export function Sidebar() {
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);

  // A different tab can sign out or switch trackers while a private page is open.
  useEffect(() => {
    function resetAfterAccountChange(event: StorageEvent) {
      if (event.storageArea === localStorage && (event.key === "user_session" || event.key === null)) {
        window.location.reload();
      }
    }
    window.addEventListener("storage", resetAfterAccountChange);
    return () => window.removeEventListener("storage", resetAfterAccountChange);
  }, []);

  const toggle = useRef<HTMLButtonElement>(null);
  const close = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!isOpen) return;
    close.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsOpen(false);
        toggle.current?.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [isOpen]);

  return (
    <>
      {/* 📱 Mobile Top Navigation Bar (< md breakpoint) */}
      <header className="md:hidden sticky top-0 z-40 bg-slate-950/90  border-b border-slate-800/80 px-4 py-3 flex items-center justify-between shadow-xl">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-indigo-500 to-indigo-700 flex items-center justify-center shadow-md shadow-indigo-500/25 border border-indigo-400/30">
            <BriefcaseBusiness className="w-4 h-4 text-white" />
          </div>
          <div>
            <p className="text-sm font-black text-white tracking-tight font-heading">MagangHub</p>
            <p className="text-[0.6rem] text-slate-400 font-extrabold uppercase tracking-widest">Tracker Kemnaker</p>
          </div>
        </div>

        <button
          onClick={() => setIsOpen(!isOpen)}
          className="p-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-200 hover:text-white hover:bg-slate-800 active:scale-95 transition-colors cursor-pointer "
          ref={toggle} aria-label="Menu navigasi" aria-expanded={isOpen} aria-controls="navigation"
        >
          {isOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </header>

      {/* 📱 Mobile Slide-over Drawer Backdrop */}
      {isOpen && (
        <div
          className="md:hidden fixed inset-0 z-40 bg-slate-950/80 backdrop-blur-sm transition-opacity"
          onClick={() => setIsOpen(false)}
        />
      )}

      {/* 💻 Desktop Sidebar & Mobile Drawer Wrapper */}
      <aside id="navigation"
        className={`fixed top-0 bottom-0 left-0 z-50 w-[260px] bg-slate-900/95 backdrop-blur-2xl border-r border-slate-800/80 flex flex-col transition-transform duration-300 ease-out  ${
          isOpen ? "translate-x-0" : "invisible md:visible -translate-x-full md:translate-x-0"
        }`}
      >
        {/* Sidebar Header / Logo */}
        <div className="p-5 border-b border-slate-800/80 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500 to-indigo-700 flex items-center justify-center shadow-lg shadow-indigo-500/25 border border-indigo-400/30">
              <BriefcaseBusiness className="w-5 h-5 text-white" />
            </div>
            <div>
              <p className="text-base font-extrabold text-white tracking-tight font-heading">MagangHub</p>
              <p className="text-[0.65rem] text-indigo-400 font-extrabold uppercase tracking-widest">Tracker Kemnaker</p>
            </div>
          </div>

          <button
            ref={close} aria-label="Tutup menu" onClick={() => { setIsOpen(false); toggle.current?.focus(); }}
            className="md:hidden p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800/60"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Items */}
        <nav className="flex-1 p-4 space-y-1.5 overflow-y-auto">
          <p className="text-[0.65rem] font-extrabold text-slate-500 uppercase tracking-widest px-3 mb-3">
            Menu Utama
          </p>
          {NAV_ITEMS.map((item) => {
            const isActive = pathname === item.href;
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href} aria-current={isActive ? "page" : undefined}
                onClick={() => setIsOpen(false)}
                className={`relative flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-bold transition-colors duration-200 group ${
                  isActive
                    ? "bg-indigo-600/15 text-indigo-300 border border-indigo-500/30 shadow-sm"
                    : "text-slate-400 hover:text-slate-100 hover:bg-slate-800/60"
                }`}
              >
                {isActive && (
                  <span className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-6 bg-indigo-500 rounded-r-full shadow-md shadow-indigo-500" />
                )}
                <Icon className={`w-4 h-4 transition-transform  ${isActive ? "text-indigo-400" : "text-slate-400 group-hover:text-slate-200"}`} />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-slate-800 p-5 text-xs leading-relaxed text-slate-400">
          Pelacak independen. Cek informasi resmi di{" "}
          <a className="text-indigo-300 underline" href="https://maganghub.kemnaker.go.id/" target="_blank" rel="noopener noreferrer">MagangHub Kemnaker</a>.
        </div>
      </aside>
    </>
  );
}
