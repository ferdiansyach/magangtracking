"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import type { Vacancy, VacancyListResponse } from "@/types";
import { UnifiedHeroFilter } from "@/components/UnifiedHeroFilter";
import { VacancyCard } from "@/components/VacancyCard";
import { CatalogStatus } from "@/components/CatalogStatus";
import { VacancyDetailModal } from "@/components/VacancyDetailModal";
import { Pagination } from "@/components/Pagination";

export default function VacanciesPage() {
  const [data, setData] = useState<VacancyListResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [selected, setSelected] = useState<Vacancy | null>(null);

  // Filters state
  const [search, setSearch] = useState("");
  const [selectedFilter, setSelectedFilter] = useState("");
  const [selectedProvinsi, setSelectedProvinsi] = useState("");
  const [selectedLocation, setSelectedLocation] = useState("");
  const [selectedBatch, setSelectedBatch] = useState("ALL");
  const [observedOn, setObservedOn] = useState("");
  const [sortBy, setSortBy] = useState("default");
  const [page, setPage] = useState(1);

  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      setError("");
      const params: Record<string, string> = {
        page: String(page),
        limit: "24",
      };

      if (search) params.search = search;
      if (selectedProvinsi) params.provinsi = selectedProvinsi;
      if (selectedLocation) params.location = selectedLocation;
      if (selectedBatch && selectedBatch !== "ALL") params.batch = selectedBatch;
      if (observedOn) params.observed_on = observedOn;
      if (selectedFilter === "high_prob") params.min_probability = "0.70";
      if (selectedFilter === "pemerintah") params.is_pemerintah = "true";
      if (selectedFilter === "swasta") params.is_pemerintah = "false";
      if (sortBy !== "default") params.sort_by = sortBy;

      try {
        const res = await api.vacancies(params, AbortSignal.any([controller.signal, AbortSignal.timeout(20000)]));
        if (!controller.signal.aborted) setData(res);
      } catch (err) {
        if (!controller.signal.aborted) {
          setData(null);
          setError(err instanceof Error ? err.message : "Lowongan belum bisa dimuat.");
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, 250);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [page, search, selectedProvinsi, selectedLocation, selectedFilter, selectedBatch, observedOn, sortBy, attempt]);

  const handleResetFilters = () => {
    setSearch("");
    setSelectedFilter("");
    setSelectedProvinsi("");
    setSelectedLocation("");
    setSelectedBatch("ALL");
    setObservedOn("");
    setSortBy("default");
    setPage(1);
  };

  const [filters, setFilters] = useState<Awaited<ReturnType<typeof api.vacancyFilters>>>();
  const [filterError, setFilterError] = useState(false);
  useEffect(() => {
    let active = true;
    api.vacancyFilters().then(result => {
      if (active) {
        setFilters(result);
        setFilterError(false);
      }
    }).catch(() => { if (active) setFilterError(true); });
    return () => { active = false; };
  }, [attempt]);

  return (
    <div className="space-y-8 max-w-7xl mx-auto w-full pb-8">

      {/* Unified Hero Filter & Compact Stats Bar (Opsi 1) */}
      <UnifiedHeroFilter
        analytics={loading ? null : data?.stats ?? null}
        extraFilters={selectedBatch !== "ALL" || !!observedOn || sortBy !== "default"}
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
        provinsiOptions={filters?.nama_provinsi}
        locationOptions={filters?.nama_kabupaten}
      />

      {filterError && <p role="alert" className="text-sm text-amber-200">Filter wilayah dan batch belum tersedia. <button className="underline" onClick={() => setAttempt(a => a + 1)}>Coba lagi</button></p>}
      <div className="flex flex-wrap items-center justify-between gap-4 px-1">
        <div className="space-y-1">
        <p role="status" className="text-sm font-semibold text-slate-200">
          {loading ? "Mencari lowongan…" : data ? `${data.total.toLocaleString("id-ID")} lowongan ditemukan` : ""}
        </p>
        {!loading && data?.catalog && <CatalogStatus info={data.catalog} />}
        </div>
        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          <label className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
            Tanggal data (WIB)
            <input type="date" value={observedOn} onChange={e => {
              setObservedOn(e.target.value);
              setPage(1);
            }} className="min-h-10 min-w-0 rounded-xl border border-slate-800 bg-slate-900 px-2.5 text-slate-200 [color-scheme:dark]" />
          </label>
          <div className="flex items-center gap-1.5 sm:gap-2">
            <label htmlFor="batch_select" className="text-[11px] sm:text-xs text-slate-400 font-medium">Batch:</label>
            <select
              id="batch_select"
              value={selectedBatch}
              onChange={(e) => {
                setSelectedBatch(e.target.value);
                setPage(1);
              }}
              className="max-w-52 bg-slate-900 border border-slate-800 rounded-xl text-xs text-slate-200 px-2.5 py-1.5  focus:border-indigo-500 transition-colors font-semibold"
            >
              <option value="ALL">Semua Batch</option>
              {filters?.batch.map(batch => <option key={batch}>{batch}</option>)}
            </select>
          </div>
          <div className="flex items-center gap-1.5 sm:gap-2">
            <label htmlFor="sort_by_select" className="text-[11px] sm:text-xs text-slate-400 font-medium">Urutkan:</label>
            <select
              id="sort_by_select"
              value={sortBy}
              onChange={(e) => {
                setSortBy(e.target.value);
                setPage(1);
              }}
              className="max-w-52 bg-slate-900 border border-slate-800 rounded-xl text-xs text-slate-200 px-2.5 py-1.5  focus:border-indigo-500 transition-colors font-semibold"
            >
              <option value="default">Data terbaru</option>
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
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-5">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="h-64 bg-slate-900/40 rounded-2xl border border-slate-800/80 animate-pulse" />
          ))}
        </div>
      ) : error ? (
        <div className="space-y-4 text-center" role="alert">
          <p className="text-rose-300">{error}</p>
          <button className="btn-secondary" onClick={() => setAttempt(a => a + 1)}>Coba lagi</button>
        </div>
      ) : data?.items && data.items.length > 0 ? (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-5">
            {data.items.map((vacancy) => (
              <VacancyCard
                key={vacancy.id}
                vacancy={vacancy}
                onSelect={(v) => setSelected(v)}
              />
            ))}
          </div>

          {/* Hybrid Pagination Component (Opsi 3) */}
          <Pagination key={page}
            currentPage={page}
            totalPages={data.total_pages || Math.ceil((data?.total || 0) / 24)}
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
            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-semibold transition-colors"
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
