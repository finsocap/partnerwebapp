import { FormEvent, useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, CheckCircle2, Clock, Paperclip, Send, Smile, X } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { partnerApi } from "../api/partnerApi";
import { getPartnerToken } from "../api/client";
import { ServiceRequestItem } from "../types/partner";
import { formatDate, formatInr, getStatusBadgeClass } from "../utils/formatters";

export default function RequestDetailPage() {
  const { partner } = useAuth();
  const { requestId } = useParams();
  const [req, setReq] = useState<ServiceRequestItem | null>(null);
  const [chatText, setChatText] = useState("");
  const [chatFile, setChatFile] = useState<File | null>(null);
  const [showEmoji, setShowEmoji] = useState(false);
  const [chatError, setChatError] = useState("");
  const [messages, setMessages] = useState<Array<{ id: number | string; sender: "partner" | "team"; senderName: string; text: string; time: string; attachmentName?: string; attachmentUrl?: string; attachmentLocked?: boolean }>>([]);
  const [reworkList, setReworkList] = useState<any[]>([]);
  const [completionDocs, setCompletionDocs] = useState<any[]>([]);
  const [releasedDocsMsg, setReleasedDocsMsg] = useState("");
  const [reworkBusyId, setReworkBusyId] = useState<string | number | null>(null);
  const [sending, setSending] = useState(false);
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  useEffect(() => {
    if (!requestId) return;
    partnerApi.serviceRequests
      .getById(requestId)
      .then((r) => setReq(r.data))
      .catch((err: any) => {
        if (err?.message) setReleasedDocsMsg(err.message);
      });

    partnerApi.serviceRequests
      .getChat(requestId)
      .then((r) => {
        const raw = r.data as any;
        const list = Array.isArray(raw)
          ? raw
          : raw?.messages || raw?.items || raw?.content || raw?.data || [];
        if (Array.isArray(list)) {
          setMessages(
            list.map((m: any, idx: number) => {
              const roleStr = String(m.senderRole || m.senderType || m.role || m.authorType || "").toUpperCase();
              const isPartner = roleStr === "PARTNER" || roleStr.includes("PARTNER");
              const rawSender = m.senderName || (typeof m.sender === "string" && !m.sender.includes("@") ? m.sender : m.sender?.name);
              const rawAttachPath = m.attachment?.downloadPath || m.attachment?.downloadUrl || m.attachment?.url || m.attachmentUrl;
              const fullAttachUrl = rawAttachPath
                ? rawAttachPath.startsWith("http")
                  ? rawAttachPath
                  : rawAttachPath.startsWith("/api/")
                  ? `https://finsocap.cloud${rawAttachPath}`
                  : `https://finsocap.cloud/api/partners/service-requests/${requestId}${rawAttachPath.startsWith("/") ? "" : "/"}${rawAttachPath}`
                : undefined;
              return {
                id: m.id || idx,
                sender: isPartner ? "partner" : "team",
                senderName: rawSender || (isPartner ? partner?.name || "Partner" : (req as any)?.assignedTo?.name || "FinSoCap Specialist"),
                text: m.text || m.message || m.content || "",
                time: m.createdAt ? formatDate(m.createdAt) : "",
                attachmentName: m.attachment?.fileName || m.attachmentName || m.fileName || undefined,
                attachmentUrl: fullAttachUrl,
                attachmentLocked: Boolean(m.attachmentLocked),
              };
            })
          );
        }
      })
      .catch((err: any) => {
        if (err?.message) setReleasedDocsMsg(err.message);
      });

    partnerApi.serviceRequests
      .reworkRequests(requestId)
      .then((r) => {
        const raw = r.data as any;
        const list = Array.isArray(raw) ? raw : raw?.items || raw?.data || [];
        setReworkList(Array.isArray(list) ? list : []);
      })
      .catch((err: any) => {
        if (err?.message) setReleasedDocsMsg(err.message);
      });

    partnerApi.serviceRequests
      .completion(requestId)
      .then((r) => {
        const raw = r.data as any;
        const list = Array.isArray(raw)
          ? raw
          : raw?.completionAttachments || raw?.documents || raw?.releasedDocuments || raw?.certificates || raw?.items || [];
        setCompletionDocs(Array.isArray(list) ? list : []);
      })
      .catch((err: any) => {
        if (err?.message) setReleasedDocsMsg(err.message);
      });
    partnerApi.serviceRequests
      .paidDocuments(requestId)
      .then((r) => {
        const raw = r.data as any;
        const list = Array.isArray(raw) ? raw : raw?.items || raw?.data || [];
        if (Array.isArray(list) && list.length > 0) {
          setCompletionDocs((prev) => [...list, ...prev]);
        }
      })
      .catch((err: any) => {
        if (err?.message) setReleasedDocsMsg(err.message);
      });
  }, [requestId]);

  const handleSendChat = async (e: FormEvent) => {
    e.preventDefault();
    if (!requestId || (!chatText.trim() && !chatFile)) return;
    const text = chatText.trim() || (chatFile ? `Sent attachment: ${chatFile.name}` : "");
    setChatError("");
    setSending(true);
    try {
      await partnerApi.serviceRequests.sendChat(requestId, text, chatFile || undefined);
      setMessages((prev) => [
        ...prev,
        {
          id: Date.now(),
          sender: "partner",
          senderName: partner?.name || "You",
          text,
          time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
          attachmentName: chatFile?.name,
          attachmentUrl: chatFile ? URL.createObjectURL(chatFile) : undefined,
        },
      ]);
      setChatText("");
      setChatFile(null);
      setShowEmoji(false);
    } catch (err: any) {
      setChatError(err?.message || "Failed to send message");
    } finally {
      setSending(false);
    }
  };

  const statusUpper = (req?.status || "").toUpperCase();
  const isCompleted = statusUpper.includes("COMPLET");
  const isProcessing = isCompleted || statusUpper.includes("PROGRESS") || statusUpper.includes("PROCESS");

  const isSettlementDone = Boolean(req?.documentsUnlocked) && !releasedDocsMsg;

  const timelineSteps = [
    { label: "Application Submitted", date: formatDate(req?.createdAt), done: true },
    { label: "Documents Submitted & Under Review", date: formatDate(req?.createdAt), done: true },
    { label: "Processing & Verification", date: isProcessing ? "Completed" : "In Progress", done: isProcessing },
    { label: "Settlement & Certificate Ready", date: isSettlementDone ? "Completed" : "Payment Pending", done: isSettlementDone },
  ];

  const handleDownload = async (url: string, fileName: string) => {
    try {
      const token = getPartnerToken();
      const res = await fetch(url, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!res.ok) throw new Error("Download failed");
      const blob = await res.blob();
      const objUrl = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = objUrl;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(objUrl);
    } catch {
      setChatError("Attachment could not be downloaded.");
    }
  };

  const handlePreview = async (url: string) => {
    try {
      const token = getPartnerToken();
      const res = await fetch(url, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!res.ok) throw new Error("Preview failed");
      const blob = await res.blob();
      const objUrl = URL.createObjectURL(blob);
      window.open(objUrl, "_blank");
    } catch {
      setChatError("Attachment preview not available.");
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-3">
        <Link
          to="/requests"
          className="p-2 rounded-full bg-white border border-slate-200 text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="w-4 h-4" />
        </Link>
        <div>
          <span className="text-[11px] font-bold text-[#14b88a] block">Application Details</span>
          <h1 className="text-xl font-black text-slate-900">Service Request Tracker</h1>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/80 p-5 space-y-4">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <h2 className="text-sm font-black text-slate-900">Application Lifecycle</h2>
          <span className="text-[11px] font-semibold text-slate-400">
            Updated {formatDate(req?.createdAt)}
          </span>
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {timelineSteps.map((step, idx) => (
            <div
              key={idx}
              className={`p-3.5 rounded-2xl border flex items-center gap-3 ${
                step.done
                  ? "bg-[#10b981]/10 border-[#10b981]/30"
                  : "bg-rose-50 border-rose-200"
              }`}
            >
              <div
                className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-black shrink-0 ${
                  step.done
                    ? "bg-[#10b981] text-white"
                    : "bg-rose-600 text-white"
                }`}
              >
                {step.done ? "✓" : idx + 1}
              </div>
              <div className="min-w-0">
                <p className="text-xs font-black text-slate-900 truncate">{step.label}</p>
                <p className="text-[10px] font-semibold text-slate-500 truncate">{step.date}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 space-y-6">
          <div className="rounded-3xl bg-gradient-to-br from-[#0f172a] via-[#1d4ed8] to-[#2563eb] p-1 shadow-md">
            <div className="bg-white rounded-[22px] p-5 sm:p-6 space-y-4">
              <div className="flex items-start justify-between gap-4 flex-wrap">
                <div>
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <span className={`inline-block px-3 py-1 rounded-full text-xs font-extrabold border ${getStatusBadgeClass(req?.status)}`}>
                      {req?.status || "LOADING"}
                    </span>
                    {(() => {
                      const rawReq = req as any;
                      const historyList = Array.isArray(rawReq?.history) ? rawReq.history : [];
                      const latestHistoryNote =
                        [...historyList].reverse().find((h: any) => typeof h?.note === "string" && h.note.trim())?.note || null;
                      const statusNote =
                        rawReq?.rejectionReason ||
                        rawReq?.queryMessage ||
                        latestHistoryNote ||
                        rawReq?.remarks ||
                        rawReq?.notes ||
                        rawReq?.adminNote ||
                        rawReq?.specialistNote;
                      if (!statusNote) return null;
                      const isRejected = String(req?.status || "").toUpperCase() === "REJECTED";
                      return (
                        <span
                          className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold border ${
                            isRejected
                              ? "bg-red-50 border-red-200 text-red-700"
                              : "bg-slate-50 border-slate-200 text-slate-600"
                          }`}
                        >
                          <span className="opacity-70 mr-1">
                            {isRejected ? "Rejection Reason (Admin/Specialist):" : "Status Note (Admin/Specialist):"}
                          </span>
                          {String(statusNote)}
                        </span>
                      );
                    })()}
                  </div>
                  <p className="text-xs text-slate-400 mt-2">Submitted • {formatDate(req?.createdAt)}</p>
                  <h2 className="text-lg sm:text-xl font-black text-slate-900 mt-1">{req?.serviceName || "Service Request"}</h2>
                </div>
                <span className="px-3 py-1 rounded-lg bg-slate-100 text-slate-700 font-mono text-xs font-bold">
                  Task ID: #{requestId}
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 bg-slate-50 rounded-2xl p-3.5 text-xs">
                <div>
                  <span className="text-[10px] font-bold text-slate-400 block">Client Name</span>
                  <span className="font-bold text-slate-900">{req?.customerName || "—"}</span>
                </div>
                <div>
                  <span className="text-[10px] font-bold text-slate-400 block">Business</span>
                  <span className="font-bold text-slate-900">
                    {(req as any)?.businessName || (req as any)?.answers?.businessName || "—"}
                  </span>
                  {(req as any)?.answers?.businessType && (
                    <span className="text-[10px] text-slate-500 block">{(req as any).answers.businessType}</span>
                  )}
                </div>
                <div>
                  <span className="text-[10px] font-bold text-slate-400 block">Client Fee</span>
                  <span className="font-bold text-slate-900">{formatInr((req as any)?.pricingSnapshot?.startingClientPrice ?? (req as any)?.fee ?? req?.clientFee)}</span>
                </div>
                <div>
                  <span className="text-[10px] font-bold text-slate-400 block">Govt Fee</span>
                  <span className="font-bold text-slate-900">{formatInr(Number((req as any)?.pricingSnapshot?.baseGovernmentFee ?? req?.govtFee) || 0)}</span>
                </div>
                <div className="sm:text-right">
                  <span className="text-[10px] font-bold text-slate-400 block">Your Profit</span>
                  <span className="font-black text-[#14b88a]">+{formatInr((req as any)?.pricingSnapshot?.partnerProfit ?? req?.partnerProfit)}</span>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/80 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-black text-slate-900">Timeline</h2>
              <span className="text-[11px] font-bold text-[#4a6bb3]">Live Tracking</span>
            </div>
            <div className="space-y-4">
              {timelineSteps.map((step, idx) => (
                <div key={idx} className="flex items-start gap-3">
                  {step.done ? (
                    <CheckCircle2 className="w-5 h-5 text-[#14b88a] shrink-0 mt-0.5" />
                  ) : (
                    <Clock className="w-5 h-5 text-rose-500 shrink-0 mt-0.5" />
                  )}
                  <div>
                    <p className="text-xs font-bold text-slate-900">{step.label}</p>
                    <p className="text-[11px] text-slate-400">{step.date}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Released Documents & Certificates + Partner Uploaded Documents */}
          {(() => {
            const rawReq = req as any;
            const releasedDocs: any[] = [
              ...completionDocs,
              ...(Array.isArray(rawReq?.releasedDocuments) ? rawReq.releasedDocuments : []),
              ...(Array.isArray(rawReq?.certificates) ? rawReq.certificates : []),
            ];
            const partnerDocs: any[] = Array.isArray(rawReq?.documents) ? rawReq.documents : [];

            const renderDocCard = (doc: any, idx: number, badgeText: string, badgeClass: string) => {
              const rawPath = doc.downloadPath || doc.downloadUrl || doc.fileUrl || doc.url || (doc.id ? `/documents/${doc.id}/download` : "");
              const url = rawPath
                ? rawPath.startsWith("http")
                  ? rawPath
                  : rawPath.startsWith("/api/")
                  ? `https://finsocap.cloud${rawPath}`
                  : `https://finsocap.cloud/api/partners/service-requests/${requestId}${rawPath.startsWith("/") ? "" : "/"}${rawPath}`
                : "";
              return (
                <div
                  key={doc.uploadId || doc.id || idx}
                  className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/70 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 mb-0.5">
                      <span className={`px-2 py-0.5 rounded-full text-[9px] font-extrabold ${badgeClass}`}>
                        {badgeText}
                      </span>
                    </div>
                    <p className="text-xs font-bold text-slate-800 truncate">
                      {doc.fileName || doc.name || doc.title || `Document #${idx + 1}`}
                    </p>
                    {doc.contentType && (
                      <span className="text-[10px] text-slate-400">{doc.contentType}</span>
                    )}
                  </div>
                  {url && (
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => handlePreview(url)}
                        className="px-3 py-1.5 rounded-full border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-[10px] font-bold cursor-pointer"
                      >
                        View
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDownload(url, doc.fileName || doc.name || `document-${idx + 1}`)}
                        className="px-3 py-1.5 rounded-full bg-[#2563eb] hover:bg-[#1d4ed8] text-white text-[10px] font-bold cursor-pointer"
                      >
                        Download
                      </button>
                    </div>
                  )}
                </div>
              );
            };

            return (
              <>
                <div className="bg-white rounded-2xl border border-slate-200/80 p-6 space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="text-base font-black text-slate-900">Released Documents &amp; Certificates</h2>
                    <span className="px-2.5 py-0.5 rounded-full bg-[#10b981]/15 text-[#0f766e] text-[10px] font-bold">
                      {releasedDocs.length} Files
                    </span>
                  </div>
                  {!req?.documentsUnlocked || releasedDocsMsg ? (
                    <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200/80 rounded-xl py-4 px-3 text-center font-semibold">
                      {releasedDocsMsg || "Documents are locked until admin approves payment."}
                    </p>
                  ) : releasedDocs.length === 0 ? (
                    <p className="text-xs text-slate-500 py-4 text-center font-medium">
                      {releasedDocsMsg || "No released certificates or documents yet."}
                    </p>
                  ) : (
                    <div className="grid sm:grid-cols-2 gap-3">
                      {releasedDocs.map((doc, idx) =>
                        renderDocCard(doc, idx, "VERIFIED", "bg-[#10b981]/15 text-[#0f766e]")
                      )}
                    </div>
                  )}
                </div>

                <div className="bg-white rounded-2xl border border-slate-200/80 p-6 space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="text-base font-black text-slate-900">Partner Uploaded Documents</h2>
                    <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[10px] font-bold">
                      {partnerDocs.length} Files
                    </span>
                  </div>
                  {partnerDocs.length === 0 ? (
                    <p className="text-xs text-slate-400 py-4 text-center">No partner documents uploaded.</p>
                  ) : (
                    <div className="grid sm:grid-cols-2 gap-3">
                      {partnerDocs.map((doc, idx) =>
                        renderDocCard(doc, idx, "UPLOADED", "bg-blue-50 text-blue-700")
                      )}
                    </div>
                  )}
                </div>
              </>
            );
          })()}

          {/* Rework Document Requests */}
          {reworkList.length > 0 && (
            <div className="bg-white rounded-2xl border border-slate-200/80 p-6 space-y-4">
              <div>
                <h2 className="text-base font-black text-slate-900">Rework Document Requests</h2>
                <p className="text-xs text-slate-500">Upload corrected files and submit to resume processing.</p>
              </div>
              <div className="space-y-3">
                {reworkList.map((rw: any) => {
                  const isSubmitted = String(rw.status || "").toUpperCase() === "SUBMITTED";
                  return (
                    <div key={rw.id} className="p-4 rounded-2xl border border-slate-200 bg-slate-50/70 space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-xs font-black text-slate-900">
                            REQ-{rw.id} {rw.title || "Document Rework"}
                          </p>
                          {rw.description && <p className="text-[11px] text-slate-500 mt-0.5">{rw.description}</p>}
                        </div>
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold ${
                            isSubmitted ? "bg-[#10b981]/15 text-[#0f766e]" : "bg-amber-100 text-amber-800"
                          }`}
                        >
                          {rw.status || "PENDING"}
                        </span>
                      </div>
                      {!isSubmitted && (
                        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                          <label className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 cursor-pointer hover:bg-slate-50">
                            <span>{reworkBusyId === rw.id ? "Uploading..." : "Choose PDF / JPG"}</span>
                            <input
                              type="file"
                              className="hidden"
                              onChange={async (e) => {
                                const file = e.target.files?.[0];
                                if (!file || !requestId) return;
                                setReworkBusyId(rw.id);
                                try {
                                  await partnerApi.serviceRequests.uploadReworkDoc(requestId, rw.id, file);
                                } finally {
                                  setReworkBusyId(null);
                                }
                              }}
                            />
                          </label>
                          <button
                            type="button"
                            disabled={reworkBusyId === rw.id}
                            onClick={async () => {
                              if (!requestId) return;
                              setReworkBusyId(rw.id);
                              try {
                                await partnerApi.serviceRequests.submitRework(requestId, rw.id);
                                setReworkList((prev) =>
                                  prev.map((item) => (item.id === rw.id ? { ...item, status: "SUBMITTED" } : item))
                                );
                              } finally {
                                setReworkBusyId(null);
                              }
                            }}
                            className="px-4 py-2 rounded-full bg-[#2563eb] hover:bg-[#1d4ed8] text-white text-xs font-bold cursor-pointer disabled:opacity-50"
                          >
                            Submit Rework
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        <div className="lg:col-span-4 flex flex-col gap-6">
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 space-y-3">
          <h3 className="text-sm font-black text-slate-900">Fee &amp; Document Gate</h3>
          <div className="space-y-2 text-xs">
            <div className="flex justify-between">
              <span className="text-slate-500">Client Fee</span>
              <span className="font-bold">{formatInr((req as any)?.pricingSnapshot?.startingClientPrice ?? (req as any)?.fee ?? req?.clientFee)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Govt Fee</span>
              <span className="font-bold">{formatInr(Number((req as any)?.pricingSnapshot?.baseGovernmentFee ?? req?.govtFee) || 0)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Your Profit</span>
              <span className="font-black text-emerald-600">{formatInr((req as any)?.pricingSnapshot?.partnerProfit ?? req?.partnerProfit)}</span>
            </div>
            <div className="flex justify-between pt-2 border-t border-slate-100">
              <span className="text-slate-500">Certificates</span>
              <span className="font-bold">
                {req?.documentsUnlocked && !releasedDocsMsg
                  ? "Unlocked"
                  : "Locked (Payment Pending)"}
              </span>
            </div>
          </div>
          {req?.documentsUnlocked && !releasedDocsMsg ? (
            <div className="py-2.5 px-4 rounded-full bg-[#10b981]/15 text-[#0f766e] text-xs font-bold text-center">
              ✓ Payment Settled
            </div>
          ) : isCompleted && ((req as any)?.paymentRequestId || (req as any)?.paymentId) ? (
            <Link
              to={`/payments/${(req as any)?.paymentRequestId || (req as any)?.paymentId}`}
              className="block text-center py-2.5 rounded-xl bg-blue-600 text-white text-xs font-bold"
            >
              Open Payment &amp; QR
            </Link>
          ) : isCompleted ? (
            <div className="py-2.5 px-4 rounded-full bg-slate-100 text-slate-500 text-xs font-bold text-center">
              Awaiting Payment Request from Admin
            </div>
          ) : (
            <div className="py-2.5 px-4 rounded-full bg-slate-100 text-slate-500 text-xs font-bold text-center">
              Awaiting Task Completion
            </div>
          )}
        </div>

        {/* Specialist Chatbox */}
        <div className="bg-white rounded-3xl border border-slate-200/80 overflow-hidden flex flex-col shadow-xs">
          <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between bg-white">
            <div className="flex items-center gap-2.5">
              <div className="w-7 h-7 rounded-full bg-slate-100 flex items-center justify-center text-[#0f172a] font-black text-[11px]">
                FS
              </div>
              <span className="text-xs font-black text-slate-900">FinSoCap Specialist</span>
              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-emerald-50 text-[10px] font-bold text-emerald-700">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                Online
              </span>
            </div>
          </div>

          <div className="p-4 bg-white h-[240px] overflow-y-auto space-y-3">
            {messages.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center px-4">
                <p className="text-xs font-semibold text-slate-400">
                  Start a conversation with our operations specialist regarding Request #{requestId}.
                </p>
              </div>
            ) : (
              messages.map((m) => (
                <div key={m.id} className={`flex flex-col ${m.sender === "partner" ? "items-end" : "items-start"}`}>
                  <span className="text-[10px] font-bold text-slate-500 mb-0.5 px-1">{m.senderName}</span>
                  <div
                    className={`max-w-[85%] px-3.5 py-2.5 rounded-2xl text-xs leading-relaxed ${
                      m.sender === "partner"
                        ? "bg-[#f6dec8] text-slate-900 rounded-br-xs"
                        : "bg-[#f4f4f5] text-slate-900 rounded-bl-xs"
                    }`}
                  >
                    {m.text}
                    {m.attachmentUrl ? (
                      <div
                        className={`mt-2 p-2.5 rounded-xl flex items-center justify-between gap-2 ${
                          m.sender === "partner"
                            ? "bg-white/70 border border-black/5"
                            : "bg-white border border-slate-200/80"
                        }`}
                      >
                        <span className="text-[10px] font-bold truncate max-w-[140px]">
                          📄 {m.attachmentName || "Attachment"}
                        </span>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() =>
                              m.attachmentUrl!.startsWith("blob:")
                                ? window.open(m.attachmentUrl, "_blank")
                                : handlePreview(
                                    m.attachmentUrl!.startsWith("http")
                                      ? m.attachmentUrl!
                                      : `https://finsocap.cloud${m.attachmentUrl}`
                                  )
                            }
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold cursor-pointer ${
                              m.sender === "partner"
                                ? "bg-white/25 hover:bg-white/35 text-white"
                                : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-100"
                            }`}
                          >
                            View
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              const fullUrl = m.attachmentUrl!.startsWith("http") || m.attachmentUrl!.startsWith("blob:")
                                ? m.attachmentUrl!
                                : `https://finsocap.cloud${m.attachmentUrl}`;
                              if (fullUrl.startsWith("blob:")) {
                                const a = document.createElement("a");
                                a.href = fullUrl;
                                a.download = m.attachmentName || "attachment";
                                a.click();
                              } else {
                                handleDownload(fullUrl, m.attachmentName || "attachment");
                              }
                            }}
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold cursor-pointer ${
                              m.sender === "partner"
                                ? "bg-white text-[#2563eb] hover:bg-blue-50"
                                : "bg-[#2563eb] text-white hover:bg-[#1d4ed8]"
                            }`}
                          >
                            Download
                          </button>
                        </div>
                      </div>
                    ) : m.attachmentName ? (
                      <div
                        className={`mt-2 p-2.5 rounded-xl flex items-center justify-between gap-2 ${
                          m.sender === "partner"
                            ? "bg-white/70 border border-black/5"
                            : "bg-white border border-slate-200/80"
                        }`}
                      >
                        <span className="text-[10px] font-bold truncate max-w-[140px]">
                          📄 {m.attachmentName}
                        </span>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => handlePreview(`https://finsocap.cloud/api/partners/service-requests/${requestId}/messages/${m.id}/attachment`)}
                            className="px-2 py-0.5 rounded-full bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 text-[10px] font-bold cursor-pointer"
                          >
                            View
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              handleDownload(
                                `https://finsocap.cloud/api/partners/service-requests/${requestId}/messages/${m.id}/attachment`,
                                m.attachmentName || "attachment"
                              )
                            }
                            className="px-2 py-0.5 rounded-full bg-[#0f172a] text-white hover:bg-[#1e293b] text-[10px] font-bold cursor-pointer"
                          >
                            Download
                          </button>
                        </div>
                      </div>
                    ) : m.attachmentLocked ? (
                      <div className="mt-2 px-2.5 py-1.5 rounded-xl bg-amber-50 border border-amber-200/80 text-[10px] font-bold text-amber-800">
                        🔒 Attachment Locked (Payment Pending)
                      </div>
                    ) : null}
                  </div>
                  <span className="text-[10px] text-slate-400 mt-1 px-1">{m.time}</span>
                </div>
              ))
            )}
            <div ref={chatEndRef} />
          </div>

          {chatError && (
            <div className="px-4 py-2 bg-rose-50 border-t border-rose-200 text-[11px] font-bold text-rose-600">
              {chatError}
            </div>
          )}

          {chatFile && (
            <div className="px-3 py-1.5 bg-blue-50 border-t border-blue-100 flex items-center justify-between text-[11px] font-bold text-blue-700">
              <span className="truncate">📎 {chatFile.name}</span>
              <button type="button" onClick={() => setChatFile(null)} className="text-rose-500 cursor-pointer ml-2">
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {showEmoji && (
            <div className="px-3 py-2 bg-slate-50 border-t border-slate-100 flex items-center gap-2 flex-wrap">
              {["👍", "🙏", "✅", "📄", "😊", "👋", "⏳", "❓"].map((em) => (
                <button
                  key={em}
                  type="button"
                  onClick={() => setChatText((prev) => prev + em)}
                  className="text-base hover:scale-125 transition-transform cursor-pointer"
                >
                  {em}
                </button>
              ))}
            </div>
          )}

          <form onSubmit={handleSendChat} className="m-3 p-2.5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2">
            <input
              type="text"
              value={chatText}
              onChange={(e) => setChatText(e.target.value)}
              placeholder="Message FinSoCap Specialist..."
              className="w-full bg-transparent text-xs text-slate-900 placeholder:text-slate-400 outline-none px-1"
            />
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setShowEmoji((v) => !v)}
                  className="p-1.5 rounded-lg text-slate-500 hover:bg-white cursor-pointer"
                  title="Add emoji"
                >
                  <Smile className="w-4 h-4" />
                </button>
                <label className="p-1.5 rounded-lg text-slate-500 hover:bg-white cursor-pointer" title="Attach file">
                  <Paperclip className="w-4 h-4" />
                  <input
                    type="file"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) setChatFile(file);
                    }}
                  />
                </label>
              </div>
              <button
                type="submit"
                disabled={sending}
                className="px-4 py-1.5 rounded-xl bg-[#0f172a] hover:bg-[#1e293b] text-white text-xs font-bold cursor-pointer disabled:opacity-50"
              >
                {sending ? "Sending..." : "Send now"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
    </div>
  );
}

