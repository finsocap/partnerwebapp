import { useEffect, useState } from "react";
import { HelpCircle, MapPin } from "lucide-react";
import { partnerApi } from "../api/partnerApi";

export default function SupportPage() {
  const [config, setConfig] = useState<Record<string, unknown> | null>(null);
  const [branches, setBranches] = useState<Array<Record<string, unknown>>>([]);

  useEffect(() => {
    partnerApi.support.config().then((r) => setConfig(r.data)).catch(() => {});
    partnerApi.support.branches().then((r) => setBranches(Array.isArray(r.data) ? r.data : [])).catch(() => {});
  }, []);

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl border border-slate-200/80 p-6 space-y-3">
        <div className="flex items-center gap-2">
          <HelpCircle className="w-5 h-5 text-blue-600" />
          <h1 className="text-xl font-black text-slate-900">Partner Help &amp; Support</h1>
        </div>
        <div className="grid sm:grid-cols-3 gap-4 text-xs pt-2">
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
            <span className="text-slate-400 font-bold uppercase text-[10px]">Support Email</span>
            <p className="font-bold text-slate-900 mt-1">{String(config?.email || "support@finsocap.cloud")}</p>
          </div>
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
            <span className="text-slate-400 font-bold uppercase text-[10px]">Helpline</span>
            <p className="font-bold text-slate-900 mt-1">{String(config?.phone || "+91 98765 43210")}</p>
          </div>
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
            <span className="text-slate-400 font-bold uppercase text-[10px]">Working Hours</span>
            <p className="font-bold text-slate-900 mt-1">{String(config?.hours || "Mon–Sat, 10 AM – 7 PM IST")}</p>
          </div>
        </div>
      </div>

      {branches.length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-6 space-y-3">
          <h2 className="text-base font-black text-slate-900">FinSoCap Branches</h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {branches.map((b, i) => (
              <div key={i} className="p-4 rounded-xl border border-slate-200 text-xs space-y-1">
                <p className="font-bold text-slate-900 flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-blue-600" />
                  <span>{String(b.name || b.city || "Branch")}</span>
                </p>
                <p className="text-slate-500">{String(b.address || "—")}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

