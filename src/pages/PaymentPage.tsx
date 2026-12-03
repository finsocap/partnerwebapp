import { FormEvent, useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { Copy, Check, QrCode, Upload, Loader2, CheckCircle2 } from "lucide-react";
import { partnerApi } from "../api/partnerApi";
import { getPartnerToken } from "../api/client";
import { PaymentRequestItem } from "../types/partner";
import { formatInr, getStatusBadgeClass } from "../utils/formatters";

export default function PaymentPage() {
  const { paymentId } = useParams();
  const [payment, setPayment] = useState<PaymentRequestItem | null>(null);
  const [serviceReq, setServiceReq] = useState<any>(null);
  const [resolvedId, setResolvedId] = useState<string | number | null>(null);
  const [qrUrl, setQrUrl] = useState<string>("");
  const [copied, setCopied] = useState(false);
  const [customerId, setCustomerId] = useState("");
  const [utrNumber, setUtrNumber] = useState("");
  const [screenshot, setScreenshot] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!paymentId) return;
    partnerApi.payments
      .getById(paymentId)
      .then((r) => {
        if (r.data) {
          setPayment(r.data);
          setResolvedId(r.data.id || paymentId);
          if ((r.data as any).customerId) setCustomerId(String((r.data as any).customerId));
        }
      })
      .catch(async () => {
        try {
          const token = getPartnerToken();
          const res = await fetch("https://finsocap.cloud/api/partners/payment-requests", {
            headers: token ? { Authorization: `Bearer ${token}` } : {},
          });
          const json = await res.json();
          const raw = json?.data;
          const list: any[] = Array.isArray(raw) ? raw : raw?.items || raw?.content || [];
          const found = list.find(
            (p) =>
              String(p.id) === String(paymentId) ||
              String(p.serviceRequestId) === String(paymentId) ||
              String(p.taskId) === String(paymentId)
          );
          if (found) {
            setPayment(found);
            setResolvedId(found.id);
            if (found.customerId) {
              setCustomerId(String(found.customerId));
            }
            partnerApi.serviceRequests
              .getById(found.serviceRequestId || found.taskId || paymentId)
              .then((sr) => {
                setServiceReq(sr.data);
                if (!found.customerId && (sr.data as any)?.customerId) {
                  setCustomerId(String((sr.data as any).customerId));
                }
              })
              .catch(() => {});
          } else {
            setResolvedId(paymentId);
          }
        } catch {
          setResolvedId(paymentId);
        }
      });
  }, [paymentId]);

  useEffect(() => {
    if (!resolvedId) return;
    const token = getPartnerToken();
    fetch(`https://finsocap.cloud/api/partners/payment-requests/${resolvedId}/qr`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    })
      .then((res) => (res.ok ? res.blob() : null))
      .then((blob) => {
        if (blob) setQrUrl(URL.createObjectURL(blob));
      })
      .catch(() => {});
  }, [resolvedId]);

  const copyUpi = () => {
    if (!payment?.upiId) return;
    navigator.clipboard.writeText(payment.upiId);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const handleSubmitReceipt = async (e: FormEvent) => {
    e.preventDefault();
    if (!resolvedId || !screenshot) {
      setError("Please attach the payment screenshot.");
      return;
    }
    setError("");
    setSubmitting(true);
    try {
      const fd = new FormData();
      if (customerId.trim()) fd.append("customerId", customerId.trim());
      if (utrNumber.trim()) fd.append("utrNumber", utrNumber.trim());
      fd.append("screenshot", screenshot);

      const token = getPartnerToken();
      const res = await fetch(`https://finsocap.cloud/api/partners/payment-requests/${resolvedId}/receipt`, {
        method: "POST",
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        body: fd,
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || json?.success === false) {
        throw new Error(json?.message || "Failed to submit receipt");
      }
      setSubmitted(true);
    } catch (err: any) {
      setError(err?.message || "Failed to submit receipt");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-lg mx-auto bg-white rounded-3xl border border-slate-200/80 p-6 sm:p-8 space-y-6 shadow-sm">
      <div className="text-center space-y-1">
        <span className={`inline-block px-3 py-1 rounded-full text-xs font-bold border ${getStatusBadgeClass(payment?.status)}`}>
          {payment?.status || "PENDING"}
        </span>
        <h1 className="text-3xl font-black text-slate-900 tabular-nums pt-2">
          {(() => {
            const clientFee = Number(serviceReq?.pricingSnapshot?.startingClientPrice ?? serviceReq?.fee ?? serviceReq?.clientFee) || 0;
            const govtFee = Number(serviceReq?.pricingSnapshot?.baseGovernmentFee ?? serviceReq?.govtFee) || 0;
            const profit = Number(serviceReq?.pricingSnapshot?.partnerProfit ?? serviceReq?.partnerProfit) || 0;
            const netPayable = clientFee > 0 ? Math.max(0, clientFee + govtFee - profit) : ((payment as any)?.amountDue ?? payment?.amount ?? 0);
            return formatInr(netPayable);
          })()}
        </h1>
        {serviceReq && (
          <p className="text-[11px] font-semibold text-slate-500">
            Client {formatInr(serviceReq?.pricingSnapshot?.startingClientPrice ?? serviceReq?.fee ?? serviceReq?.clientFee)} + Govt{" "}
            {formatInr(Number(serviceReq?.pricingSnapshot?.baseGovernmentFee ?? serviceReq?.govtFee) || 0)} - Profit{" "}
            {formatInr(serviceReq?.pricingSnapshot?.partnerProfit ?? serviceReq?.partnerProfit)} = Net Payable
          </p>
        )}
        <p className="text-xs text-slate-500">Scan with any UPI app to settle net service fee</p>
      </div>

      <div className="w-52 h-52 mx-auto rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50 flex flex-col items-center justify-center overflow-hidden">
        {qrUrl ? (
          <img src={qrUrl} alt="UPI Payment QR" className="w-full h-full object-contain p-2" />
        ) : (
          <div className="flex flex-col items-center gap-2 text-slate-400">
            <QrCode className="w-16 h-16" />
            <span className="text-[11px] font-semibold">UPI QR Ready</span>
          </div>
        )}
      </div>

      {payment?.upiId && (
        <div className="flex items-center justify-center gap-2">
          <code className="px-3 py-1.5 rounded-xl bg-slate-100 text-xs font-mono font-bold text-slate-800">{payment.upiId}</code>
          <button type="button" onClick={copyUpi} className="p-2 rounded-xl border border-slate-200 cursor-pointer">
            {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4 text-slate-600" />}
          </button>
        </div>
      )}

      {submitted ? (
        <div className="p-4 rounded-2xl bg-[#10b981]/10 border border-[#10b981]/30 text-center space-y-1">
          <CheckCircle2 className="w-6 h-6 text-[#10b981] mx-auto" />
          <p className="text-xs font-black text-[#0f766e]">Receipt &amp; UTR Submitted!</p>
          <p className="text-[11px] text-slate-500">Admin will verify your payment shortly.</p>
        </div>
      ) : (
        <form onSubmit={handleSubmitReceipt} className="space-y-3 pt-2 border-t border-slate-100">
          <h3 className="text-sm font-black text-slate-900">Submit Payment Receipt</h3>
          {error && <div className="p-2.5 rounded-xl bg-rose-50 text-rose-600 text-xs font-bold">{error}</div>}
          <input
            type="text"
            placeholder="Customer ID (required)"
            value={customerId}
            onChange={(e) => setCustomerId(e.target.value)}
            required
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs"
          />
          <input
            type="text"
            placeholder="UTR / Reference Number (optional)"
            value={utrNumber}
            onChange={(e) => setUtrNumber(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs"
          />
          <label className="flex items-center justify-center gap-2 p-3.5 rounded-xl border border-dashed border-slate-300 bg-slate-50 text-xs font-bold text-blue-600 cursor-pointer">
            <Upload className="w-4 h-4" />
            <span>{screenshot ? screenshot.name : "Attach UPI Payment Screenshot (.jpg / .png)"}</span>
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => setScreenshot(e.target.files?.[0] || null)}
            />
          </label>
          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 rounded-full bg-[#2563eb] hover:bg-[#1d4ed8] text-white text-xs font-bold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
          >
            {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>{submitting ? "Submitting..." : "Submit Receipt & UTR"}</span>
          </button>
        </form>
      )}
    </div>
  );
}
