const API_BASE = (process.env.NEXT_PUBLIC_API_URL || (process.env.NODE_ENV === "development" ? "http://localhost:8080" : "")).replace(/\/$/, "");

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const headers = new Headers(options?.headers);
  if (options?.body) headers.set("Content-Type", "application/json");
  const admin = path.startsWith("/api/admin") || path.startsWith("/api/scrape");
  const saved = admin ? sessionStorage.getItem("admin_token") : localStorage.getItem("user_session");
  const token = saved?.startsWith(admin ? "adm_token_" : "usr2_") ? saved : null;
  const isLogin = path.endsWith("/connect-account") || path.endsWith("/login");
  if (path.startsWith("/api/applications") && !isLogin && !token) {
    throw new ApiError(401, "Masuk dengan kode akses di Pengaturan untuk membuka pelacak.");
  }
  if (token && !isLogin && (admin || path.startsWith("/api/applications") || path === "/api/dashboard")) {
    headers.set(admin ? "Authorization" : "X-User-Session", admin ? `Bearer ${token}` : token);
  }
  let res: Response;
  try {
    res = await fetch(`${API_BASE}${path}`, { ...options, headers, signal: options?.signal ?? AbortSignal.timeout(20000) });
  } catch (error) {
    if (options?.signal?.aborted) throw error;
    throw new ApiError(0, "Server tidak dapat dihubungi. Periksa koneksi dan coba lagi.");
  }
  if (!res.ok) {
    if (res.status === 401 && !isLogin && token) {
      const storage = admin ? sessionStorage : localStorage;
      const key = admin ? "admin_token" : "user_session";
      if (storage.getItem(key) === token) storage.removeItem(key);
    }
    const body = await res.json().catch(() => null);
    throw new ApiError(res.status, typeof body?.detail === "string" ? body.detail : `Permintaan gagal (HTTP ${res.status}). Coba lagi nanti.`);
  }
  if (res.status === 204) return undefined as T;
  return res.json();
}

import type {
  AnalyticsData,
  Application,
  ApplicationListResponse,
  DashboardData,
  ScrapeCleanupPreview,
  ScrapeCleanupRequest,
  ScrapeCleanupResponse,
  ScrapeConfig,
  ScrapeLog,
  VacancyListResponse,
  VacancyObservation,
} from "@/types";

