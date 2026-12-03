export function formatInr(amount?: number | string | null): string {
  const num = Number(amount ?? 0);
  if (Number.isNaN(num)) return "₹0";
  return `₹${num.toLocaleString("en-IN")}`;
}

export function formatDate(dateStr?: string | null): string {
  if (!dateStr) return "—";
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return String(dateStr);
  return d.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function getStatusBadgeClass(status?: string): string {
  const s = (status || "").toUpperCase();
  if (s.includes("COMPLET") || s.includes("PAID") || s.includes("APPROV") || s.includes("VERIFIED")) {
    return "bg-emerald-50 text-emerald-700 border-emerald-200";
  }
  if (s.includes("PEND") || s.includes("WAIT") || s.includes("REWORK") || s.includes("REVIEW")) {
    return "bg-amber-50 text-amber-700 border-amber-200";
  }
  if (s.includes("REJECT") || s.includes("FAIL") || s.includes("CANCEL")) {
    return "bg-rose-50 text-rose-700 border-rose-200";
  }
  if (s.includes("PROGRESS") || s.includes("PROCESS")) {
    return "bg-blue-50 text-blue-700 border-blue-200";
  }
  return "bg-slate-100 text-slate-700 border-slate-200";
}


const ACRONYMS = new Set([
  "GST", "PAN", "KYC", "API", "OTP", "PDF", "URL", "ITR", "FSSAI",
  "DSC", "IEC", "MSME", "ROC", "MCA", "LLP", "UTR", "UPI", "QR",
  "IST", "ID", "ARN", "TRN", "GSTIN", "HSN", "SAC", "RCM", "ITC",
]);

const MINOR_WORDS = new Set(["and", "or", "of", "for", "the", "in", "on", "to", "by", "with", "at", "from"]);

export function toTitleCase(value?: string | null): string {
  if (!value) return "";
  const trimmed = value.trim();
  if (!trimmed || trimmed.includes("@") || /^https?:\/\//i.test(trimmed)) return trimmed;

  return trimmed
    .split(/\s+/)
    .map((word, index) => {
      const clean = word.replace(/[^a-zA-Z0-9]/g, "").toUpperCase();
      if (ACRONYMS.has(clean)) {
        return word.toUpperCase();
      }
      const lower = word.toLowerCase();
      if (index > 0 && MINOR_WORDS.has(lower)) {
        return lower;
      }
      return lower.charAt(0).toUpperCase() + lower.slice(1);
    })
    .join(" ");
}
