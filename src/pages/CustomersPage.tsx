import { FormEvent, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Briefcase, Mail, Phone, Plus, Search, Users, X } from "lucide-react";
import { partnerApi } from "../api/partnerApi";
import { CustomerItem, ServiceRequestItem } from "../types/partner";
import { toTitleCase } from "../utils/formatters";

export default function CustomersPage() {
  const [customers, setCustomers] = useState<CustomerItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({ name: "", phone: "", email: "", businessName: "" });

  const load = () => {
    Promise.allSettled([
      partnerApi.customers.list().then((r) => (Array.isArray(r.data) ? r.data : [])),
      partnerApi.serviceRequests.list().then((r) => {
        const raw = r.data as any;
        const list = Array.isArray(raw)
          ? raw
          : raw?.content || raw?.items || raw?.requests || raw?.serviceRequests || raw?.rows || raw?.data || [];
        return Array.isArray(list) ? list : [];
      }),
    ])
      .then(([custRes, reqRes]) => {
        const custList: CustomerItem[] = custRes.status === "fulfilled" ? custRes.value : [];
        const reqList: ServiceRequestItem[] = reqRes.status === "fulfilled" ? reqRes.value : [];
        const enriched = custList.map((c) => {
          if (c.businessName) return c;
          const match = reqList.find(
            (req: any) =>
              (String(req.customerId) === String(c.id) ||
                (req.customerName && req.customerName.trim().toLowerCase() === c.name.trim().toLowerCase())) &&
              (req.businessName || req.answers?.businessName)
          ) as any;
          return match ? { ...c, businessName: match.businessName || match.answers?.businessName } : c;
        });
        setCustomers(enriched);

        // For customers still missing businessName, fetch their latest service request detail
        const missing = enriched.filter((c) => !c.businessName);
        if (missing.length > 0) {
          Promise.allSettled(
            missing.map((c) => {
              const req = reqList.find(
                (r: any) =>
                  String(r.customerId) === String(c.id) ||
                  (r.customerName && r.customerName.trim().toLowerCase() === c.name.trim().toLowerCase())
              );
              return req ? partnerApi.serviceRequests.getById(req.id).then((res) => ({ custId: c.id, detail: res.data as any })) : Promise.resolve(null);
            })
          ).then((details) => {
            const map: Record<string, string> = {};
            details.forEach((d) => {
              if (d.status === "fulfilled" && d.value?.detail) {
                const bn = d.value.detail.businessName || d.value.detail.answers?.businessName;
                if (bn) map[String(d.value.custId)] = bn;
              }
            });
            if (Object.keys(map).length > 0) {
              setCustomers((prev) => prev.map((c) => (map[String(c.id)] ? { ...c, businessName: map[String(c.id)] } : c)));
            }
          });
        }
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    await partnerApi.customers.create(form);
    setModalOpen(false);
    setForm({ name: "", phone: "", email: "", businessName: "" });
    load();
  };

  const filtered = customers.filter((c) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      c.name.toLowerCase().includes(q) ||
      c.phone.includes(q) ||
      (c.businessName || "").toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl border border-slate-200/80 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-black text-slate-900">Customers ({customers.length})</h1>
          <p className="text-xs text-slate-500">Manage your onboarded clients &amp; businesses</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, phone..."
              className="pl-8 pr-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs"
            />
          </div>
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Customer</span>
          </button>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/80 p-5">
        {loading ? (
          <p className="text-xs text-slate-400 py-8 text-center">Loading customers...</p>
        ) : filtered.length === 0 ? (
          <div className="py-10 text-center space-y-2">
            <Users className="w-8 h-8 text-slate-300 mx-auto" />
            <p className="text-xs font-bold text-slate-600">No customers found</p>
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {filtered.map((c) => (
              <div
                key={c.id}
                className="bg-white rounded-2xl border border-slate-200/80 p-5 flex flex-col justify-between gap-4 hover:shadow-md transition-shadow"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-10 h-10 rounded-full bg-[#0f172a] text-white text-xs font-black flex items-center justify-center uppercase shrink-0">
                        {(c.name || "C").slice(0, 2)}
                      </div>
                      <div className="min-w-0">
                        <h3 className="text-sm font-black text-slate-900 truncate">{toTitleCase(c.name)}</h3>
                        {c.businessName && (
                          <p className="text-[11px] font-semibold text-slate-400 truncate">{toTitleCase(c.businessName)}</p>
                        )}
                      </div>
                    </div>
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#10b981]/15 text-[#0f766e] text-[10px] font-bold shrink-0">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#10b981]" />
                      Active
                    </span>
                  </div>

                  <div className="grid grid-cols-12 gap-2 bg-slate-50 rounded-xl p-3 text-xs items-center">
                    <div className="col-span-8 space-y-1.5 min-w-0">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <Phone className="w-3.5 h-3.5 text-[#2563eb] shrink-0" />
                        <span className="font-mono font-bold text-slate-800 truncate">{c.phone}</span>
                      </div>
                      <div className="flex items-center gap-1.5 min-w-0">
                        <Mail className="w-3.5 h-3.5 text-[#2563eb] shrink-0" />
                        <span className="text-slate-600 truncate">{c.email || "—"}</span>
                      </div>
                    </div>
                    {c.businessName && (
                      <div className="col-span-4 bg-white rounded-lg border border-slate-200/70 p-2 text-center min-w-0">
                        <Briefcase className="w-3.5 h-3.5 text-[#2563eb] mx-auto mb-0.5" />
                        <span className="text-[9px] font-bold text-slate-400 block">Business</span>
                        <span className="text-[10px] font-bold text-slate-800 truncate block">{c.businessName}</span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="pt-2 flex items-center justify-start">
                  <Link
                    to={`/customers/${c.id}`}
                    className="px-4 py-1.5 rounded-full border border-slate-200 bg-white hover:bg-slate-50 text-[#2563eb] text-xs font-bold transition-colors"
                  >
                    View Details →
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/45 backdrop-blur-sm">
          <form
            onSubmit={handleCreate}
            className="rounded-3xl border border-white shadow-2xl p-6 max-w-md w-full space-y-5 bg-gradient-to-br from-[#f6f7f9] via-[#eef2fb] to-[#e4f6f0]"
          >
            <div className="flex items-center justify-between">
              <div>
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#4a6bb3] block">Client Onboarding</span>
                <h3 className="text-lg font-black text-[#111827]">Add New Customer</h3>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-2 rounded-full bg-white border border-slate-200 text-slate-500 hover:text-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="bg-white rounded-2xl border border-slate-200/70 p-4 space-y-3 shadow-xs">
            <input required placeholder="Full Name *" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs" />
            <input required placeholder="Phone *" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs" />
            <input placeholder="Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs" />
            <input placeholder="Business Name" value={form.businessName} onChange={(e) => setForm({ ...form, businessName: e.target.value })} className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs" />
            </div>
            <button type="submit" className="w-full py-2.5 rounded-full bg-[#111827] hover:bg-[#1f2937] text-white text-xs font-bold cursor-pointer">
              Save Customer
            </button>
          </form>
        </div>
      )}
    </div>
  );
}

