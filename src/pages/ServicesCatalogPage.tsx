import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Clock, Search, ArrowRight, X } from "lucide-react";
import { partnerApi } from "../api/partnerApi";
import { RawBackendServiceItem } from "../types/partner";
import { formatInr, toTitleCase } from "../utils/formatters";

export default function ServicesCatalogPage() {
  const [services, setServices] = useState<RawBackendServiceItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("ALL");
  const [selectedService, setSelectedService] = useState<RawBackendServiceItem | null>(null);

  useEffect(() => {
    partnerApi.services
      .list()
      .then((r) => {
        const raw = r.data as unknown;
        const list = Array.isArray(raw)
          ? raw
          : Array.isArray((raw as any)?.services)
          ? (raw as any).services
          : Array.isArray((raw as any)?.items)
          ? (raw as any).items
          : [];
        setServices(list);
      })
      .catch((err: any) => {
        setError(err?.message || "Failed to load services");
        setServices([]);
      })
      .finally(() => setLoading(false));
  }, []);

  const categories = useMemo(() => {
    const set = new Set<string>();
    services.forEach((s) => s.category && set.add(s.category));
    return ["ALL", ...Array.from(set)];
  }, [services]);

  const filtered = useMemo(() => {
    return services.filter((s) => {
      if (category !== "ALL" && s.category !== category) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return s.name.toLowerCase().includes(q) || (s.category || "").toLowerCase().includes(q);
      }
      return true;
    });
  }, [services, category, search]);

  const renderServiceTitle = (name: string) => {
    const formatted = toTitleCase(name);
    const words = formatted.trim().split(/\s+/);
    if (words.length <= 2) return formatted;
    return (
      <>
        {words.slice(0, 2).join(" ")}
        <br />
        {words.slice(2).join(" ")}
      </>
    );
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl border border-slate-200/80 p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-black text-slate-900">Service Catalog ({filtered.length})</h1>
          <p className="text-xs text-slate-500">Select any service to launch the dynamic application wizard</p>
        </div>
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search GST, FSSAI, ITR, Licence..."
            className="w-full pl-9 pr-4 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs focus:outline-none focus:border-blue-500"
          />
        </div>
      </div>

      {categories.length > 1 && (
        <div className="flex flex-wrap gap-2">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold cursor-pointer transition-all ${
                category === cat ? "bg-blue-600 text-white shadow-xs" : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-50"
              }`}
            >
              {cat === "ALL" ? "All Categories" : cat}
            </button>
          ))}
        </div>
      )}

      {loading ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div key={n} className="h-44 rounded-2xl bg-white border border-slate-200 animate-pulse" />
          ))}
        </div>
      ) : error ? (
        <div className="bg-rose-50 rounded-2xl border border-rose-200 p-8 text-center text-xs font-bold text-rose-700">
          {error}
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-12 text-center text-xs text-slate-500">
          No services found matching your filter.
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((s) => {
            const govtFee = s.govtFee ?? (typeof s.baseGovernmentFee === "number" ? s.baseGovernmentFee : Number(s.baseGovernmentFee) || undefined);
            const renderServiceTitle = (name: string) => {
    const formatted = toTitleCase(name);
    const words = formatted.trim().split(/\s+/);
    if (words.length <= 2) return formatted;
    return (
      <>
        {words.slice(0, 2).join(" ")}
        <br />
        {words.slice(2).join(" ")}
      </>
    );
  };

  return (
              <div key={s.id} className="bg-white rounded-2xl border border-slate-200/80 p-5 flex flex-col justify-between gap-4 hover:shadow-md transition-shadow">
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 font-mono text-[10px] font-bold">
                        #{s.id}
                      </span>
                      {s.category && (
                        <span className="px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 text-[10px] font-bold">
                          {s.category}
                        </span>
                      )}
                      {s.badges?.map((badge, idx) => (
                        <span key={idx} className="px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200 text-[10px] font-bold">
                          {badge}
                        </span>
                      ))}
                      {!s.badges?.length && s.popular && (
                        <span className="px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200 text-[10px] font-bold">
                          Popular
                        </span>
                      )}
                    </div>
                    {s.processingTime && (
                      <span className="inline-flex items-center gap-1 text-[11px] text-slate-400 font-semibold">
                        <Clock className="w-3 h-3" />
                        {s.processingTime}
                      </span>
                    )}
                  </div>
                  <h3 className="text-base font-black text-slate-900 leading-snug">{renderServiceTitle(s.name)}</h3>
                  {(s.subtitle || s.description) && (
                    <p className="text-xs text-slate-500 line-clamp-2">{s.subtitle || s.description}</p>
                  )}

                  <div className="pt-1 grid grid-cols-2 gap-x-3 gap-y-1 text-[10px] text-slate-500">
                    {s.startingClientPrice !== undefined && (
                      <span>Client: <strong className="text-slate-800">{formatInr(s.startingClientPrice)}</strong></span>
                    )}
                    {s.startingPrice !== undefined && (
                      <span>Start: <strong className="text-slate-800">{formatInr(s.startingPrice)}</strong></span>
                    )}
                    {s.price !== undefined && (
                      <span>Price: <strong className="text-slate-800">{formatInr(s.price)}</strong></span>
                    )}
                    {govtFee !== undefined && (
                      <span>Govt Fee: <strong className="text-slate-800">{formatInr(govtFee)}</strong></span>
                    )}
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                  <div>
                    {s.partnerProfit !== undefined && (
                      <>
                        <span className="text-[10px] font-bold text-slate-400 block">Partner Profit</span>
                        <span className="text-xs font-black text-emerald-600">{formatInr(s.partnerProfit)}</span>
                      </>
                    )}
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => setSelectedService(s)}
                      className="px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-bold cursor-pointer transition-colors"
                    >
                      View Details
                    </button>
                    <Link
                      to={`/services/${s.id}/apply`}
                      className="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold inline-flex items-center gap-1"
                    >
                      <span>Apply</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {selectedService && (() => {
        const clientPrice = selectedService.startingClientPrice ?? selectedService.startingPrice ?? selectedService.price ?? 0;
        const govtFee = selectedService.govtFee ?? (typeof selectedService.baseGovernmentFee === "number" ? selectedService.baseGovernmentFee : Number(selectedService.baseGovernmentFee) || 0);
        const docs = Array.isArray(selectedService.requiredDocuments) ? selectedService.requiredDocuments : [];
        const renderServiceTitle = (name: string) => {
    const formatted = toTitleCase(name);
    const words = formatted.trim().split(/\s+/);
    if (words.length <= 2) return formatted;
    return (
      <>
        {words.slice(0, 2).join(" ")}
        <br />
        {words.slice(2).join(" ")}
      </>
    );
  };

  return (
          <div
            className="fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={() => setSelectedService(null)}
          >
            <div
              className="rounded-3xl border border-white shadow-2xl w-full max-w-2xl max-h-[88vh] overflow-y-auto p-6 space-y-5 bg-gradient-to-br from-[#f6f7f9] via-[#eef2fb] to-[#e4f6f0]"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Header */}
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-2">
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <span className="px-3.5 py-1.5 rounded-full bg-[#111827] text-white font-mono text-xs font-bold">
                      #{selectedService.id}
                    </span>
                    {selectedService.category && (
                      <span className="px-3.5 py-1.5 rounded-full bg-white text-[#4a6bb3] border border-slate-200/80 text-xs font-bold">
                        {selectedService.category}
                      </span>
                    )}
                    {selectedService.badges?.map((badge, idx) => (
                      <span key={idx} className="px-3.5 py-1.5 rounded-full bg-[#14b88a]/15 text-[#0f766e] border border-[#14b88a]/30 text-xs font-bold">
                        {badge}
                      </span>
                    ))}
                    {!selectedService.badges?.length && selectedService.popular && (
                      <span className="px-3.5 py-1.5 rounded-full bg-[#14b88a]/15 text-[#0f766e] border border-[#14b88a]/30 text-xs font-bold">
                        Popular
                      </span>
                    )}
                    {selectedService.processingTime && (
                      <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white text-slate-600 border border-slate-200/80 text-xs font-bold">
                        <Clock className="w-3.5 h-3.5 text-[#4a6bb3]" />
                        {selectedService.processingTime}
                      </span>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedService(null)}
                  className="p-2 rounded-full bg-white border border-slate-200 text-slate-500 hover:text-slate-800 cursor-pointer shrink-0"
                  aria-label="Close details"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Bento Grid: Description/Overview Left + Pricing Dark Card Right */}
              <div className="grid sm:grid-cols-12 gap-4">
                <div className="sm:col-span-7 bg-white rounded-2xl border border-slate-200/70 p-5 flex flex-col justify-between gap-4 shadow-xs">
                  <h2 className="text-2xl sm:text-3xl font-black text-[#111827] leading-tight">
                    {renderServiceTitle(selectedService.name)}
                  </h2>
                  {selectedService.overviewHtml && (
                    <div className="space-y-1.5 pt-3 border-t border-slate-100">
                      <h4 className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">Overview</h4>
                      <div
                        className="text-xs text-slate-600 leading-relaxed prose prose-sm max-w-none"
                        dangerouslySetInnerHTML={{ __html: selectedService.overviewHtml }}
                      />
                    </div>
                  )}
                </div>

                <div className="sm:col-span-5 bg-[#111827] text-white rounded-2xl p-5 flex flex-col justify-between gap-4 shadow-md">
                  <h4 className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">Fee &amp; Profit</h4>

                  {selectedService.partnerProfit !== undefined && (
                    <div className="py-3 flex flex-col items-center justify-center text-center gap-1">
                      <span className="text-5xl sm:text-6xl font-black text-[#14b88a] tabular-nums tracking-tight">{formatInr(selectedService.partnerProfit)}</span>
                      <span className="text-xs font-bold text-slate-300">Partner Profit</span>
                    </div>
                  )}

                  <div className="pt-3 border-t border-white/15 space-y-2 text-xs">
                    {selectedService.startingClientPrice !== undefined && (
                      <div className="flex justify-between items-center">
                        <span className="text-slate-400">Client Price</span>
                        <span className="font-black text-white">{formatInr(selectedService.startingClientPrice)}</span>
                      </div>
                    )}
                    {selectedService.startingPrice !== undefined && (
                      <div className="flex justify-between items-center">
                        <span className="text-slate-400">Starting Price</span>
                        <span className="font-bold text-slate-200">{formatInr(selectedService.startingPrice)}</span>
                      </div>
                    )}
                    {selectedService.price !== undefined && (
                      <div className="flex justify-between items-center">
                        <span className="text-slate-400">Price</span>
                        <span className="font-bold text-slate-200">{formatInr(selectedService.price)}</span>
                      </div>
                    )}
                    {selectedService.govtFee !== undefined && (
                      <div className="flex justify-between items-center">
                        <span className="text-slate-400">Govt Fee</span>
                        <span className="font-bold text-slate-200">{formatInr(selectedService.govtFee)}</span>
                      </div>
                    )}
                    {selectedService.baseGovernmentFee !== undefined && (
                      <div className="flex justify-between items-center">
                        <span className="text-slate-400">Base Govt Fee</span>
                        <span className="font-bold text-slate-200">{formatInr(Number(selectedService.baseGovernmentFee) || 0)}</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Required Documents Card */}
              {docs.length > 0 && (
                <div className="bg-white rounded-2xl border border-slate-200/70 p-4 space-y-2.5 shadow-xs">
                  <h4 className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                    Required Documents ({docs.length})
                  </h4>
                  <div className="grid sm:grid-cols-2 gap-2">
                    {docs.map((doc, idx) => (
                      <div key={idx} className="flex items-start gap-2 p-2.5 rounded-xl bg-slate-50 border border-slate-100 text-xs text-slate-700">
                        <span className="w-5 h-5 rounded-full bg-[#4a6bb3]/15 text-[#4a6bb3] text-[10px] font-black flex items-center justify-center shrink-0">
                          {idx + 1}
                        </span>
                        <span className="leading-snug">{doc}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Footer */}
              <div className="flex items-center justify-end gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => setSelectedService(null)}
                  className="px-4 py-2.5 rounded-full bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-bold cursor-pointer"
                >
                  Close
                </button>
                <Link
                  to={`/services/${selectedService.id}/apply`}
                  className="px-5 py-2.5 rounded-full bg-[#111827] hover:bg-[#1f2937] text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-sm"
                >
                  <span>Apply Now</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}

