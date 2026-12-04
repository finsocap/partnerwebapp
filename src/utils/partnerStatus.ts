import { PartnerProfile } from "../types/partner";

export type PartnerAccountStatus =
  | "APPROVED"
  | "PENDING"
  | "REJECTED"
  | "INACTIVE"
  | "UNKNOWN";

/**
 * Safely normalizes the partner's account status from the /partners/me response.
 * Checks top-level `status`, then `verification.accountStatus`, then `onboarding.status`.
 */
export function normalizePartnerStatus(
  partner: PartnerProfile | null | undefined
): PartnerAccountStatus {
  if (!partner) return "UNKNOWN";

  const raw =
    partner.status ??
    partner.verification?.accountStatus ??
    partner.onboarding?.status ??
    "";

  const normalized = String(raw).trim().toUpperCase();

  if (normalized === "APPROVED" || normalized === "ACTIVE") {
    return "APPROVED";
  }
  if (
    normalized === "PENDING" ||
    normalized === "UNDER_REVIEW" ||
    normalized === "SUBMITTED" ||
    normalized === "IN_REVIEW"
  ) {
    return "PENDING";
  }
  if (normalized === "REJECTED") {
    return "REJECTED";
  }
  if (
    normalized === "INACTIVE" ||
    normalized === "SUSPENDED" ||
    normalized === "DISABLED" ||
    normalized === "DEACTIVATED"
  ) {
    return "INACTIVE";
  }

  return "UNKNOWN";
}

export function getRejectionDetails(partner: PartnerProfile | null | undefined): {
  reason: string | null;
  rejectedAt: string | null;
} {
  if (!partner) return { reason: null, rejectedAt: null };
  const reason =
    typeof partner.rejectionReason === "string" && partner.rejectionReason.trim()
      ? partner.rejectionReason.trim()
      : null;
  const rejectedAt =
    typeof partner.reviewedAt === "string" && partner.reviewedAt.trim()
      ? partner.reviewedAt.trim()
      : null;
  return { reason, rejectedAt };
}

const RESTRICTED_ALLOWED_PREFIXES = ["/status", "/support", "/profile"];

/**
 * Determines whether a given route pathname is accessible for the partner's status.
 * APPROVED partners have full access; all other statuses (REJECTED, PENDING, INACTIVE, UNKNOWN)
 * are restricted to /status, /support, and /profile.
 */
export function isRouteAllowedForStatus(
  pathname: string,
  status: PartnerAccountStatus
): boolean {
  if (status === "APPROVED") return true;
  return RESTRICTED_ALLOWED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
}
