export function generateId(prefix = "id"): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}_${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}`;
}

export function deepClone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

export function formatShortDate(isoDate: string | null | undefined): string {
  if (!isoDate) return "—";
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function isFollowUpDueOrOverdue(followUpDate: string | null): boolean {
  if (!followUpDate) return false;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const due = new Date(followUpDate);
  due.setHours(0, 0, 0, 0);
  return due.getTime() <= today.getTime();
}

export function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(" ");
}

const SHORT_MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

/**
 * Converts "YYYY-MM" (e.g. "2023-01") into ATS-friendly "Jan 2023".
 * Leaves "Present", "March 2025", or "2024" unchanged.
 */
export function formatResumeDate(raw: string | null | undefined): string {
  const val = (raw ?? "").trim();
  if (!val) return "";
  const match = /^(\d{4})-(\d{1,2})$/.exec(val);
  if (!match) return val;
  const year = match[1];
  const monthIdx = Number(match[2]) - 1;
  if (monthIdx < 0 || monthIdx > 11) return val;
  return `${SHORT_MONTHS[monthIdx]} ${year}`;
}

/**
 * Formats a start/end date pair as a single inline string with an en-dash.
 */
export function formatResumeDateRange(
  start: string | null | undefined,
  end: string | null | undefined
): string {
  const s = formatResumeDate(start);
  const e = formatResumeDate(end);
  if (s && e) return `${s} – ${e}`;
  return s || e;
}

/**
 * Strips stray Markdown/LaTeX escape backslashes and normalizes corrupted/non-ASCII
 * characters (smart quotes, non-breaking hyphens, replacement chars, zero-width chars)
 * into clean standard ASCII equivalents for ATS & LinkedIn PDF compatibility.
 */
export function sanitizeResumeText(text: string): string {
  return text
    .replace(/\\([$%&#])/g, "$1")
    .replace(/[\u2018\u2019\u201A\u201B]/g, "'")
    .replace(/[\u201C\u201D\u201E\u201F]/g, '"')
    .replace(/[\u2010\u2011\u2012\u2212]/g, "-")
    .replace(/\u00A0/g, " ")
    .replace(/[\u200B-\u200D\uFEFF]/g, "")
    .replace(/\uFFFD/g, "");
}

/**
 * Normalizes a URL/domain string (replacing any special/corrupted dashes with ASCII `-`)
 * and returns a validated https:// or mailto: href, or null if invalid.
 */
export function toResumeHref(
  raw: string | null | undefined,
  kind?: "email" | "url"
): string | null {
  const cleaned = sanitizeResumeText(raw ?? "")
    .replace(/[\u2010-\u2015\u2212\uFFFD]/g, "-")
    .replace(/\s+/g, "")
    .trim();

  if (!cleaned) return null;

  if (kind === "email" || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleaned)) {
    return `mailto:${cleaned}`;
  }

  const candidate = /^https?:\/\//i.test(cleaned)
    ? cleaned
        : /^(www\.)?[a-z0-9-]+(\.[a-z0-9-]+)+([/?#].*)?$/i.test(cleaned)
    ? `https://${cleaned}`
    : null;

  if (!candidate) return null;

  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

export function sanitizeResumeUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return "";
  return trimmed
    .replace(/[\u2010-\u2015\u2212\uFFFD]/g, "-")
    .replace(/[\u200B-\u200D\uFEFF\u00A0]/g, "");
}

