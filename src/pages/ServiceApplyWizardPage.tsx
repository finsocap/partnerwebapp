import { FormEvent, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { CheckCircle2, Loader2, Upload, X } from "lucide-react";
import { partnerApi } from "../api/partnerApi";
import { CustomerItem, DynamicServiceFormSchema } from "../types/partner";
import { formatInr } from "../utils/formatters";

export default function ServiceApplyWizardPage() {
  const { serviceId } = useParams();
  const navigate = useNavigate();
  const [schema, setSchema] = useState<DynamicServiceFormSchema | null>(null);
  const [customers, setCustomers] = useState<CustomerItem[]>([]);
  const [customerMode, setCustomerMode] = useState<"existing" | "new">("new");
  const [selectedCustomerId, setSelectedCustomerId] = useState<number | "">("");
  const [answers, setAnswers] = useState<Record<string, unknown>>({});
  const [uploads, setUploads] = useState<Array<{ fieldKey: string; uploadId: number; fileName: string }>>([]);
  const [instructions, setInstructions] = useState("");
  const [draftId, setDraftId] = useState<number | null>(null);
  const [draftVersion, setDraftVersion] = useState<number>(0);
  const [loading, setLoading] = useState(true);
  const [savingDraft, setSavingDraft] = useState(false);
  const [draftSavedMsg, setDraftSavedMsg] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [createdId, setCreatedId] = useState<number | null>(null);
  const [createdRequestCode, setCreatedRequestCode] = useState<string | null>(null);

  useEffect(() => {
    if (!serviceId) return;
    Promise.allSettled([
      partnerApi.services.formSchema(serviceId).then((r) => setSchema(r.data)),
      partnerApi.customers.list().then((r) => setCustomers(Array.isArray(r.data) ? r.data : [])),
    ]).finally(() => setLoading(false));
  }, [serviceId]);

  const handleFileUpload = async (fieldKey: string, file: File) => {
    try {
      let custId: number | string | "" = selectedCustomerId;
      if (!custId && customerMode === "new") {
        if (!answers.applicantName || !answers.phone) {
          setError("Please enter Applicant Name and Phone first before uploading documents.");
          return;
        }
        const custRes = await partnerApi.customers.create({
          name: String(answers.applicantName),
          phone: String(answers.phone),
          email: answers.email ? String(answers.email) : undefined,
          businessName: answers.businessName ? String(answers.businessName) : undefined,
        });
        if (custRes.data?.id) {
          custId = custRes.data.id;
          setSelectedCustomerId(custRes.data.id);
        }
      }
      if (!custId) {
        setError("Please select a customer first before uploading documents.");
        return;
      }
      setError("");
      const res = await partnerApi.uploads.upload(custId, serviceId!, file, fieldKey, schema?.formVersionId);
      if (res.data?.uploadId) {
        setUploads((prev) => [
          ...prev.filter((u) => u.fieldKey !== fieldKey),
          { fieldKey, uploadId: res.data.uploadId, fileName: res.data.fileName || file.name },
        ]);
      }
    } catch (err: any) {
      setError(err?.message || "Failed to upload file");
    }
  };

  const handleCustomerModeChange = (mode: "existing" | "new") => {
    setCustomerMode(mode);
    setError("");
    if (mode === "new") {
      setSelectedCustomerId("");
      setAnswers((prev) => ({
        ...prev,
        applicantName: "",
        phone: "",
        email: "",
        businessName: "",
        city: "",
      }));
    }
  };

  const handleSelectCustomer = (customerIdStr: string) => {
    const id = customerIdStr ? Number(customerIdStr) : "";
    setSelectedCustomerId(id);
    if (!id) return;
    const customer = customers.find((c) => c.id === id);
    if (customer) {
      setAnswers((prev) => ({
        ...prev,
        ...(customer.name ? { applicantName: customer.name } : {}),
        ...(customer.phone ? { phone: customer.phone } : {}),
        ...(customer.email ? { email: customer.email } : {}),
        ...(customer.businessName ? { businessName: customer.businessName } : {}),
        ...(customer.city ? { city: customer.city } : {}),
      }));
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (customerMode === "existing" && !selectedCustomerId) {
      setError("Please select a customer.");
      return;
    }
    setError("");
    setSubmitting(true);
    try {
      const selectedCust = customers.find((c) => c.id === Number(selectedCustomerId));
      const resolvedBusinessName = String(answers.businessName || selectedCust?.businessName || "").trim();
      const payload: Record<string, unknown> = {
        serviceId: Number(serviceId),
        formVersionId: schema?.formVersionId,
        ...(resolvedBusinessName ? { businessName: resolvedBusinessName } : {}),
        answers: {
          ...answers,
          ...(resolvedBusinessName ? { businessName: resolvedBusinessName } : {}),
        },
        documents: uploads.map((u) => ({ fieldKey: u.fieldKey, uploadId: u.uploadId })),
      };
      if (customerMode === "existing" && selectedCustomerId) {
        payload.customerId = Number(selectedCustomerId);
      } else if (customerMode === "new" && answers.applicantName && answers.phone) {
        try {
          const custRes = await partnerApi.customers.create({
            name: String(answers.applicantName),
            phone: String(answers.phone),
            email: answers.email ? String(answers.email) : undefined,
            businessName: answers.businessName ? String(answers.businessName) : undefined,
          });
          if (custRes.data?.id) {
            payload.customerId = custRes.data.id;
          }
        } catch {
          const existing = customers.find((c) => c.phone === String(answers.phone));
          if (existing?.id) payload.customerId = existing.id;
        }
      }
      if (!payload.customerId) {
        setError("Please select an existing customer or enter valid Applicant Name & Phone.");
        setSubmitting(false);
        return;
      }
      if (schema?.formVersionId) {
        const draftPayload = {
          serviceId: Number(serviceId),
          formVersionId: schema.formVersionId,
          answers: payload.answers,
          documents: payload.documents,
          ...(instructions.trim() ? { instructions: instructions.trim() } : {}),
        };
        let activeDraftId = draftId;
        let activeVersion = draftVersion;
        if (activeDraftId) {
          const upd = await partnerApi.drafts.update(String(payload.customerId), activeDraftId, {
            ...draftPayload,
            expectedVersion: activeVersion,
          });
          activeVersion = upd.data?.version ?? upd.data?.submissionVersion ?? activeVersion;
          setDraftVersion(activeVersion);
        } else {
          const cr = await partnerApi.drafts.create(String(payload.customerId), draftPayload);
          activeDraftId = cr.data?.draftId ?? cr.data?.id ?? null;
          activeVersion = cr.data?.version ?? cr.data?.submissionVersion ?? 0;
          if (!activeDraftId) throw new Error("Draft ID not returned from server");
          setDraftId(activeDraftId);
          setDraftVersion(activeVersion);
        }
        const sub = await partnerApi.drafts.submit(
          String(payload.customerId),
          activeDraftId,
          activeVersion
        );
        setCreatedRequestCode(sub.data?.requestCode || null);
        setCreatedId(sub.data?.id || 1);
      } else {
        const res = await partnerApi.serviceRequests.create(payload);
        setCreatedId(res.data?.id || 1);
      }
    } catch (err: any) {
      setError(err?.message || "Failed to submit service request");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-xs text-slate-500">Loading dynamic form schema...</div>;
  }

  if (createdId) {
    return (
      <div className="bg-white rounded-3xl border border-slate-200 p-10 max-w-xl mx-auto text-center space-y-4">
        <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto" />
        <h2 className="text-2xl font-black text-slate-900">Service Request Submitted!</h2>
        <p className="text-xs text-slate-500">
          Request {createdRequestCode ? `${createdRequestCode} (#${createdId})` : `#${createdId}`} has been created and assigned to our operations team.
        </p>
        <div className="flex items-center justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={() => navigate(`/requests/${createdId}`)}
            className="px-5 py-2.5 rounded-xl bg-blue-600 text-white text-xs font-bold cursor-pointer"
          >
            View Request Details
          </button>
          <button
            type="button"
            onClick={() => navigate("/requests")}
            className="px-5 py-2.5 rounded-xl border border-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
          >
            All Requests
          </button>
        </div>
      </div>
    );
  }

  const formatFieldLabel = (key: string, title?: string) =>
    title || key.replace(/([A-Z])/g, " $1").replace(/^./, (c) => c.toUpperCase()).trim();

  const getDefaultPlaceholder = (key: string, label: string, desc?: string) => {
    if (desc) return desc;
    const k = key.toLowerCase();
    if (k.includes("phone")) return "+91 9876543210";
    if (k.includes("email")) return "name@example.com";
    if (k.includes("pincode") || k === "pin") return "110001";
    if (k === "applicantname") return "Enter full name";
    if (k === "businessname") return "Enter business name";
    if (k === "businesstype") return "e.g. Sole Proprietorship";
    if (k === "businessaddress") return "Enter business address";
    if (k === "city") return "Enter city";
    return `Enter ${label.toLowerCase()}`;
  };

  const dynamicFields = (() => {
    if (schema?.schema?.properties) {
      const props = schema.schema.properties;
      const requiredKeys = new Set(schema.schema.required || []);
      const order = schema.ui?.order?.length ? schema.ui.order : Object.keys(props);
      return order
        .filter((key) => Boolean(props[key]))
        .map((key) => {
          const prop = props[key];
          const label = formatFieldLabel(key, prop.title);
          return {
            key,
            label,
            type: prop.format === "email" || key.toLowerCase().includes("email")
              ? "email"
              : key.toLowerCase().includes("phone")
              ? "tel"
              : prop.type === "number" || prop.type === "integer"
              ? "number"
              : "text",
            required: requiredKeys.has(key),
            placeholder: getDefaultPlaceholder(key, label, prop.description),
          };
        });
    }
    return schema?.fields || [];
  })();

  const requiredDocs = schema?.documents ?? schema?.requiredDocuments ?? [];
  const serviceName = schema?.service?.name || schema?.serviceName || `Service #${serviceId}`;
  const clientFee = schema?.service?.startingClientPrice ?? schema?.service?.startingPrice ?? schema?.service?.price ?? schema?.clientFee;
  const govtFee = schema?.service?.govtFee ?? (typeof schema?.service?.baseGovernmentFee === "number" ? schema.service.baseGovernmentFee : Number(schema?.service?.baseGovernmentFee) || schema?.govtFee);
  const partnerProfit = schema?.service?.partnerProfit ?? schema?.partnerProfit;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6">
      <form onSubmit={handleSubmit} className="lg:col-span-8 bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-6 space-y-5 sm:space-y-6">
        <div className="space-y-1">
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 leading-tight">{serviceName}</h1>
          <p className="text-sm text-slate-500">Fill client details &amp; upload required KYC documents</p>
        </div>

        {error && <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold">{error}</div>}

        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => handleCustomerModeChange("new")}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer transition-colors ${
                customerMode === "new"
                  ? "bg-blue-600 text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              New Customer
            </button>
            <button
              type="button"
              onClick={() => handleCustomerModeChange("existing")}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer transition-colors ${
                customerMode === "existing"
                  ? "bg-blue-600 text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              Existing Customer
            </button>
          </div>

          {customerMode === "existing" && (
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">Select Customer *</label>
              <select
                required
                value={selectedCustomerId}
                onChange={(e) => handleSelectCustomer(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold"
              >
                <option value="">-- Choose Customer --</option>
                {customers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} {c.businessName ? `(${c.businessName})` : ""} • {c.phone}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {dynamicFields.length > 0 && (
          <div className="grid sm:grid-cols-2 gap-4">
            {dynamicFields.map((f) => {
              const isPhone = f.key.toLowerCase().includes("phone");
              const isPin = f.key.toLowerCase().includes("pin");
              return (
                <div key={f.key}>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    {f.label} {f.required && "*"}
                  </label>
                  {isPhone ? (
                    <div className="flex items-center rounded-xl border border-slate-200 bg-slate-50 overflow-hidden">
                      <span className="px-3 py-2 text-xs font-bold text-slate-600 bg-slate-100 border-r border-slate-200 select-none">
                        +91
                      </span>
                      <input
                        type="tel"
                        required={f.required}
                        maxLength={10}
                        pattern="[0-9]{10}"
                        placeholder="9876543210"
                        value={String(answers[f.key] ?? "")}
                        onChange={(e) => {
                          const val = e.target.value.replace(/\D/g, "").slice(0, 10);
                          setAnswers((prev) => ({ ...prev, [f.key]: val }));
                        }}
                        className="w-full px-3 py-2 bg-transparent text-xs outline-none"
                      />
                    </div>
                  ) : (
                    <input
                      type={f.type === "number" ? "number" : f.type === "date" ? "date" : f.type === "email" ? "email" : "text"}
                      required={f.required}
                      maxLength={isPin ? 6 : undefined}
                      pattern={isPin ? "[0-9]{6}" : undefined}
                      placeholder={f.placeholder || `Enter ${f.label.toLowerCase()}`}
                      value={String(answers[f.key] ?? "")}
                      onChange={(e) => {
                        let val = e.target.value;
                        if (isPin) val = val.replace(/\D/g, "").slice(0, 6);
                        setAnswers((prev) => ({ ...prev, [f.key]: val }));
                      }}
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs"
                    />
                  )}
                </div>
              );
            })}
          </div>
        )}

        {requiredDocs.length > 0 && (
          <div className="space-y-3">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500">Required Documents</h3>
            <div className="grid sm:grid-cols-2 gap-3">
              {requiredDocs.map((doc) => {
                const uploaded = uploads.find((u) => u.fieldKey === doc.fieldKey);
                return (
                  <div key={doc.fieldKey} className="p-3.5 rounded-xl border border-dashed border-slate-300 bg-slate-50 space-y-2">
                    <p className="text-xs font-bold text-slate-800">
                      {doc.label} {doc.required && <span className="text-rose-500">*</span>}
                    </p>
                    {uploaded ? (
                      <div className="flex items-center justify-between text-xs text-emerald-700 font-bold">
                        <span className="truncate">{uploaded.fileName}</span>
                        <button
                          type="button"
                          onClick={() => setUploads((prev) => prev.filter((u) => u.fieldKey !== doc.fieldKey))}
                          className="text-rose-500 cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ) : (
                      <label className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-600 cursor-pointer">
                        <Upload className="w-3.5 h-3.5" />
                        <span>Upload File</span>
                        <input
                          type="file"
                          accept={doc.mimeTypes?.join(",")}
                          className="hidden"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) handleFileUpload(doc.fieldKey, file);
                          }}
                        />
                      </label>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        <div className="space-y-1.5">
          <label className="text-[11px] font-bold text-slate-600">
            Instructions / Notes for Operations (Optional)
          </label>
          <textarea
            value={instructions}
            onChange={(e) => setInstructions(e.target.value)}
            rows={2}
            placeholder="Any special instructions for this application..."
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
          />
        </div>

        {draftSavedMsg && (
          <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-3 py-2 text-xs text-emerald-700 font-medium">
            {draftSavedMsg}
          </div>
        )}

        <div className="flex flex-wrap items-center gap-3">
          {schema?.formVersionId && (
            <button
              type="button"
              disabled={savingDraft || submitting}
              onClick={async () => {
                setError("");
                setDraftSavedMsg("");
                const cid =
                  customerMode === "existing"
                    ? Number(selectedCustomerId)
                    : customers.find((c) => c.phone === String(answers.phone))?.id;
                if (!cid) {
                  setError("Please select an existing customer (or enter a saved customer's phone) before saving a draft.");
                  return;
                }
                setSavingDraft(true);
                try {
                  const draftPayload = {
                    serviceId: Number(serviceId),
                    formVersionId: schema.formVersionId,
                    answers,
                    documents: uploads.map((u) => ({ fieldKey: u.fieldKey, uploadId: u.uploadId })),
                    ...(instructions.trim() ? { instructions: instructions.trim() } : {}),
                  };
                  if (draftId) {
                    const upd = await partnerApi.drafts.update(cid, draftId, {
                      ...draftPayload,
                      expectedVersion: draftVersion,
                    });
                    setDraftVersion(upd.data?.version ?? upd.data?.submissionVersion ?? draftVersion);
                  } else {
                    const cr = await partnerApi.drafts.create(cid, draftPayload);
                    const newId = cr.data?.draftId ?? cr.data?.id ?? null;
                    setDraftId(newId);
                    setDraftVersion(cr.data?.version ?? cr.data?.submissionVersion ?? 0);
                  }
                  setDraftSavedMsg("Draft saved successfully.");
                } catch (err: any) {
                  setError(err?.message || "Failed to save draft");
                } finally {
                  setSavingDraft(false);
                }
              }}
              className="px-5 py-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {savingDraft && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>{savingDraft ? "Saving..." : draftId ? "Update Draft" : "Save as Draft"}</span>
            </button>
          )}

          <button
            type="submit"
            disabled={submitting || savingDraft}
            className="w-full sm:w-auto justify-center px-6 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
          >
            {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>{submitting ? "Submitting..." : "Submit Service Request"}</span>
          </button>
        </div>
      </form>

      {/* Fee Summary (Bottom Aligned with Form) */}
      <div className="lg:col-span-4 flex flex-col justify-between gap-5">
        <div className="rounded-2xl overflow-hidden border border-white/80 shadow-sm bg-white/60">
          <img
            src="/images/apply-side-banner.jpg"
            alt="Service Application"
            width={450}
            height={700}
            className="w-full h-[240px] sm:h-[340px] lg:h-[460px] xl:h-[580px] object-cover brightness-110 contrast-105 saturate-125"
          />
        </div>
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 space-y-4">
          <h3 className="text-xl font-black text-slate-900">Fee Summary</h3>
          <div className="space-y-3.5 text-base">
            <div className="flex justify-between items-center">
              <span className="text-slate-500 font-medium">Client Fee</span>
              <span className="text-lg font-black text-slate-900">{formatInr(clientFee)}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-slate-500 font-medium">Govt Fee</span>
              <span className="text-lg font-black text-slate-900">{formatInr(govtFee)}</span>
            </div>
            <div className="flex justify-between items-center pt-4 border-t border-slate-100">
              <span className="text-base font-bold text-emerald-700">Your Partner Profit</span>
              <span className="text-3xl font-black text-emerald-600">{formatInr(partnerProfit)}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

