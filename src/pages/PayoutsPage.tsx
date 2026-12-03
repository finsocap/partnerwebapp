import { useEffect, useState } from "react";
import { partnerApi } from "../api/partnerApi";
import { PayoutRecordItem } from "../types/partner";
import { formatDate, formatInr, getStatusBadgeClass } from "../utils/formatters";

export default function PayoutsPage() {
  const [payouts, setPayouts] = useState<PayoutRecordItem[]>([]);

  useEffect(() => {
    partnerApi.analytics.payouts().then((r) => setPayouts(Array.isArray(r.data) ? r.data : [])).catch(() => {});
  }, []);

  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 p-6 space-y-4">
      <h1 className="text-xl font-black text-slate-900">Payout History</h1>
      {payouts.length === 0 ? (
        <p className="text-xs text-slate-400 py-8 text-center">No payout records yet.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-100 text-[10px] font-extrabold uppercase text-slate-400">
                <th className="py-2.5 pr-3">UTR / Reference</th>
                <th className="py-2.5 px-3">Status</th>
                <th className="py-2.5 px-3">Date</th>
                <th className="py-2.5 pl-3 text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {payouts.map((p) => (
                <tr key={p.id}>
                  <td className="py-3 pr-3 font-mono font-bold text-slate-800">{p.utrNumber || `#${p.id}`}</td>
                  <td className="py-3 px-3">
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${getStatusBadgeClass(p.status)}`}>
                      {p.status}
                    </span>
                  </td>
                  <td className="py-3 px-3 text-slate-500">{formatDate(p.paidAt || p.createdAt)}</td>
                  <td className="py-3 pl-3 text-right font-black text-emerald-600 tabular-nums">{formatInr(p.amount)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

