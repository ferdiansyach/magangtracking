/* ── API Client — fetch wrapper for the FastAPI backend ──────── */

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080";

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const adminToken = typeof window !== "undefined" ? sessionStorage.getItem("admin_token") || "" : "";
  const userSession = typeof window !== "undefined" ? localStorage.getItem("user_session") || "" : "";
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options?.headers as Record<string, string>),
  };

  // 1. For admin routes or when adminToken exists, use standard Authorization Bearer header
  if (path.startsWith("/api/admin") || path.startsWith("/api/scrape")) {
    if (adminToken) {
      headers["Authorization"] = `Bearer ${adminToken}`;
    }
  } else if (userSession) {
    // 2. For user application routes, attach X-User-Session
    headers["X-User-Session"] = userSession;
  }

  const res = await fetch(`${API_BASE}${path}`, {
    headers,
    ...options,
  });
  if (!res.ok) {
    const body = await res.text().catch(() => "");
    try {
      const parsed = JSON.parse(body);
      if (parsed.detail) throw new Error(parsed.detail);
    } catch (err: unknown) {
      if (err instanceof Error && err.message !== body) {
        throw err;
      }
    }
    throw new Error(`API ${res.status}: ${body}`);
  }
  if (res.status === 204) return undefined as T;
  return res.json();
}

/* ── Dashboard ───────────────────────────────────────────────── */

import type {
  AnalyticsData,
  Application,
  ApplicationListResponse,
  DashboardData,
  ScrapeConfig,
  ScrapeLog,
  VacancyListResponse,
} from "@/types";

export const api = {
  /* Dashboard */
  dashboard: () => request<DashboardData>("/api/dashboard"),
  dashboardAnalytics: (prodi = "Sistem Informasi") =>
    request<AnalyticsData>(`/api/dashboard/analytics?prodi=${encodeURIComponent(prodi)}`),

  /* Vacancies */
  vacancies: (params: Record<string, string> = {}) => {
    const qs = new URLSearchParams(params).toString();
    return request<VacancyListResponse>(`/api/vacancies?${qs}`);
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
  triggerScrape: (kode_provinsi = "", source_type = "official") =>
    request<{ message: string; log_id: number | null }>("/api/scrape/trigger", {
      method: "POST",
      body: JSON.stringify({ kode_provinsi, source_type }),
    }),
  scrapeStatus: () =>
    request<{ message: string }>("/api/scrape/status"),
  scrapeLogs: () => request<ScrapeLog[]>("/api/scrape/logs"),
  scrapeConfigs: () => request<ScrapeConfig[]>("/api/scrape/config"),
  createScrapeConfig: (data: { kode_provinsi: string; nama_provinsi: string; is_active?: boolean }) =>
    request<ScrapeConfig>("/api/scrape/config", {
      method: "POST",
      body: JSON.stringify(data),
    }),
  updateScrapeConfig: (id: number, data: Partial<ScrapeConfig>) =>
    request<ScrapeConfig>(`/api/scrape/config/${id}`, {
      method: "PUT",
      body: JSON.stringify(data),
    }),
  syncToken: (token: string) =>
    request<{ message: string; synced_count: number; items: unknown[] }>("/api/applications/sync-token", {
      method: "POST",
      body: JSON.stringify({ token }),
    }),
  syncJson: (json_text: string) =>
    request<{ message: string; synced_count: number; items: unknown[] }>("/api/applications/sync-json", {
      method: "POST",
      body: JSON.stringify({ json_text }),
    }),
  connectAccount: (username: string, password: string) =>
    request<{ message: string; user_session?: string; username?: string; synced_count: number; items: unknown[] }>("/api/applications/connect-account", {
      method: "POST",
      body: JSON.stringify({ username, password }),
    }),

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
  if (vacancy.detail_url && vacancy.detail_url.startsWith("https://maganghub.kemnaker.go.id")) {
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

    return `https://maganghub.kemnaker.go.id/magang-nasional/lowongan/${cleanSlug}-${vacancy.maganghub_id}`;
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
