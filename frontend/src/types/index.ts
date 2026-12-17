/* ── MagangHub Tracker — shared TypeScript types ──────────────── */

export type ApplicationStatus = "BELUM_MELAMAR" | "TERKIRIM" | "SHORTLIST" | "DITOLAK" | "DIBATALKAN";
export type ScrapeStatus = "RUNNING" | "SUCCESS" | "FAILED";

/* Vacancy ────────────────────────────────────────────────────── */

export interface Vacancy {
  id: number;
  maganghub_id: string;
  nama_perusahaan: string;
  posisi: string;
  deskripsi_posisi: string;
  nama_kabupaten: string;
  kode_provinsi: string;
  nama_provinsi: string;
  program_studi: string;
  kuota: number;
  jumlah_pendaftar: number;
  is_pemerintah: boolean;
  tanggal_mulai: string;
  tanggal_selesai: string;
  peluang_lolos: number;
  batch?: string;
  tahun?: number;
  logo_url: string;
  detail_url: string;
  source: string;
  scraped_at: string | null;
  created_at: string | null;
  application_status: string | null;
}

export interface VacancyObservation {
  observed_at: string;
  kuota: number;
  jumlah_pendaftar: number;
  batch: string;
  source: string;
}

export interface CatalogInfo {
  latest_observation: string | null;
  last_success: string | null;
  import_status: ScrapeStatus | "";
}

export interface VacancyListResponse {
  catalog: CatalogInfo;
  items: Vacancy[];
  total: number;
  page: number;
  per_page: number;
  total_pages: number;
  stats: MajorAnalytics;
}

export interface ProvinsiCount {
  kode: string;
  nama: string;
  count: number;
  total_kuota?: number;
  total_pendaftar?: number;
  avg_peluang?: number;
}

export interface VacancyStats {
  total_vacancies: number;
  total_perusahaan: number;
  avg_peluang: number;
  total_kuota: number;
  total_pendaftar: number;
  by_provinsi: ProvinsiCount[];
}

export interface MajorAnalytics {
  prodi: string;
  total_vacancies: number;
  total_kuota: number;
  total_pendaftar: number;
  avg_peluang: number;
}

export interface TopCompanyStat {
  nama_perusahaan: string;
  total_vacancies: number;
  total_kuota: number;
}

export interface AnalyticsData {
  major_analytics: MajorAnalytics;
  golden_opportunities: Vacancy[];
  top_companies: TopCompanyStat[];
  available_majors?: string[];
  popular_majors?: string[];
}

/* Application ────────────────────────────────────────────────── */

export interface Application {
  id: number;
  vacancy_id: number;
  status: ApplicationStatus;
  catatan_pribadi: string;
  tanggal_melamar: string | null;
  created_at: string | null;
  updated_at: string | null;
  vacancy: Vacancy | null;
}

export interface ApplicationListResponse {
  items: Application[];
  total: number;
}

export interface ApplicationSummary {
  total: number;
  belum_melamar: number;
  terkirim: number;
  shortlist: number;
  ditolak: number;
  dibatalkan?: number;
  avg_peluang: number;
}

/* Scraping ───────────────────────────────────────────────────── */

export interface ScrapeConfig {
  id: number;
  kode_provinsi: string;
  nama_provinsi: string;
  is_active: boolean;
  delay_seconds: number;
  max_pages: number;
  items_per_page: number;
  next_page: number;
  created_at: string | null;
  updated_at: string | null;
}

export interface ScrapeLog {
  id: number;
  started_at: string | null;
  finished_at: string | null;
  status: ScrapeStatus;
  total_pages: number;
  stats: MajorAnalytics;
  total_vacancies: number;
  new_vacancies: number;
  updated_vacancies: number;
  kode_provinsi: string;
  error_message: string;
  retry_at?: string;
}

/* Dashboard ──────────────────────────────────────────────────── */

export interface DashboardData {
  catalog: CatalogInfo;
  tracker_connected: boolean;
  vacancy_stats: VacancyStats;
  application_summary: ApplicationSummary;
  recent_vacancies: Vacancy[];
  last_scrape: ScrapeLog | null;
}

/* Scrape Cleanup ─────────────────────────────────────────────── */

export interface ScrapeCleanupRequest {
  older_than_days: number;
  keep_applied: boolean;
  delete_vacancies: boolean;
  delete_logs: boolean;
}

export interface ScrapeCleanupPreview {
  cutoff_date: string;
  total_vacancies_matched: number;
  protected_vacancies: number;
  vacancies_to_delete: number;
  logs_to_delete: number;
}

export interface ScrapeCleanupResponse {
  message: string;
  vacancies_deleted: number;
  logs_deleted: number;
}
