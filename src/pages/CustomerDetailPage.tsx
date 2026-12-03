import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  Briefcase,
  Building2,
  CheckCircle2,
  Clock,
  FileCheck2,
  FileText,
  Hash,
  Home,
  Mail,
  MapPin,
  Phone,
  UploadCloud,
  User,
} from "lucide-react";
import { partnerApi } from "../api/partnerApi";
import { getPartnerToken } from "../api/client";
import { CustomerItem, ServiceRequestItem } from "../types/partner";
import { formatDate, getStatusBadgeClass } from "../utils/formatters";

export default function CustomerDetailPage() {
  const { customerId } = useParams();
  const [customer, setCustomer] = useState<CustomerItem | null>(null);
  const [requests, setRequests] = useState<ServiceRequestItem[]>([]);
  const [businessInfo, setBusinessInfo] = useState<Record<string, string>>({});
  const [partnerDocs, setPartnerDocs] = useState<any[]>([]);
  const [releasedDocs, setReleasedDocs] = useState<any[]>([]);

  useEffect(() => {
    Promise.all([
      partnerApi.customers.list().then((r) => {
        const raw = r.data as any;
        const list: CustomerItem[] = Array.isArray(raw) ? raw : raw?.items || raw?.content || raw?.data || [];
        return list.find((c) => String(c.id) === String(customerId)) || null;
      }),
      partnerApi.serviceRequests.list().then((r) => {
        const raw = r.data as any;
        const list: ServiceRequestItem[] = Array.isArray(raw)
          ? raw
          : raw?.content || raw?.items || raw?.requests || raw?.serviceRequests || raw?.rows || raw?.data || [];
        return Array.isArray(list) ? list : [];
      }),
    ])
      .then(([foundCustomer, allRequests]) => {
        setCustomer(foundCustomer);
        const custReqs = allRequests.filter(
          (req) =>
            String(req.customerId) === String(customerId) ||
            (foundCustomer?.name &&
              req.customerName &&
              req.customerName.trim().toLowerCase() === foundCustomer.name.trim().toLowerCase())
        );
        setRequests(custReqs);

        // Fetch full details (business info + uploaded docs + released certificates) for customer's requests
        Promise.allSettled(
          custReqs.slice(0, 10).map((r) =>
            partnerApi.serviceRequests.getById(r.id).then((res) => ({ req: r, detail: res.data as any }))
          )
        ).then((results) => {
          const bInfo: Record<string, string> = {};
          const pDocs: any[] = [];
          results.forEach((res) => {
            if (res.status !== "fulfilled" || !res.value.detail) return;
            const d = res.value.detail;
            const ans = d.answers || {};
            if (!bInfo.businessName && (d.businessName || ans.businessName)) bInfo.businessName = d.businessName || ans.businessName;
            if (!bInfo.businessType && ans.businessType) bInfo.businessType = ans.businessType;
            if (!bInfo.address && (ans.businessAddress || ans.address)) bInfo.address = ans.businessAddress || ans.address;
            if (!bInfo.city && ans.city) bInfo.city = ans.city;
            if (!bInfo.pinCode && ans.pinCode) bInfo.pinCode = ans.pinCode;
            if (Array.isArray(d.documents)) {
              d.documents.forEach((doc: any) => pDocs.push({ ...doc, _taskId: d.id, _serviceName: d.serviceName }));
            }
          });
          setBusinessInfo(bInfo);
          setPartnerDocs(pDocs);
        });

        // Fetch released certificates for completed requests
        const completedReqs = custReqs.filter((r) => String(r.status || "").toUpperCase().includes("COMPLET"));
        Promise.allSettled(
          completedReqs.slice(0, 10).map((r) =>
            partnerApi.serviceRequests.paidDocuments(r.id).then((res) => ({ taskId: r.id, serviceName: r.serviceName, data: res.data as any }))
          )
        ).then((results) => {
          const rDocs: any[] = [];
          results.forEach((res) => {
            if (res.status !== "fulfilled") return;
            const raw = res.value.data;
            const list = Array.isArray(raw) ? raw : raw?.items || raw?.data || [];
            list.forEach((doc: any) => rDocs.push({ ...doc, _taskId: res.value.taskId, _serviceName: res.value.serviceName }));
          });
          setReleasedDocs(rDocs);
        });
      })
      .catch(() => {});
  }, [customerId]);

  const handleAuthFile = async (url: string, fileName?: string) => {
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

  const resolveDocUrl = (doc: any) => {
    const rawPath = doc.downloadPath || doc.downloadUrl || doc.fileUrl || doc.url || (doc.id ? `/documents/${doc.id}/download` : "");
    if (!rawPath) return "";
    if (rawPath.startsWith("http")) return rawPath;
    if (rawPath.startsWith("/api/")) return `https://finsocap.cloud${rawPath}`;
    return `https://finsocap.cloud/api/partners/service-requests/${doc._taskId}${rawPath.startsWith("/") ? "" : "/"}${rawPath}`;
  };

  return (
    <div className="grid lg:grid-cols-12 gap-6">
      <div className="lg:col-span-4 bg-white rounded-3xl border border-slate-200/80 overflow-hidden h-fit shadow-xs">
        <div className="bg-gradient-to-br from-[#1d4ed8] via-[#2563eb] to-[#3b82f6] p-6 text-white flex items-center gap-4">
          <div className="w-14 h-14 rounded-full bg-white/20 border border-white/30 flex items-center justify-center shrink-0">
            <User className="w-7 h-7 text-white" />
          </div>
          <div className="min-w-0">
            <span className="text-[10px] font-bold uppercase tracking-wider text-blue-100 block">Client Name</span>
            <h2 className="text-xl font-black text-white truncate">{customer?.name || `Customer #${customerId}`}</h2>
          </div>
        </div>

        <div className="p-5 space-y-4">
          <div className="space-y-3 text-xs">
            {(customer?.businessName || businessInfo.businessName) && (
              <div className="flex items-center gap-3">
                <Briefcase className="w-4 h-4 text-[#2563eb] shrink-0" />
                <span className="text-slate-400 w-24 shrink-0">Business Name:</span>
                <strong className="text-slate-900 truncate">{customer?.businessName || businessInfo.businessName}</strong>
              </div>
            )}
            {businessInfo.businessType && (
              <div className="flex items-center gap-3">
                <Building2 className="w-4 h-4 text-[#2563eb] shrink-0" />
                <span className="text-slate-400 w-24 shrink-0">Business Type:</span>
                <strong className="text-slate-900 truncate">{businessInfo.businessType}</strong>
              </div>
            )}
            <div className="flex items-center gap-3">
              <Phone className="w-4 h-4 text-[#2563eb] shrink-0" />
              <span className="text-slate-400 w-24 shrink-0">Phone:</span>
              <strong className="text-slate-900">{customer?.phone || "—"}</strong>
            </div>
            <div className="flex items-center gap-3">
              <Mail className="w-4 h-4 text-[#2563eb] shrink-0" />
              <span className="text-slate-400 w-24 shrink-0">Email:</span>
              <strong className="text-slate-900 truncate">{customer?.email || "—"}</strong>
            </div>
            {(customer?.city || businessInfo.city) && (
              <div className="flex items-center gap-3">
                <MapPin className="w-4 h-4 text-[#2563eb] shrink-0" />
                <span className="text-slate-400 w-24 shrink-0">City:</span>
                <strong className="text-slate-900">{customer?.city || businessInfo.city}</strong>
              </div>
            )}
            {businessInfo.pinCode && (
              <div className="flex items-center gap-3">
                <Hash className="w-4 h-4 text-[#2563eb] shrink-0" />
                <span className="text-slate-400 w-24 shrink-0">Pin Code:</span>
                <strong className="text-slate-900">{businessInfo.pinCode}</strong>
              </div>
            )}
            {businessInfo.address && (
              <div className="flex items-start gap-3">
                <Home className="w-4 h-4 text-[#2563eb] shrink-0 mt-0.5" />
                <span className="text-slate-400 w-24 shrink-0">Address:</span>
                <strong className="text-slate-900">{businessInfo.address}</strong>
              </div>
            )}
          </div>

          <Link
            to="/services"
            className="block text-center py-3 rounded-full bg-gradient-to-r from-[#2563eb] to-[#1d4ed8] text-white text-xs font-bold shadow-sm"
          >
            + New Service Request &gt;
          </Link>
        </div>
      </div>

      <div className="lg:col-span-8 space-y-6">
        <div className="bg-white rounded-3xl border border-slate-200/80 p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-blue-50 text-[#2563eb] flex items-center justify-center shrink-0">
                <FileText className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-black text-slate-900">Service Requests ({requests.length})</h3>
                <p className="text-[11px] text-slate-400">Track your service requests and stay updated</p>
              </div>
            </div>
            <Link to="/requests" className="px-3.5 py-1.5 rounded-full border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50">
              View All →
            </Link>
          </div>
          {requests.length === 0 ? (
            <p className="text-xs text-slate-400 py-6 text-center">No requests for this customer yet.</p>
          ) : (
            <div className="space-y-2.5">
              {requests.map((r) => {
                const isDone = String(r.status || "").toUpperCase().includes("COMPLET");
                return (
                  <Link
                    key={r.id}
                    to={`/requests/${r.id}`}
                    className={`flex items-center justify-between p-3.5 rounded-2xl border text-xs transition-colors ${
                      isDone
                        ? "bg-[#10b981]/10 border-[#10b981]/25 hover:bg-[#10b981]/15"
                        : "bg-slate-50 border-slate-200/80 hover:bg-slate-100/80"
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      {isDone ? (
                        <CheckCircle2 className="w-5 h-5 text-[#10b981] shrink-0" />
                      ) : (
                        <Clock className="w-5 h-5 text-amber-500 shrink-0" />
                      )}
                      <div className="min-w-0">
                        <p className="font-black text-slate-900 truncate">{r.serviceName}</p>
                        <p className="text-[11px] text-slate-400">{formatDate(r.createdAt)}</p>
                      </div>
                    </div>
                    <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold border shrink-0 ${getStatusBadgeClass(r.status)}`}>
                      {r.status}
                    </span>
                  </Link>
                );
              })}
            </div>
          )}
        </div>

        <div className="bg-white rounded-3xl border border-slate-200/80 p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-blue-50 text-[#2563eb] flex items-center justify-center shrink-0">
                <FileCheck2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-black text-slate-900">Released Certificates &amp; Documents ({releasedDocs.length})</h3>
                <p className="text-[11px] text-slate-400">Access your released certificates and documents</p>
              </div>
            </div>
          </div>
          {releasedDocs.length === 0 ? (
            <p className="text-xs text-slate-400 py-4 text-center">No released certificates yet.</p>
          ) : (
            <div className="grid sm:grid-cols-2 gap-3">
              {releasedDocs.map((doc, idx) => {
                const url = resolveDocUrl(doc);
                return (
                  <div key={idx} className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/70 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-800 truncate">{doc.fileName || doc.title || "Certificate"}</p>
                      <span className="text-[10px] text-slate-400 truncate block">{doc._serviceName}</span>
                    </div>
                    {url && (
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button type="button" onClick={() => handleAuthFile(url)} className="px-3 py-1.5 rounded-full border border-slate-200 bg-white text-[10px] font-bold cursor-pointer">View</button>
                        <button type="button" onClick={() => handleAuthFile(url, doc.fileName || "certificate")} className="px-3 py-1.5 rounded-full bg-[#2563eb] text-white text-[10px] font-bold cursor-pointer">Download</button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="bg-white rounded-3xl border border-slate-200/80 p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-blue-50 text-[#2563eb] flex items-center justify-center shrink-0">
                <UploadCloud className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-black text-slate-900">Partner Uploaded Documents ({partnerDocs.length})</h3>
                <p className="text-[11px] text-slate-400">Documents uploaded by your partner</p>
              </div>
            </div>
          </div>
          {partnerDocs.length === 0 ? (
            <p className="text-xs text-slate-400 py-4 text-center">No partner documents uploaded.</p>
          ) : (
            <div className="grid sm:grid-cols-2 gap-3">
              {partnerDocs.map((doc, idx) => {
                const url = resolveDocUrl(doc);
                return (
                  <div key={idx} className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/70 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-800 truncate">{doc.fileName || doc.name || "Document"}</p>
                      <span className="text-[10px] text-slate-400 truncate block">{doc._serviceName}</span>
                    </div>
                    {url && (
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button type="button" onClick={() => handleAuthFile(url)} className="px-3 py-1.5 rounded-full border border-slate-200 bg-white text-[10px] font-bold cursor-pointer">View</button>
                        <button type="button" onClick={() => handleAuthFile(url, doc.fileName || "document")} className="px-3 py-1.5 rounded-full bg-[#2563eb] text-white text-[10px] font-bold cursor-pointer">Download</button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
