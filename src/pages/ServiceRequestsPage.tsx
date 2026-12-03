import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Search } from "lucide-react";
import { partnerApi } from "../api/partnerApi";
import { RawBackendServiceItem, ServiceRequestItem } from "../types/partner";
import { formatDate, formatInr, getStatusBadgeClass, toTitleCase } from "../utils/formatters";

export default function ServiceRequestsPage() {
  const [requests, setRequests] = useState<ServiceRequestItem[]>([]);
  const [services, setServices] = useState<RawBackendServiceItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");

  useEffect(() => {
    Promise.allSettled([
      partnerApi.serviceRequests.list().then((r) => {
        const raw = r.data as any;
        const list = Array.isArray(raw)
          ? raw
          : raw?.content || raw?.items || raw?.requests || raw?.serviceRequests || raw?.rows || raw?.records || raw?.data || [];
        return Array.isArray(list) ? list : [];
      }),
      partnerApi.services.list().then((r) => (Array.isArray(r.data) ? r.data : [])),
    ])
      .then(([reqRes, srvRes]) => {
        if (reqRes.status === "fulfilled") {
          setRequests(reqRes.value);
        } else {
          setError((reqRes.reason as any)?.message || "Failed to load service requests");
          setRequests([]);
        }
        if (srvRes.status === "fulfilled") {
          setServices(srvRes.value);
        }
      })
      .finally(() => setLoading(false));
  }, []);

  const API_STATUSES = [
    "ALL",
    "PENDING",
    "IN_PROGRESS",
    "SENT_FOR_REVIEW",
    "PENDING_FROM_CLIENT",
    "COMPLETED",
  ];
  const dynamicStatuses = Array.from(new Set(requests.map((r) => (r.status || "").toUpperCase()).filter(Boolean)));
  const statuses = Array.from(new Set([...API_STATUSES, ...dynamicStatuses]));

  const filtered = requests.filter((r) => {
    if (statusFilter !== "ALL" && (r.status || "").toUpperCase() !== statusFilter) return false;
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      r.serviceName.toLowerCase().includes(q) ||
      r.customerName.toLowerCase().includes(q) ||
      String(r.id).includes(q)
    );
  });

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl border border-slate-200/80 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-black text-slate-900">Service Requests ({filtered.length})</h1>
          <p className="text-xs text-slate-500">Track status, specialist chat, rework &amp; certificate unlocks</p>
        </div>
        <div className="relative w-full sm:w-72">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search ID, service, customer..."
            className="w-full pl-8 pr-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs"
          />
        </div>
      </div>

      {statuses.length > 1 && (
        <div className="flex items-center gap-2 flex-wrap">
          {statuses.map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold cursor-pointer transition-all ${
                statusFilter === st
                  ? "bg-[#2563eb] text-white shadow-xs"
                  : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-50"
              }`}
            >
              {st === "ALL" ? `All (${requests.length})` : `${st} (${requests.filter((r) => (r.status || "").toUpperCase() === st).length})`}
            </button>
          ))}
        </div>
      )}

      <div className="bg-white rounded-2xl border border-slate-200/80 p-5">
        {loading ? (
          <p className="text-xs text-slate-400 py-8 text-center">Loading service requests...</p>
        ) : error ? (
          <p className="text-xs font-bold text-rose-600 py-8 text-center">{error}</p>
        ) : filtered.length === 0 ? (
          <p className="text-xs text-slate-400 py-8 text-center">No service requests found.</p>
        ) : (
          <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-5">
            {filtered.map((r) => {
              const st = (r.status || "").toUpperCase();
              const progress = st.includes("COMPLET") ? 100 : st.includes("PROGRESS") || st.includes("PROCESS") ? 65 : 30;
              const matchedService = services.find(
                (s) =>
                  (r.serviceId != null && Number(s.id) === Number(r.serviceId)) ||
                  (r.serviceName && s.name.trim().toLowerCase() === r.serviceName.trim().toLowerCase())
              );
              const profit = Number(r.partnerProfit ?? (r as any).pricingSnapshot?.partnerProfit ?? matchedService?.partnerProfit) || 0;
              const fee =
                Number(
                  r.clientFee ??
                    (r as any).pricingSnapshot?.startingClientPrice ??
                    (r as any).fee ??
                    matchedService?.startingClientPrice ??
                    matchedService?.startingPrice ??
                    matchedService?.price
                ) || 0;
              const govtFee =
                Number(
                  r.govtFee ??
                    (r as any).pricingSnapshot?.baseGovernmentFee ??
                    matchedService?.govtFee ??
                    matchedService?.baseGovernmentFee
                ) || 0;
              return (
                <div
                  key={r.id}
                  className="bg-white rounded-2xl border border-slate-200/80 p-5 flex flex-col justify-between gap-4 hover:shadow-md transition-shadow"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-800 font-mono text-xs font-black">
                        #{r.id}
                      </span>
                      <span className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold border ${getStatusBadgeClass(r.status)}`}>
                        {r.status}
                      </span>
                    </div>

                    <h3 className="text-base font-black text-slate-900 leading-snug">{toTitleCase(r.serviceName)}</h3>

                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-[11px] font-bold">
                        <span className="text-slate-400">Progress</span>
                        <span className="text-slate-700">{progress}%</span>
                      </div>
                      <div className="h-2.5 rounded-full bg-slate-100 overflow-hidden">
                        <div
                          className={`h-full rounded-full ${progress === 100 ? "bg-[#14b88a]" : "bg-[#4a6bb3]"}`}
                          style={{ width: `${progress}%` }}
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2 bg-slate-50 rounded-xl p-3 text-xs">
                      <div>
                        <span className="text-[10px] font-bold text-slate-400 block">Client</span>
                        <span className="font-bold text-slate-800 truncate block">{toTitleCase(r.customerName)}</span>
                      </div>
                      <div className="text-right">
                        <span className="text-[10px] font-bold text-slate-400 block">Your Profit</span>
                        <span className="font-black text-[#14b88a]">+{formatInr(profit)}</span>
                      </div>
                      <div>
                        <span className="text-[10px] font-bold text-slate-400 block">Client Fee</span>
                        <span className="font-bold text-slate-800">{formatInr(fee)}</span>
                      </div>
                      <div className="text-right">
                        <span className="text-[10px] font-bold text-slate-400 block">Govt Fee</span>
                        <span className="font-bold text-slate-800">{formatInr(govtFee)}</span>
                      </div>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                    <span className="text-[11px] text-slate-400 font-semibold">
                      Submitted: {formatDate(r.createdAt)}
                    </span>
                    <Link
                      to={`/requests/${r.id}`}
                      className="px-4 py-2 rounded-full bg-[#4a6bb3] hover:bg-[#3b5998] text-white text-xs font-bold transition-colors shrink-0"
                    >
                      Track Status &gt;
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

