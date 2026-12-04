import { Link, Navigate } from "react-router-dom";
import {
  AlertCircle,
  Ban,
  Clock,
  HeadphonesIcon,
  LogOut,
  RefreshCw,
  User,
  XCircle,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import {
  getRejectionDetails,
  normalizePartnerStatus,
} from "../utils/partnerStatus";

function formatDate(iso: string | null | undefined): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export default function PartnerStatusPage() {
  const { partner, logout, refreshProfile, profileLoading } = useAuth();
  const status = normalizePartnerStatus(partner);

  if (status === "APPROVED") {
    return <Navigate to="/" replace />;
  }

  const { reason, rejectedAt } = getRejectionDetails(partner);
  const formattedRejectionDate = formatDate(rejectedAt);
  const formattedSubmittedDate = formatDate(
    partner?.onboarding?.submittedAt || partner?.createdAt
  );

  const config = {
    REJECTED: {
      icon: XCircle,
      iconBg: "bg-red-50 text-red-600 border-red-200",
      badge: "bg-red-50 text-red-700 border-red-200",
      badgeText: "REJECTED",
      title: "Application Rejected",
      description:
        "Your partner onboarding application was not approved. Please review the reason below or contact our support team for assistance.",
    },
    PENDING: {
      icon: Clock,
      iconBg: "bg-amber-50 text-amber-600 border-amber-200",
      badge: "bg-amber-50 text-amber-700 border-amber-200",
      badgeText: "UNDER REVIEW",
      title: "Application Under Review",
      description:
        "Your partner application is currently being reviewed by our onboarding team. Operational features will unlock once your account is approved.",
    },
    INACTIVE: {
      icon: Ban,
      iconBg: "bg-slate-100 text-slate-600 border-slate-200",
      badge: "bg-slate-100 text-slate-700 border-slate-200",
      badgeText: "INACTIVE",
      title: "Account Inactive",
      description:
        "Your partner account is currently inactive. Operational routes are restricted. Please contact support to reactivate your account.",
    },
    UNKNOWN: {
      icon: AlertCircle,
      iconBg: "bg-slate-100 text-slate-600 border-slate-200",
      badge: "bg-slate-100 text-slate-700 border-slate-200",
      badgeText: "STATUS UNAVAILABLE",
      title: "Account Status Unavailable",
      description:
        "We could not verify your partner account status at the moment. Please refresh your status or contact support.",
    },
  }[status];

  const Icon = config.icon;

  return (
    <div className="max-w-2xl mx-auto py-8 px-4">
      <div className="bg-white rounded-3xl border border-slate-200/80 shadow-sm p-6 sm:p-8 space-y-6">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-4">
            <div
              className={`w-12 h-12 rounded-2xl border flex items-center justify-center shrink-0 ${config.iconBg}`}
            >
              <Icon className="w-6 h-6" />
            </div>
            <div>
              <span
                className={`inline-block text-[11px] font-semibold tracking-wide px-2.5 py-0.5 rounded-full border mb-1.5 ${config.badge}`}
              >
                {config.badgeText}
              </span>
              <h1 className="text-xl sm:text-2xl font-bold text-[#0f172a]">
                {config.title}
              </h1>
            </div>
          </div>
        </div>

        <p className="text-sm text-slate-600 leading-relaxed">
          {config.description}
        </p>

        {status === "REJECTED" && (
          <div className="rounded-2xl bg-red-50/60 border border-red-200/80 p-4 space-y-2">
            <div className="text-xs font-semibold uppercase tracking-wider text-red-700">
              Rejection Reason
            </div>
            <p className="text-sm text-[#0f172a] font-medium">
              {reason || "No specific rejection reason was provided by the backend."}
            </p>
            {formattedRejectionDate && (
              <p className="text-xs text-slate-500">
                Reviewed on: {formattedRejectionDate}
              </p>
            )}
          </div>
        )}

        {status === "PENDING" && formattedSubmittedDate && (
          <div className="rounded-2xl bg-slate-50 border border-slate-200/80 p-4 flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">
              Application Submitted
            </span>
            <span className="text-sm font-semibold text-[#0f172a]">
              {formattedSubmittedDate}
            </span>
          </div>
        )}

        <div className="pt-2 flex flex-wrap items-center gap-3">
          <Link
            to="/support"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#2563eb] text-white text-sm font-semibold hover:bg-blue-700 transition-colors"
          >
            <HeadphonesIcon className="w-4 h-4" />
            Contact Support
          </Link>

          <Link
            to="/profile"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-white border border-slate-200 text-[#0f172a] text-sm font-semibold hover:bg-slate-50 transition-colors"
          >
            <User className="w-4 h-4" />
            View Profile
          </Link>

          <button
            type="button"
            onClick={() => refreshProfile()}
            disabled={profileLoading}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-white border border-slate-200 text-slate-700 text-sm font-medium hover:bg-slate-50 transition-colors disabled:opacity-60 cursor-pointer"
          >
            <RefreshCw
              className={`w-4 h-4 ${profileLoading ? "animate-spin" : ""}`}
            />
            Refresh Status
          </button>

          <button
            type="button"
            onClick={logout}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-white border border-slate-200 text-slate-600 text-sm font-medium hover:bg-slate-50 transition-colors ml-auto cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            Logout
          </button>
        </div>
      </div>
    </div>
  );
}
