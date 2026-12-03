import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowUpRight,
  Bell,
  Briefcase,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  FileText,
  HelpCircle,
  IndianRupee,
  Plus,
  TrendingUp,
  Users,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { partnerApi } from "../api/partnerApi";
import { apiRequest } from "../api/client";
import {
  DashboardAnalyticsData,
  LedgerTransactionItem,
  MonthlyEarningsItem,
  NotificationSummaryData,
  RawBackendServiceItem,
  ServiceRequestItem,
} from "../types/partner";
import { formatDate, formatInr, getStatusBadgeClass, toTitleCase } from "../utils/formatters";

export default function DashboardHomePage() {
  const { partner } = useAuth();
  const [analytics, setAnalytics] = useState<DashboardAnalyticsData | null>(null);
  const [earnings, setEarnings] = useState<MonthlyEarningsItem[]>([]);
  const [requests, setRequests] = useState<ServiceRequestItem[]>([]);
  const [transactions, setTransactions] = useState<LedgerTransactionItem[]>([]);
  const [services, setServices] = useState<RawBackendServiceItem[]>([]);
  const [notifications, setNotifications] = useState<NotificationSummaryData | null>(null);
  const [paymentRequests, setPaymentRequests] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [openAccordion, setOpenAccordion] = useState<string>("services");

  useEffect(() => {
    Promise.allSettled([
      partnerApi.analytics.dashboard().then((r) => setAnalytics(r.data)),
      partnerApi.analytics.monthlyEarnings().then((r) => setEarnings(Array.isArray(r.data) ? r.data : [])),
      partnerApi.serviceRequests.list().then((r) => {
        const raw = r.data as any;
        const list = Array.isArray(raw)
          ? raw
          : raw?.content || raw?.items || raw?.requests || raw?.serviceRequests || raw?.rows || raw?.records || raw?.data || [];
        setRequests(Array.isArray(list) ? list : []);
      }),
      partnerApi.analytics.transactions().then((r) => setTransactions(Array.isArray(r.data) ? r.data : [])),
      partnerApi.services.list().then((r) => setServices(Array.isArray(r.data) ? r.data : [])),
      partnerApi.notifications.summary().then((r) => setNotifications(r.data)),
      apiRequest<any>("/partners/payment-requests")
        .then((r) => {
          const raw = r.data as any;
          const list: any[] = Array.isArray(raw) ? raw : raw?.items || raw?.content || [];
          setPaymentRequests(Array.isArray(list) ? list : []);
        })
        .catch(() => {}),
    ]).finally(() => setLoading(false));
  }, []);

  const totalApps = analytics?.totalApplications || requests.length;
  const completedFromRequests = requests.filter((r) =>
    (r.status || "").toUpperCase().includes("COMPLET")
  ).length;
  const completedApps = analytics?.completedApplications || completedFromRequests;
  const pendingFromRequests = requests.filter((r) => {
    const s = (r.status || "").toUpperCase();
    return s.includes("PENDING") || s.includes("REWORK") || s.includes("CLIENT");
  }).length;
  const pendingApps = analytics?.pendingApplications || pendingFromRequests;
  const activeClients =
    analytics?.activeClients ||
    new Set(requests.map((r) => r.customerId || r.customerName).filter(Boolean)).size;

  const completionRate = totalApps > 0 ? Math.round((completedApps / totalApps) * 100) : 0;
  const pendingRate = totalApps > 0 ? Math.round((pendingApps / totalApps) * 100) : 0;
  const otherRate = Math.max(0, 100 - completionRate - pendingRate);

  const pendingSettlementNet = useMemo(() => {
    return paymentRequests
      .filter((p) => {
        const st = String(p.status || "").toUpperCase();
        return st !== "PAID" && st !== "VERIFIED" && st !== "SETTLED" && st !== "COMPLETED";
      })
      .reduce((acc, p) => {
        const reqMatch = requests.find(
          (r) => String(r.id) === String(p.serviceRequestId || p.taskId)
        ) as any;
        const srvMatch = services.find(
          (s) =>
            (p.serviceId != null && Number(s.id) === Number(p.serviceId)) ||
            (p.serviceName && s.name.trim().toLowerCase() === p.serviceName.trim().toLowerCase()) ||
            (reqMatch?.serviceId != null && Number(s.id) === Number(reqMatch.serviceId)) ||
            (reqMatch?.serviceName && s.name.trim().toLowerCase() === reqMatch.serviceName.trim().toLowerCase())
        );
        const clientFee =
          Number(
            reqMatch?.pricingSnapshot?.startingClientPrice ??
              reqMatch?.fee ??
              reqMatch?.clientFee ??
              srvMatch?.startingClientPrice ??
              srvMatch?.startingPrice ??
              srvMatch?.price
          ) || 0;
        const govtFee =
          Number(
            reqMatch?.pricingSnapshot?.baseGovernmentFee ??
              reqMatch?.govtFee ??
              srvMatch?.govtFee ??
              srvMatch?.baseGovernmentFee
          ) || 0;
        const profit =
          Number(
            reqMatch?.pricingSnapshot?.partnerProfit ??
              reqMatch?.partnerProfit ??
              srvMatch?.partnerProfit
          ) || 0;
        const net = clientFee > 0 ? Math.max(0, clientFee + govtFee - profit) : Number(p.amountDue ?? p.amount) || 0;
        return acc + net;
      }, 0);
  }, [paymentRequests, requests, services]);

  const businessVolume =
    analytics?.businessVolume ||
    requests.reduce(
      (sum, r) => sum + (Number(r.clientFee ?? (r as any).pricingSnapshot?.startingClientPrice ?? (r as any).fee) || 0),
      0
    );

  const effectiveEarnings = useMemo(() => {
    if (earnings.length > 0) return earnings;
    const byMonth: Record<string, number> = {};
    requests.forEach((r) => {
      if (!(r.status || "").toUpperCase().includes("COMPLET")) return;
      const matchedService = services.find(
        (s) =>
          (r.serviceId != null && Number(s.id) === Number(r.serviceId)) ||
          (r.serviceName && s.name.trim().toLowerCase() === r.serviceName.trim().toLowerCase())
      );
      const profit =
        Number(
          r.partnerProfit ??
            (r as any).pricingSnapshot?.partnerProfit ??
            matchedService?.partnerProfit
        ) || 0;
      if (!profit || !r.createdAt) return;
      const d = new Date(r.createdAt);
      if (Number.isNaN(d.getTime())) return;
      const month = d.toLocaleString("en-US", { month: "short" });
      byMonth[month] = (byMonth[month] || 0) + profit;
    });
    return Object.entries(byMonth).map(([month, val]) => ({ month, earnings: val }));
  }, [earnings, requests, services]);

  const maxEarning = useMemo(() => {
    const vals = effectiveEarnings.map((e) => e.earnings || 0);
    return Math.max(1, ...vals);
  }, [effectiveEarnings]);

  const totalEarningsSum = useMemo(
    () => effectiveEarnings.reduce((acc, e) => acc + (e.earnings || 0), 0),
    [effectiveEarnings]
  );

  return (
    <div className="space-y-6">
      {/* Top Greeting + Segmented Progress + 3 Big KPI Counters */}
      <div className="flex flex-col xl:flex-row xl:items-end justify-between gap-6">
        <div className="space-y-4 flex-1">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl sm:text-4xl font-black tracking-tight text-[#0f172a]">
              Welcome back, {toTitleCase(partner?.name) || "Partner"}
            </h1>
            <span className="px-3 py-1 rounded-full bg-blue-600/10 text-blue-700 text-[11px] font-extrabold border border-blue-200">
              {partner?.kycStatus || "ACTIVE"}
            </span>
          </div>

          {/* Segmented Progress Pills (like reference) */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 max-w-xl">
            <div className="space-y-1 relative group">
              <span className="text-[11px] font-semibold text-slate-500 block">Completed</span>
              <div className="h-8 rounded-full bg-[#0f172a] text-white text-xs font-bold flex items-center px-3.5 cursor-help">
                {completionRate}%
              </div>
              <div className="hidden group-hover:block absolute left-0 top-full mt-1.5 z-20 w-52 p-2.5 rounded-xl bg-[#111827] text-white text-[11px] leading-snug shadow-lg pointer-events-none">
                {completedApps} of {totalApps} applications completed ({completionRate}%)
              </div>
            </div>
            <div className="space-y-1 relative group">
              <span className="text-[11px] font-semibold text-slate-500 block">Pending</span>
              <div className="h-8 rounded-full bg-[#14b88a] text-white text-xs font-bold flex items-center px-3.5 cursor-help">
                {pendingRate}%
              </div>
              <div className="hidden group-hover:block absolute left-0 top-full mt-1.5 z-20 w-52 p-2.5 rounded-xl bg-[#111827] text-white text-[11px] leading-snug shadow-lg pointer-events-none">
                {pendingApps} of {totalApps} applications pending or in review ({pendingRate}%)
              </div>
            </div>
            <div className="space-y-1 relative group">
              <span className="text-[11px] font-semibold text-slate-500 block">Business Volume</span>
              <div
                className="h-8 rounded-full border border-slate-300/80 text-slate-800 text-xs font-bold flex items-center px-3.5 truncate cursor-help"
                style={{
                  backgroundImage:
                    "repeating-linear-gradient(135deg, rgba(255,255,255,0.7), rgba(255,255,255,0.7) 6px, rgba(203,213,225,0.35) 6px, rgba(203,213,225,0.35) 12px)",
                }}
              >
                {formatInr(businessVolume)}
              </div>
              <div className="hidden group-hover:block absolute left-0 top-full mt-1.5 z-20 w-56 p-2.5 rounded-xl bg-[#111827] text-white text-[11px] leading-snug shadow-lg pointer-events-none">
                Total client fee across all {totalApps} submitted applications ({formatInr(businessVolume)})
              </div>
            </div>
          </div>
        </div>

        {/* Right: 3 Large KPI Numbers */}
        <div className="flex flex-wrap items-center gap-6 sm:gap-10">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-full bg-white border border-slate-200 flex items-center justify-center text-blue-600">
              <FileText className="w-4 h-4" />
            </div>
            <div>
              <span className="text-2xl sm:text-3xl font-black text-[#0f172a] leading-none block">{totalApps}</span>
              <span className="text-[11px] font-semibold text-slate-500">Applications</span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-full bg-white border border-slate-200 flex items-center justify-center text-indigo-600">
              <Users className="w-4 h-4" />
            </div>
            <div>
              <span className="text-2xl sm:text-3xl font-black text-[#0f172a] leading-none block">{activeClients}</span>
              <span className="text-[11px] font-semibold text-slate-500">Clients</span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-full bg-white border border-slate-200 flex items-center justify-center text-emerald-600">
              <Briefcase className="w-4 h-4" />
            </div>
            <div>
              <span className="text-2xl sm:text-3xl font-black text-[#0f172a] leading-none block">{services.length}</span>
              <span className="text-[11px] font-semibold text-slate-500">Services</span>
            </div>
          </div>
        </div>
      </div>

      {/* Bento Grid Row 1: 4 Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-5">
        {/* Card 1: Partner Profile Card */}
        <div className="rounded-3xl bg-gradient-to-br from-[#111827] via-[#4a6bb3] to-[#14b88a] text-white p-6 flex flex-col justify-between min-h-[260px] shadow-md">
          <div className="flex items-center justify-between">
            <div className="w-14 h-14 rounded-2xl bg-white/15 border border-white/20 flex items-center justify-center text-xl font-black uppercase">
              {(partner?.name || "P").slice(0, 2)}
            </div>
            <Link
              to="/profile"
              className="w-9 h-9 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center transition-colors"
              title="View Profile"
            >
              <ArrowUpRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="space-y-3 pt-6">
            <div>
              <h2 className="text-lg font-black">{partner?.name || "FinSoCap Partner"}</h2>
              <p className="text-xs text-blue-200">{partner?.email || "Partner Command Center"}</p>
            </div>
            <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/15">
              <span className="text-[11px] font-semibold text-blue-100">Pending Settlement</span>
              <span className="px-3 py-1 rounded-full bg-white text-[#0f172a] text-xs font-black">
                {formatInr(Number(analytics?.pendingSettlement) || pendingSettlementNet)}
              </span>
            </div>
          </div>
        </div>

        {/* Card 2: Earnings Progress Chart */}
        <div className="rounded-3xl apple-glass p-6 flex flex-col justify-between min-h-[260px]">
          <div className="flex items-start justify-between">
            <div>
              <h3 className="text-sm font-black text-[#0f172a]">Earnings</h3>
              <p className="text-2xl font-black text-[#0f172a] mt-1">{formatInr(totalEarningsSum)}</p>
              <span className="text-[11px] text-slate-400 font-semibold">Monthly partner profit</span>
            </div>
            <Link
              to="/earnings"
              className="w-8 h-8 rounded-full border border-slate-200 flex items-center justify-center text-slate-600 hover:bg-slate-50"
            >
              <ArrowUpRight className="w-4 h-4" />
            </Link>
          </div>

          {effectiveEarnings.length === 0 ? (
            <p className="text-xs text-slate-400 py-8 text-center">No earnings data yet.</p>
          ) : (
            <div className="flex items-end justify-between gap-2 h-28 pt-4">
              {effectiveEarnings.slice(-7).map((item, idx) => {
                const val = item.earnings || 0;
                const pct = Math.max(15, Math.round((val / maxEarning) * 100));
                const isLast = idx === effectiveEarnings.slice(-7).length - 1;
                return (
                  <div key={item.month} className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end">
                    <div
                      className={`w-2.5 rounded-full transition-all ${
                        isLast ? "bg-blue-600" : "bg-[#0f172a]"
                      }`}
                      style={{ height: `${pct}%` }}
                      title={`${item.month}: ${formatInr(val)}`}
                    />
                    <span className="text-[10px] font-bold text-slate-400">{item.month.slice(0, 3)}</span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Card 3: Completion Ring Card */}
        <div className="rounded-3xl apple-glass p-6 flex flex-col justify-between min-h-[260px]">
          <div className="flex items-start justify-between">
            <div>
              <h3 className="text-sm font-black text-[#0f172a]">Completion Rate</h3>
              <span className="text-[11px] text-slate-400 font-semibold">Applications overview</span>
            </div>
            <Link
              to="/requests"
              className="w-8 h-8 rounded-full border border-slate-200 flex items-center justify-center text-slate-600 hover:bg-slate-50"
            >
              <ArrowUpRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="flex items-center justify-center py-2">
            <div
              className="w-32 h-32 rounded-full flex items-center justify-center"
              style={{
                background: `conic-gradient(#2563eb ${completionRate * 3.6}deg, #e2e8f0 0deg)`,
              }}
            >
              <div className="w-24 h-24 rounded-full bg-white flex flex-col items-center justify-center">
                <span className="text-2xl font-black text-[#0f172a]">{completionRate}%</span>
                <span className="text-[10px] font-semibold text-slate-400">{completedApps}/{totalApps} Done</span>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between gap-2">
            <Link
              to="/services"
              className="flex-1 py-2 rounded-full bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold text-center inline-flex items-center justify-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Apply</span>
            </Link>
            <Link
              to="/customers"
              className="flex-1 py-2 rounded-full border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-bold text-center"
            >
              + Customer
            </Link>
          </div>
        </div>

        {/* Card 4: Application Pipeline (Dark Card like Onboarding Task) */}
        <div className="rounded-3xl apple-glass-dark text-white p-6 flex flex-col justify-between min-h-[260px]">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-black">Recent Requests</h3>
            <span className="text-lg font-black text-blue-400">
              {completedApps}/{totalApps}
            </span>
          </div>

          <div className="space-y-2.5 my-3 flex-1 overflow-y-auto max-h-44 pr-1">
            {loading ? (
              <p className="text-xs text-slate-400 py-4 text-center">Loading...</p>
            ) : requests.length === 0 ? (
              <p className="text-xs text-slate-400 py-4 text-center">No requests yet.</p>
            ) : (
              requests.slice(0, 4).map((r) => {
                const isDone = (r.status || "").toUpperCase().includes("COMPLET");
                return (
                  <Link
                    key={r.id}
                    to={`/requests/${r.id}`}
                    className="flex items-center justify-between gap-2.5 p-2.5 rounded-2xl bg-white/5 hover:bg-white/10 transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-bold truncate">{toTitleCase(r.serviceName)}</p>
                      <p className="text-[10px] text-slate-400 truncate">
                        {toTitleCase(r.customerName)} • {formatDate(r.createdAt)}
                      </p>
                    </div>
                    {isDone ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    ) : (
                      <Clock className="w-4 h-4 text-blue-400 shrink-0" />
                    )}
                  </Link>
                );
              })
            )}
          </div>

          <Link
            to="/requests"
            className="text-xs font-bold text-blue-400 hover:text-blue-300 inline-flex items-center gap-1"
          >
            <span>View all requests</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>

      {/* Bento Grid Row 2: Accordion Left + Recent Activity / Transactions Right */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left: Expandable Quick Sections */}
        <div className="lg:col-span-4 rounded-3xl apple-glass p-5 space-y-2">
          {[
            {
              key: "services",
              title: `Popular Services (${services.length})`,
              content: (
                <div className="space-y-2 pt-2">
                  {services.slice(0, 3).map((s) => (
                    <Link
                      key={s.id}
                      to={`/services/${s.id}/apply`}
                      className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 hover:bg-blue-50 transition-colors"
                    >
                      <span className="text-xs font-bold text-slate-800 truncate pr-2">{s.name}</span>
                      <span className="text-xs font-black text-emerald-600 shrink-0">{formatInr(s.partnerProfit)}</span>
                    </Link>
                  ))}
                  {services.length === 0 && <p className="text-xs text-slate-400">No services available.</p>}
                </div>
              ),
            },
            {
              key: "settlement",
              title: "Settlement & Payouts",
              content: (
                <div className="pt-2 space-y-2">
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-500">Pending Settlement</span>
                    <span className="font-black text-slate-900">{formatInr(analytics?.pendingSettlement)}</span>
                  </div>
                  <Link to="/payouts" className="text-xs font-bold text-blue-600 hover:underline inline-flex items-center gap-1">
                    <IndianRupee className="w-3.5 h-3.5" />
                    <span>View Payouts</span>
                  </Link>
                </div>
              ),
            },
          ].map((sec) => {
            const isOpen = openAccordion === sec.key;
            return (
              <div key={sec.key} className="border-b border-slate-100 last:border-b-0 pb-2">
                <button
                  type="button"
                  onClick={() => setOpenAccordion(isOpen ? "" : sec.key)}
                  className="w-full flex items-center justify-between py-2 text-xs font-black text-[#0f172a] cursor-pointer"
                >
                  <span>{sec.title}</span>
                  {isOpen ? <ChevronUp className="w-4 h-4 text-slate-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
                </button>
                {isOpen && sec.content}
              </div>
            );
          })}
        </div>

        {/* Right: Recent Ledger Transactions */}
        <div className="lg:col-span-8 rounded-3xl apple-glass p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-black text-[#0f172a]">Recent Transactions &amp; Activity</h3>
              <p className="text-[11px] text-slate-400 font-semibold">Latest partner ledger entries</p>
            </div>
            <Link to="/earnings" className="text-xs font-bold text-blue-600 hover:underline inline-flex items-center gap-1">
              <TrendingUp className="w-3.5 h-3.5" />
              <span>Full Ledger</span>
            </Link>
          </div>

          {transactions.length === 0 && requests.length === 0 ? (
            <p className="text-xs text-slate-400 py-8 text-center">No recent transactions.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-100 text-[10px] font-extrabold uppercase text-slate-400">
                    <th className="py-2 pr-3">Description</th>
                    <th className="py-2 px-3">Type</th>
                    <th className="py-2 px-3">Date</th>
                    <th className="py-2 pl-3 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {transactions.length > 0
                    ? transactions.slice(0, 5).map((tx, idx) => (
                        <tr key={tx.id || idx} className="hover:bg-slate-50/80">
                          <td className="py-3 pr-3 font-bold text-slate-800">{tx.description || "Partner Transaction"}</td>
                          <td className="py-3 px-3">
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${getStatusBadgeClass(tx.type || "CREDIT")}`}>
                              {tx.type || "CREDIT"}
                            </span>
                          </td>
                          <td className="py-3 px-3 text-slate-400">{formatDate(tx.createdAt)}</td>
                          <td className="py-3 pl-3 text-right font-black text-emerald-600 tabular-nums">{formatInr(tx.amount)}</td>
                        </tr>
                      ))
                    : requests.slice(0, 5).map((r) => {
                        const matchedService = services.find(
                          (s) =>
                            (r.serviceId != null && Number(s.id) === Number(r.serviceId)) ||
                            (r.serviceName && s.name.trim().toLowerCase() === r.serviceName.trim().toLowerCase())
                        );
                        const profit =
                          Number(
                            r.partnerProfit ??
                              (r as any).pricingSnapshot?.partnerProfit ??
                              matchedService?.partnerProfit
                          ) || 0;
                        return (
                          <tr key={r.id} className="hover:bg-slate-50/80">
                            <td className="py-3 pr-3 font-bold text-slate-800">
                              {toTitleCase(r.serviceName)} <span className="text-slate-400 font-normal">({toTitleCase(r.customerName)})</span>
                            </td>
                            <td className="py-3 px-3">
                              <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${getStatusBadgeClass(r.status)}`}>
                                {r.status}
                              </span>
                            </td>
                            <td className="py-3 px-3 text-slate-400">{formatDate(r.createdAt)}</td>
                            <td className="py-3 pl-3 text-right font-black text-emerald-600 tabular-nums">+{formatInr(profit)}</td>
                          </tr>
                        );
                      })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Partner Help & Support */}
      <div className="rounded-3xl apple-glass p-6 space-y-4">
        <div className="flex items-center gap-2">
          <HelpCircle className="w-5 h-5 text-blue-600" />
          <h3 className="text-base font-black text-[#111827]">Partner Help &amp; Support</h3>
        </div>
        <div className="grid sm:grid-cols-3 gap-4">
          <div className="p-4 rounded-2xl bg-white/70 border border-slate-200/70">
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 block">Support Email</span>
            <span className="text-xs font-bold text-slate-900 mt-1 block">support@finsocap.cloud</span>
          </div>
          <div className="p-4 rounded-2xl bg-white/70 border border-slate-200/70">
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 block">Helpline</span>
            <span className="text-xs font-bold text-slate-900 mt-1 block">+91 98765 43210</span>
          </div>
          <div className="p-4 rounded-2xl bg-white/70 border border-slate-200/70">
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 block">Working Hours</span>
            <span className="text-xs font-bold text-slate-900 mt-1 block">Mon–Sat, 10 AM – 7 PM IST</span>
          </div>
        </div>
      </div>
    </div>
  );
}
