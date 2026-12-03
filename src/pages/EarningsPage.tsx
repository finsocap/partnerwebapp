import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { partnerApi } from "../api/partnerApi";
import { LedgerTransactionItem } from "../types/partner";
import { formatDate, formatInr } from "../utils/formatters";

export default function EarningsPage() {
  const [txs, setTxs] = useState<LedgerTransactionItem[]>([]);

  useEffect(() => {
    Promise.allSettled([
      partnerApi.analytics.transactions().then((r) => {
        const raw = r.data as any;
        const list = Array.isArray(raw) ? raw : raw?.items || raw?.content || raw?.data || [];
        return Array.isArray(list) ? list : [];
      }),
      partnerApi.serviceRequests.list().then((r) => {
        const raw = r.data as any;
        const list = Array.isArray(raw)
          ? raw
          : raw?.content || raw?.items || raw?.requests || raw?.serviceRequests || raw?.rows || raw?.data || [];
        return Array.isArray(list) ? list : [];
      }),
      partnerApi.services.list().then((r) => (Array.isArray(r.data) ? r.data : [])),
    ]).then(([txRes, reqRes, srvRes]) => {
      const txList = txRes.status === "fulfilled" ? txRes.value : [];
      if (txList.length > 0) {
        setTxs(txList);
        return;
      }
      const reqList = reqRes.status === "fulfilled" ? reqRes.value : [];
      const srvList = srvRes.status === "fulfilled" ? srvRes.value : [];
      const fallbackTxs: LedgerTransactionItem[] = reqList
        .filter((r: any) => String(r.status || "").toUpperCase().includes("COMPLET"))
        .map((r: any) => {
          const matched = srvList.find(
            (s: any) =>
              (r.serviceId != null && Number(s.id) === Number(r.serviceId)) ||
              (r.serviceName && s.name.trim().toLowerCase() === r.serviceName.trim().toLowerCase())
          );
          const profit = Number(r.partnerProfit ?? r.pricingSnapshot?.partnerProfit ?? matched?.partnerProfit) || 0;
          return {
            id: r.id,
            description: `${r.serviceName} (${r.customerName || "Client"})`,
            type: "CREDIT",
            createdAt: r.createdAt,
            amount: profit,
          };
        });
      setTxs(fallbackTxs);
    });
  }, []);

  const totalAmount = txs.reduce((sum, t) => sum + (Number(t.amount) || 0), 0);
  const avgAmount = txs.length > 0 ? Math.round(totalAmount / txs.length) : 0;

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl border border-slate-200/80 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-black text-slate-900">Earnings &amp; Ledger ({txs.length})</h1>
          <p className="text-xs text-slate-500">Detailed breakdown of partner commissions &amp; ledger credits</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <div className="px-4 py-2 rounded-2xl bg-[#111827] text-white">
            <span className="text-[10px] font-bold text-slate-400 block">Total Earnings</span>
            <span className="text-base font-black text-[#14b88a]">{formatInr(totalAmount)}</span>
          </div>
          <div className="px-4 py-2 rounded-2xl bg-slate-50 border border-slate-200">
            <span className="text-[10px] font-bold text-slate-400 block">Avg / Case</span>
            <span className="text-base font-black text-slate-900">{formatInr(avgAmount)}</span>
          </div>
        </div>
      </div>

      {txs.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-10 text-center text-xs text-slate-400">
          No ledger transactions found.
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {txs.map((t) => (
            <Link
              key={t.id}
              to={`/requests/${t.id}`}
              className="bg-white rounded-2xl border border-slate-200/80 p-5 flex flex-col justify-between gap-4 hover:shadow-md transition-shadow block"
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 font-mono text-[10px] font-bold">
                    #{t.id}
                  </span>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold ${
                      t.type === "CREDIT"
                        ? "bg-[#14b88a]/15 text-[#0f766e]"
                        : "bg-rose-50 text-rose-600"
                    }`}
                  >
                    {t.type}
                  </span>
                </div>
                <h3 className="text-sm font-black text-slate-900 leading-snug">{t.description}</h3>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                <span className="text-[11px] font-semibold text-slate-400">{formatDate(t.createdAt)}</span>
                <span
                  className={`text-lg font-black tabular-nums ${
                    t.type === "CREDIT" ? "text-[#14b88a]" : "text-rose-600"
                  }`}
                >
                  {t.type === "CREDIT" ? "+" : "-"}
                  {formatInr(t.amount)}
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

