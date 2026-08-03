"use client";

import { useEffect, useState, useCallback } from "react";
import { api } from "@/lib/api";
import type { Vacancy, VacancyListResponse } from "@/types";
import { UnifiedHeroFilter } from "@/components/UnifiedHeroFilter";
import { VacancyCard } from "@/components/VacancyCard";
import { VacancyDetailModal } from "@/components/VacancyDetailModal";
import { Pagination } from "@/components/Pagination";

export default function VacanciesPage() {
  const [data, setData] = useState<VacancyListResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<Vacancy | null>(null);

  // Filters state
  const [search, setSearch] = useState("");
  const [selectedFilter, setSelectedFilter] = useState("");
  const [selectedProvinsi, setSelectedProvinsi] = useState("");
  const [selectedLocation, setSelectedLocation] = useState("");
  const [selectedBatch, setSelectedBatch] = useState("ALL");
  const [sortBy, setSortBy] = useState("default");
  const [page, setPage] = useState(1);

  // Fetch vacancies from API
  const fetchVacancies = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, string> = {
        page: String(page),
        limit: "20",
      };
      if (search) params.search = search;
      if (selectedProvinsi) params.provinsi = selectedProvinsi;
      if (selectedLocation) params.location = selectedLocation;
      if (selectedBatch && selectedBatch !== "ALL") params.batch = selectedBatch;
      if (selectedFilter === "high_prob") params.min_probability = "0.25";
      if (selectedFilter === "pemerintah") params.is_pemerintah = "true";
      if (selectedFilter === "swasta") params.is_pemerintah = "false";
      if (sortBy !== "default") params.sort_by = sortBy;

      const res = await api.vacancies(params);
      setData(res);
    } catch (err) {
      console.error("Failed to fetch vacancies:", err);
    } finally {
      setLoading(false);
    }
  }, [page, search, selectedProvinsi, selectedLocation, selectedFilter, selectedBatch, sortBy]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchVacancies();
    }, 250);
    return () => clearTimeout(timer);
  }, [fetchVacancies]);

  // Handle keyboard shortcut for command bar search focus
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        const input = document.querySelector('input[type="text"]') as HTMLInputElement;
        if (input) input.focus();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const handleResetFilters = () => {
    setSearch("");
    setSelectedFilter("");
    setSelectedProvinsi("");
    setSelectedLocation("");
    setPage(1);
  };

  const provinsiOptions = [
    "DKI Jakarta",
    "Jawa Barat",
    "Jawa Timur",
    "Jawa Tengah",
    "Sumatera Utara",
    "Aceh",
    "Kalimantan Selatan",
    "Kalimantan Tengah",
    "Sulawesi Selatan",
    "Papua Barat",
  ];

  const locationOptions = [
    "Jakarta Selatan",
    "Jakarta Pusat",
    "Jakarta Barat",
    "Jakarta Timur",
    "Kota Bandung",
    "Kab. Bogor",
    "Kota Depok",
    "Kota Bekasi",
    "Kota Surabaya",
    "Kota Malang",
    "Kota Blitar",
    "Kab. Kendal",
    "Kota Palangkaraya",
    "Kab. Barito Kuala",
    "Kab. Agam",
    "Kota Langsa",
  ];

  return (
    <div className="space-y-6 max-w-7xl mx-auto px-4 py-6">
      {/* Unified Hero Filter & Compact Stats Bar (Opsi 1) */}
      <UnifiedHeroFilter
        search={search}
        onSearchChange={(val) => {
          setSearch(val);
          setPage(1);
        }}
        selectedFilter={selectedFilter}
        onSelectFilter={(filter) => {
          setSelectedFilter(filter);
          setPage(1);
        }}
        selectedProvinsi={selectedProvinsi}
        onSelectProvinsi={(prov) => {
          setSelectedProvinsi(prov);
          setPage(1);
        }}
        selectedLocation={selectedLocation}
        onSelectLocation={(loc) => {
          setSelectedLocation(loc);
          setPage(1);
        }}
        onReset={handleResetFilters}
        provinsiOptions={provinsiOptions}
        locationOptions={locationOptions}
      />

      {/* Sorting & Result Summary Header */}
      <div className="flex items-center justify-between px-1">
        <p className="text-xs text-slate-400">
          Menampilkan <span className="font-semibold text-slate-200">{data?.total || 0}</span> lowongan ditemukan
        </p>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <label htmlFor="batch_select" className="text-xs text-slate-400 font-medium">Periode / Batch:</label>
            <select
              id="batch_select"
              value={selectedBatch}
              onChange={(e) => {
                setSelectedBatch(e.target.value);
                setPage(1);
              }}
              className="bg-slate-900 border border-slate-800 rounded-xl text-xs text-slate-200 px-3 py-1.5 focus:outline-none focus:border-indigo-500 transition-all font-semibold"
            >
              <option value="ALL">Semua Batch</option>
              <option value="Batch 1 2026">Batch 1 2026 (Aktif)</option>
              <option value="Batch 2 2026">Batch 2 2026</option>
              <option value="Batch 3 2026">Batch 3 2026</option>
            </select>
          </div>
          <div className="flex items-center gap-2">
            <label htmlFor="sort_by_select" className="text-xs text-slate-400 font-medium">Urutkan:</label>
            <select
              id="sort_by_select"
              value={sortBy}
              onChange={(e) => {
                setSortBy(e.target.value);
                setPage(1);
              }}
              className="bg-slate-900 border border-slate-800 rounded-xl text-xs text-slate-200 px-3 py-1.5 focus:outline-none focus:border-indigo-500 transition-all font-semibold"
            >
              <option value="default">Terbaru (Default)</option>
              <option value="peluang_desc">Peluang Lolos (Tertinggi)</option>
              <option value="peluang_asc">Peluang Lolos (Terendah)</option>
              <option value="kuota_desc">Kuota (Terbanyak)</option>
              <option value="pendaftar_desc">Pendaftar (Terbanyak)</option>
            </select>
          </div>
        </div>
      </div>

      {/* Vacancy Cards Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="h-64 bg-slate-900/40 rounded-2xl border border-slate-800/80 animate-pulse" />
          ))}
        </div>
      ) : data?.items && data.items.length > 0 ? (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {data.items.map((vacancy) => (
              <VacancyCard
                key={vacancy.id}
                vacancy={vacancy}
                onSelect={(v) => setSelected(v)}
              />
            ))}
          </div>

          {/* Hybrid Pagination Component (Opsi 3) */}
          <Pagination
            currentPage={page}
            totalPages={Math.ceil((data?.total || 0) / 20)}
            onPageChange={(newPage) => {
              setPage(newPage);
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
          />
        </>
      ) : (
        <div className="p-12 text-center rounded-2xl border border-slate-800 bg-slate-900/60">
          <p className="text-slate-300 font-bold mb-1">Tidak Ada Lowongan Ditemukan</p>
          <p className="text-xs text-slate-500 mb-4">Coba ubah kata kunci pencarian atau reset filter Anda.</p>
          <button
            onClick={handleResetFilters}
            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-semibold transition-all"
          >
            Reset Filter
          </button>
        </div>
      )}

      {/* Vacancy Detail Modal */}
      {selected && (
        <VacancyDetailModal
          vacancy={selected}
          onClose={() => setSelected(null)}
        />
      )}
    </div>
  );
}
