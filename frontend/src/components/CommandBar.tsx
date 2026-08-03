import React from "react";

interface CommandBarProps {
  search: string;
  onSearchChange: (value: string) => void;
  selectedFilter: string;
  onSelectFilter: (filter: string) => void;
  selectedProvinsi?: string;
  onSelectProvinsi?: (prov: string) => void;
  selectedLocation: string;
  onSelectLocation: (loc: string) => void;
  selectedProdi: string;
  onSelectProdi: (prodi: string) => void;
  onReset: () => void;
  provinsiOptions?: string[];
  locationOptions?: string[];
  prodiOptions?: string[];
}

export const CommandBar: React.FC<CommandBarProps> = ({
  search,
  onSearchChange,
  selectedFilter,
  onSelectFilter,
  selectedProvinsi = "",
  onSelectProvinsi,
  selectedLocation,
  onSelectLocation,
  selectedProdi,
  onSelectProdi,
  onReset,
  provinsiOptions = [],
  locationOptions = [],
  prodiOptions = [],
}) => {
  const filterPills = [
    { id: "it", label: "✨ IT & Sistem Informasi", isGroup: true },
    { id: "pemerintah", label: "🏛️ Instansi Pemerintah", isGroup: true },
    { id: "swasta", label: "🏢 Swasta", isGroup: true },
    { id: "high_prob", label: "🔥 Peluang Lolos Tinggi", isGroup: true },
  ];

  const hasActiveFilter =
    search || selectedFilter || selectedProvinsi || selectedLocation || selectedProdi;

  return (
    <div className="glass-panel p-4 rounded-2xl border border-[var(--color-border)] mb-6 space-y-3.5 bg-[#0d131f]/90 shadow-xl">
      {/* Primary Command Input */}
      <div className="relative flex items-center">
        <svg
          className="absolute left-4 w-5 h-5 text-slate-400 pointer-events-none"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="2"
            d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
          />
        </svg>
        <input
          type="text"
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Cari lowongan, posisi, perusahaan, atau teknologi... (Ketik atau tekan ⌘K)"
          className="w-full pl-12 pr-16 py-3.5 bg-[var(--color-surface)] border border-[var(--color-border-subtle)] rounded-xl text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-blue-500/50 focus:ring-1 focus:ring-blue-500/50 transition-all shadow-inner"
        />
        <div className="absolute right-4 flex items-center gap-1 pointer-events-none">
          <kbd className="px-2 py-1 text-[10px] font-semibold text-slate-400 bg-slate-800 border border-slate-700 rounded shadow-sm">
            ⌘K
          </kbd>
        </div>
      </div>

      {/* Floating Filter Pills & Dropdowns Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-[var(--color-border-subtle)]">
        <div className="flex flex-wrap items-center gap-2">
          {filterPills.map((pill) => {
            const isActive = selectedFilter === pill.id;
            return (
              <button
                key={pill.id}
                onClick={() => onSelectFilter(isActive ? "" : pill.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all flex items-center gap-1.5 ${
                  isActive
                    ? "bg-blue-600 text-white shadow-md shadow-blue-500/20"
                    : "bg-[var(--color-surface)] text-[var(--color-text-secondary)] border border-[var(--color-border-subtle)] hover:bg-[var(--color-surface-hover)]"
                }`}
              >
                {pill.label}
              </button>
            );
          })}

          {/* Provinsi Dropdown */}
          {provinsiOptions.length > 0 && (
            <select
              value={selectedProvinsi}
              onChange={(e) => onSelectProvinsi && onSelectProvinsi(e.target.value)}
              className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-[var(--color-surface)] text-[var(--color-text-secondary)] border border-[var(--color-border-subtle)] hover:bg-[var(--color-surface-hover)] focus:outline-none cursor-pointer"
            >
              <option value="">🗺️ Semua Provinsi</option>
              {provinsiOptions.map((prov) => (
                <option key={prov} value={prov}>
                  {prov}
                </option>
              ))}
            </select>
          )}

          {/* Kota / Kabupaten Dropdown */}
          {locationOptions.length > 0 && (
            <select
              value={selectedLocation}
              onChange={(e) => onSelectLocation(e.target.value)}
              className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-[var(--color-surface)] text-[var(--color-text-secondary)] border border-[var(--color-border-subtle)] hover:bg-[var(--color-surface-hover)] focus:outline-none cursor-pointer"
            >
              <option value="">📍 Semua Kota / Kab</option>
              {locationOptions.map((loc) => (
                <option key={loc} value={loc}>
                  {loc}
                </option>
              ))}
            </select>
          )}

          {/* Prodi Dropdown */}
          {prodiOptions.length > 0 && (
            <select
              value={selectedProdi}
              onChange={(e) => onSelectProdi(e.target.value)}
              className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-[var(--color-surface)] text-[var(--color-text-secondary)] border border-[var(--color-border-subtle)] hover:bg-[var(--color-surface-hover)] focus:outline-none cursor-pointer"
            >
              <option value="">🎓 Semua Jurusan / Prodi</option>
              {prodiOptions.map((pr) => (
                <option key={pr} value={pr}>
                  {pr}
                </option>
              ))}
            </select>
          )}
        </div>

        {hasActiveFilter && (
          <button
            onClick={onReset}
            className="text-xs text-rose-400 hover:text-rose-300 font-semibold px-2 py-1 transition-colors flex items-center gap-1"
          >
            ✕ Reset Filter
          </button>
        )}
      </div>
    </div>
  );
};
