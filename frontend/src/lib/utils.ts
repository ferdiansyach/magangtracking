import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/**
 * Opportunity / Win Rate Badge Token Helper according to DESIGN.md
 * - High Chance (Peluang Tinggi >= 70%): Emerald
 * - Medium Chance (Peluang Sedang 40-69%): Amber
 * - Low Chance / Persaingan Ketat (< 40%): Rose
 */
export function getPeluangBadgeInfo(prob: number) {
  const pct = Math.floor(Math.min(1, Math.max(0, prob)) * 100 + 1e-9);
  if (pct >= 70) {
    return {
      label: `Tinggi (${pct}%)`,
      shortLabel: `Tinggi (${pct}%)`,
      pct,
      colorClass: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30",
      dotClass: "bg-emerald-400",
      category: "HIGH",
    };
  }
  if (pct >= 40) {
    return {
      label: `Sedang (${pct}%)`,
      shortLabel: `Sedang (${pct}%)`,
      pct,
      colorClass: "bg-amber-500/15 text-amber-400 border-amber-500/30",
      dotClass: "bg-amber-400",
      category: "MEDIUM",
    };
  }
  return {
    label: `Kecil (${pct}%)`,
    shortLabel: `Kecil (${pct}%)`,
    pct,
    colorClass: "bg-rose-500/15 text-rose-400 border-rose-500/30",
    dotClass: "bg-rose-500",
    category: "LOW",
  };
}

/**
 * Clean & format job position titles from raw UPPERCASE to proper Title Case
 * Preserves common Indonesian/business acronyms.
 */
export function formatTitle(text: string | null | undefined): string {
  if (!text) return "";
  const cleaned = text
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, " ")
    .trim();

  // If text contains lowercase letters mixed with uppercase, return as is (already formatted)
  if (/[a-z]/.test(cleaned) && /[A-Z]/.test(cleaned)) {
    return cleaned;
  }

  // Acronyms to keep uppercase
  const acronyms = new Set(["SDM", "HR", "IT", "IP", "IIA", "IIB", "III", "IVA", "IVB", "VA", "VB", "UPT", "LPD", "BKN", "KUMHAM", "BKKBN", "KEMENKES", "KEMENHUB", "UI", "UX", "QA", "QC", "CEO", "CFO", "CTO"]);

  return cleaned
    .toLowerCase()
    .split(/\s+/)
    .map((word) => {
      const upper = word.toUpperCase();
      if (acronyms.has(upper)) return upper;
      // Capitalize first letter of normal word
      return word.charAt(0).toUpperCase() + word.slice(1);
    })
    .join(" ");
}

/**
 * Clean & format location/region strings
 */
export function formatLocation(location: string | null | undefined): string {
  if (!location) return "-";
  return location
    .replace(/&amp;/g, "&")
    .replace(/&nbsp;/g, " ")
    .trim();
}
