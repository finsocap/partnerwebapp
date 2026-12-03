import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Award, Briefcase, CheckCircle2, CreditCard, FileText, Home, LogOut, Mail, MapPin, Phone, ShieldCheck } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { partnerApi } from "../api/partnerApi";
import { getPartnerToken } from "../api/client";
import { toTitleCase } from "../utils/formatters";

export default function ProfilePage() {
  const { partner, logout } = useAuth();
  const navigate = useNavigate();
  const [me, setMe] = useState<any>(partner);

  useEffect(() => {
    partnerApi.auth
      .me()
      .then((r) => {
        if (r.data) setMe(r.data);
      })
      .catch(() => {});
  }, []);

  const p = me || partner || {};
  const businessName = p.businessName || p.shopName || p.firmName;
  const locationText = p.hubLocation || [toTitleCase(p.city), toTitleCase(p.state)].filter(Boolean).join(", ");
  const addressText = p.currentAddress || p.completeShopAddress || p.address;
  const aadhaarNum = p.adhaarNumber || p.aadhaarNumber;

  const kycDocs: Array<{ label: string; url: string; fileName?: string }> =
    Array.isArray(p.documents) && p.documents.length > 0
      ? p.documents.map((d: any) => ({
          label:
            d.type === "panDoc"
              ? "PAN Document"
              : d.type === "adhaarDoc" || d.type === "aadhaarDoc"
              ? "Aadhaar Document"
              : d.type === "shopDoc"
              ? "Shop / Business Document"
              : d.type || "KYC Document",
          url: d.fileUrl || d.url,
          fileName: d.fileName,
        }))
      : [
          { label: "PAN Document", url: p.panDoc || p.panDocUrl || p.panDocumentUrl, fileName: "pan-doc" },
          { label: "Aadhaar Document", url: p.adhaarDoc || p.aadhaarDoc || p.aadhaarDocUrl || p.aadhaarDocUrl, fileName: "aadhaar-doc" },
          { label: "Shop / Business Document", url: p.shopDoc || p.shopDocUrl || p.shopDocumentUrl, fileName: "shop-doc" },
        ].filter((d) => Boolean(d.url));

  const handleAuthFile = async (rawUrl: string, fileName?: string) => {
    const url = rawUrl.startsWith("http")
      ? rawUrl
      : rawUrl.startsWith("/api/")
      ? `https://finsocap.cloud${rawUrl}`
      : `https://finsocap.cloud/api${rawUrl.startsWith("/") ? "" : "/"}${rawUrl}`;
    try {
      const token = getPartnerToken();
      const res = await fetch(url, { headers: token ? { Authorization: `Bearer ${token}` } : {} });
      if (!res.ok) throw new Error("Failed");
      const blob = await res.blob();
      const objUrl = URL.createObjectURL(blob);
      if (fileName) {
        const a = document.createElement("a");
        a.href = objUrl;
        a.download = fileName;
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(objUrl);
      } else {
        window.open(objUrl, "_blank");
      }
    } catch {
      window.open(url, "_blank");
    }
  };

  return (
    <div className="max-w-3xl mx-auto bg-white rounded-3xl border border-slate-200/80 overflow-hidden shadow-xs">
      <div className="bg-gradient-to-r from-[#eef2ff] via-[#e0e7ff] to-[#f0fdf4] p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100">
        <div className="flex items-center gap-4">
          <div className="relative shrink-0">
            <div className="w-16 h-16 rounded-full bg-[#0f172a] text-white text-2xl font-black flex items-center justify-center uppercase shadow-sm">
              {(p.name || "P").slice(0, 1)}
            </div>
            <span className="w-3.5 h-3.5 rounded-full bg-[#10b981] border-2 border-white absolute bottom-0.5 right-0.5" />
          </div>
          <div className="space-y-1">
            <h1 className="text-xl font-black text-slate-900">{toTitleCase(p.name) || "Partner"}</h1>
            <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
              <span className="inline-flex items-center gap-1">
                <Mail className="w-3.5 h-3.5 text-[#2563eb]" />
                {p.email || "—"}
              </span>
              {p.phone && (
                <span className="inline-flex items-center gap-1">
                  <Phone className="w-3.5 h-3.5 text-[#2563eb]" />
                  {p.phone}
                </span>
              )}
            </div>
          </div>
        </div>

        <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#10b981]/15 text-[#0f766e] border border-[#10b981]/30 text-xs font-extrabold self-start sm:self-center">
          <CheckCircle2 className="w-3.5 h-3.5" />
          <span>{p.kycStatus || "APPROVED"}</span>
        </span>
      </div>

      <div className="p-6 sm:p-8 space-y-6">
        <div className="grid sm:grid-cols-2 gap-5 text-xs">
          <div className="flex items-start gap-3">
            <Briefcase className="w-4 h-4 text-[#2563eb] mt-0.5 shrink-0" />
            <div>
              <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 block">
                Business / Shop Name
              </span>
              <strong className="text-sm text-slate-900 mt-0.5 block">
                {toTitleCase(businessName) || "—"}
              </strong>
            </div>
          </div>

          <div className="flex items-start gap-3 sm:border-l sm:border-slate-100 sm:pl-6">
            <MapPin className="w-4 h-4 text-[#2563eb] mt-0.5 shrink-0" />
            <div>
              <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 block">
                Location / Hub
              </span>
              <strong className="text-sm text-slate-900 mt-0.5 block">
                {locationText || "—"}
              </strong>
            </div>
          </div>

          {addressText && (
            <div className="flex items-start gap-3">
              <Home className="w-4 h-4 text-[#2563eb] mt-0.5 shrink-0" />
              <div>
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 block">
                  Address
                </span>
                <strong className="text-sm text-slate-900 mt-0.5 block">{toTitleCase(addressText)}</strong>
              </div>
            </div>
          )}

          {p.franchiseTier && (
            <div className="flex items-start gap-3 sm:border-l sm:border-slate-100 sm:pl-6">
              <Award className="w-4 h-4 text-[#2563eb] mt-0.5 shrink-0" />
              <div>
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 block">
                  Franchise Tier
                </span>
                <strong className="text-sm text-slate-900 mt-0.5 block">{p.franchiseTier}</strong>
              </div>
            </div>
          )}

          {p.panNumber && (
            <div className="flex items-start gap-3">
              <CreditCard className="w-4 h-4 text-[#2563eb] mt-0.5 shrink-0" />
              <div>
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 block">
                  PAN Number
                </span>
                <strong className="text-sm font-mono text-slate-900 mt-0.5 block">{p.panNumber}</strong>
              </div>
            </div>
          )}

          {aadhaarNum && (
            <div className="flex items-start gap-3 sm:border-l sm:border-slate-100 sm:pl-6">
              <ShieldCheck className="w-4 h-4 text-[#2563eb] mt-0.5 shrink-0" />
              <div>
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 block">
                  Aadhaar Number
                </span>
                <strong className="text-sm font-mono text-slate-900 mt-0.5 block">{aadhaarNum}</strong>
              </div>
            </div>
          )}
        </div>

        {kycDocs.length > 0 && (
          <div className="pt-4 border-t border-slate-100 space-y-3">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-400">KYC Documents</h3>
            <div className="grid sm:grid-cols-3 gap-3">
              {kycDocs.map((doc) => (
                <div key={doc.label} className="p-3 rounded-2xl bg-slate-50 border border-slate-200/70 space-y-2">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
                    <FileText className="w-3.5 h-3.5 text-[#2563eb] shrink-0" />
                    <span className="truncate">{doc.label}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleAuthFile(doc.url)}
                      className="flex-1 py-1 rounded-full border border-slate-200 bg-white text-[10px] font-bold cursor-pointer"
                    >
                      View
                    </button>
                    <button
                      type="button"
                      onClick={() => handleAuthFile(doc.url, doc.fileName || doc.label)}
                      className="flex-1 py-1 rounded-full bg-[#2563eb] text-white text-[10px] font-bold cursor-pointer"
                    >
                      Download
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        <div>
          <button
            type="button"
            onClick={() => {
              logout();
              navigate("/login");
            }}
            className="px-5 py-2.5 rounded-full bg-gradient-to-r from-[#2563eb] to-[#1d4ed8] text-white text-xs font-bold inline-flex items-center gap-2 cursor-pointer shadow-sm"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Logout</span>
          </button>
        </div>
      </div>
    </div>
  );
}