export const api = {
  /* Dashboard */
  dashboard: () => request<DashboardData>("/api/dashboard"),
  dashboardAnalytics: (prodi = "Sistem Informasi") =>
    request<AnalyticsData>(`/api/dashboard/analytics?prodi=${encodeURIComponent(prodi)}`),

  /* Vacancies */
  vacancyHistory: (id: number, signal: AbortSignal) =>
    request<{ items: VacancyObservation[] }>(`/api/vacancies/${id}/history`, { signal }),
  vacancyFilters: () => request<{ nama_provinsi: string[]; nama_kabupaten: string[]; batch: string[] }>("/api/vacancies/filters"),
  vacancies: (params: Record<string, string> = {}, signal?: AbortSignal) => {
    const qs = new URLSearchParams(params).toString();
    return request<VacancyListResponse>(`/api/vacancies?${qs}`, { signal });
  },

  /* Applications */
  applications: (status = "") => {
    const qs = status ? `?status=${status}` : "";
    return request<ApplicationListResponse>(`/api/applications${qs}`);
  },
  applicationSummary: () =>
    request<{ total: number; belum_melamar: number; terkirim: number; shortlist: number; ditolak: number; avg_peluang: number }>(
      "/api/applications/summary"
    ),
  createApplication: (vacancy_id: number, status = "BELUM_MELAMAR") =>
    request<Application>("/api/applications", {
      method: "POST",
      body: JSON.stringify({ vacancy_id, status }),
    }),
  updateApplication: (id: number, data: { status?: string; catatan_pribadi?: string }) =>
    request<Application>(`/api/applications/${id}`, {
      method: "PATCH",
      body: JSON.stringify(data),
    }),
  deleteApplication: (id: number) =>
    request<void>(`/api/applications/${id}`, { method: "DELETE" }),

  /* Scraping */
  triggerScrape: (kode_provinsi = "", source_type = "explorer") =>
    request<{ message: string; log_id: number | null }>("/api/scrape/trigger", {
      method: "POST",
      body: JSON.stringify({ kode_provinsi, source_type }),
    }),
  scrapeLogs: () => request<ScrapeLog[]>("/api/scrape/logs"),
  scrapeConfigs: () => request<ScrapeConfig[]>("/api/scrape/config"),
  updateScrapeConfig: (id: number, data: Partial<ScrapeConfig>) =>
    request<ScrapeConfig>(`/api/scrape/config/${id}`, {
      method: "PUT",
      body: JSON.stringify(data),
    }),
  previewScrapeCleanup: (data: ScrapeCleanupRequest) =>
    request<ScrapeCleanupPreview>("/api/scrape/cleanup/preview", {
      method: "POST",
      body: JSON.stringify(data),
    }),
  executeScrapeCleanup: (data: ScrapeCleanupRequest) =>
    request<ScrapeCleanupResponse>("/api/scrape/cleanup", {
      method: "POST",
      body: JSON.stringify(data),
    }),
  syncJson: (json_text: string) =>
    request<{ synced_count: number }>("/api/applications/sync-json", {
      method: "POST", body: JSON.stringify({ json_text }),
    }),
  connectAccount: (data: { create: true } | { access_code: string }) =>
    request<{ user_session: string; access_code?: string }>("/api/applications/connect-account", {
      method: "POST", body: JSON.stringify(data),
    }),
  disconnectAccount: () => request<void>("/api/applications/logout", { method: "POST" }),

  /* Admin Session Auth */
  adminLogin: (pin: string) =>
    request<{ message: string; token: string; expires_in: number }>("/api/admin/login", {
      method: "POST",
      body: JSON.stringify({ pin }),
    }),
  adminLogout: () =>
    request<{ message: string }>("/api/admin/logout", { method: "POST" }),
  adminVerify: () =>
    request<{ valid: boolean; message: string }>("/api/admin/verify"),
};

export function cleanText(text: string | null | undefined): string {
  if (!text) return "";
  return text
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, " ");
}

export function getKemnakerOfficialUrl(vacancy: { detail_url?: string; maganghub_id?: string; posisi?: string } | null | undefined): string {
  if (!vacancy) return "https://maganghub.kemnaker.go.id/magang-nasional/lowongan";

  // 1. If valid detail_url from Kemnaker exists, unescape HTML entity &amp; to &
  if (vacancy.detail_url && vacancy.detail_url.startsWith("https://maganghub.kemnaker.go.id/")) {
    return vacancy.detail_url.replace(/&amp;/g, "&");
  }

  // 2. If maganghub_id UUID exists, build exact Kemnaker slug (preserving & symbols)
  if (vacancy.maganghub_id) {
    const rawPosisi = (vacancy.posisi || "lowongan").replace(/&amp;/g, "&");
    const cleanSlug = rawPosisi
      .replace(/[^a-zA-Z0-9\s-&]/g, "")
      .trim()
      .toLowerCase()
      .replace(/\s+/g, "-")
      .replace(/-+/g, "-");

    return `https://maganghub.kemnaker.go.id/magang-nasional/lowongan/${cleanSlug}-${encodeURIComponent(vacancy.maganghub_id)}`;
  }

  // 3. Fallback search URL by keyword
  if (vacancy.posisi) {
    const searchKeyword = vacancy.posisi.replace(/\(.*?\)/g, "").trim();
    return `https://maganghub.kemnaker.go.id/magang-nasional/lowongan?search=${encodeURIComponent(searchKeyword)}`;
  }

  return "https://maganghub.kemnaker.go.id/magang-nasional/lowongan";
}

export function getKemnakerSearchUrl(vacancy: { posisi?: string; nama_perusahaan?: string } | null | undefined): string {
  if (!vacancy || !vacancy.posisi) return "https://maganghub.kemnaker.go.id/magang-nasional/lowongan";
  const query = vacancy.posisi.replace(/\(.*?\)/g, "").trim();
  return `https://maganghub.kemnaker.go.id/magang-nasional/lowongan?search=${encodeURIComponent(query)}`;
}
