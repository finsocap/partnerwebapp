import { FormEvent, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { CheckCircle2, Loader2, Upload } from "lucide-react";

const API_BASE = (import.meta.env.VITE_API_BASE_URL || "https://finsocap.cloud/api").replace(/\/+$/, "");

export default function RegisterPage() {
  const [states, setStates] = useState<string[]>([]);
  const [cities, setCities] = useState<string[]>([]);
  const [form, setForm] = useState({
    name: "",
    phone: "",
    email: "",
    shopName: "",
    state: "",
    city: "",
    password: "",
  });
  const [panDoc, setPanDoc] = useState<File | null>(null);
  const [adhaarDoc, setAdhaarDoc] = useState<File | null>(null);
  const [shopDoc, setShopDoc] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    fetch(`${API_BASE}/reference/states`)
      .then((r) => r.json())
      .then((j) => {
        const raw = j?.data;
        const list = Array.isArray(raw) ? raw : raw?.items || raw?.states || raw?.data || [];
        setStates(
          list
            .map((s: any) => (typeof s === "string" ? s : s.name || s.label || s.stateName || ""))
            .filter(Boolean),
        );
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!form.state) {
      setCities([]);
      return;
    }
    fetch(`${API_BASE}/reference/cities?state=${encodeURIComponent(form.state)}`)
      .then((r) => r.json())
      .then((j) => {
        const list = Array.isArray(j?.data) ? j.data : [];
        setCities(
          list.map((c: any) => (typeof c === "string" ? c : c.name || c.label || "")).filter(Boolean),
        );
      })
      .catch(() => {});
  }, [form.state]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append("data", new Blob([JSON.stringify(form)], { type: "application/json" }));
      if (panDoc) fd.append("panDoc", panDoc);
      if (adhaarDoc) fd.append("adhaarDoc", adhaarDoc);
      if (shopDoc) fd.append("shopDoc", shopDoc);

      const res = await fetch(`${API_BASE}/partners/register-with-files`, {
        method: "POST",
        body: fd,
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || json?.success === false) {
        throw new Error(json?.message || "Registration failed");
      }
      setSuccess(true);
      const w = window as Window & { finsocapAnalyticsConsent?: boolean; dataLayer?: unknown[] };
      if (w.finsocapAnalyticsConsent === true && location.hostname === "partners.finsocap.com")
        (w.dataLayer ??= []).push({ event: "partner_registration_success" });
    } catch (err: any) {
      setError(err?.message || "Failed to register partner");
    } finally {
      setSubmitting(false);
    }
  };

  if (success) {
    return (
      <div className="min-h-screen bg-[#f4f7fe] flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white rounded-3xl border border-slate-200/80 p-8 text-center space-y-4 shadow-sm">
          <CheckCircle2 className="w-12 h-12 text-[#10b981] mx-auto" />
          <h1 className="text-2xl font-black text-slate-900">Registration Submitted!</h1>
          <p className="text-xs text-slate-500">
            Your partner enrollment has been submitted for approval. You can login once approved.
          </p>
          <Link
            to="/login"
            className="inline-block px-6 py-2.5 rounded-full bg-[#2563eb] text-white text-xs font-bold"
          >
            Go to Login
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f4f7fe] flex items-center justify-center p-4 py-10">
      <form
        method="post"
        onSubmit={handleSubmit}
        className="max-w-xl w-full bg-white rounded-3xl border border-slate-200/80 p-6 sm:p-8 space-y-5 shadow-sm"
      >
        <div className="text-center space-y-1">
          <img
            src="/images/Finsocap_logo.png"
            width="2160"
            height="546"
            srcSet="/images/finsocap-180.webp 180w, /images/finsocap-360.webp 360w"
            sizes="135px"
            alt="Finsocap"
            className="h-8 mx-auto object-contain"
          />
          <h1 className="text-2xl font-black text-slate-900 pt-2">Become a Finsocap Partner</h1>
          <p className="text-xs text-slate-500">
            Register your business to offer tax, registration and compliance services.
          </p>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold">
            {error}
          </div>
        )}

        <div className="grid sm:grid-cols-2 gap-3.5 text-xs">
          <input
            required
            aria-label="Full Name *"
            placeholder="Full Name *"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            className="px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50"
          />
          <div className="flex items-center rounded-xl border border-slate-200 bg-slate-50 overflow-hidden">
            <span className="px-3 py-2.5 font-bold text-slate-600 bg-slate-100 border-r border-slate-200">
              +91
            </span>
            <input
              required
              type="tel"
              maxLength={10}
              aria-label="Phone *"
              placeholder="Phone *"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value.replace(/\D/g, "").slice(0, 10) })}
              className="w-full px-3 py-2.5 bg-transparent outline-none"
            />
          </div>
          <input
            required
            type="email"
            aria-label="Email Address *"
            placeholder="Email Address *"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            className="px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50"
          />
          <input
            required
            aria-label="Shop / Business Name *"
            placeholder="Shop / Business Name *"
            value={form.shopName}
            onChange={(e) => setForm({ ...form, shopName: e.target.value })}
            className="px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50"
          />
          {states.length > 0 ? (
            <select
              aria-label="State"
              required
              value={form.state}
              onChange={(e) => setForm({ ...form, state: e.target.value, city: "" })}
              className="px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50"
            >
              <option value="">Select State *</option>
              {states.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          ) : (
            <input
              required
              aria-label="State *"
              placeholder="State *"
              value={form.state}
              onChange={(e) => setForm({ ...form, state: e.target.value })}
              className="px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50"
            />
          )}
          <input
            required
            type="text"
            inputMode="numeric"
            maxLength={6}
            pattern="[0-9]{6}"
            aria-label="Pincode *"
            placeholder="Pincode *"
            value={form.city}
            onChange={(e) => setForm({ ...form, city: e.target.value.replace(/\D/g, "").slice(0, 6) })}
            className="px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50"
          />
          <input
            required
            type="password"
            aria-label="Create Password *"
            placeholder="Create Password *"
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            className="sm:col-span-2 px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50"
          />
        </div>

        {/* Document uploads hidden for now
        <div className="grid sm:grid-cols-3 gap-3 text-xs">
          {[
            { label: "PAN Doc", file: panDoc, setter: setPanDoc },
            { label: "Aadhaar Doc", file: adhaarDoc, setter: setAdhaarDoc },
            { label: "Shop Doc", file: shopDoc, setter: setShopDoc },
          ].map((item) => (
            <label
              key={item.label}
              className="p-3 rounded-xl border border-dashed border-slate-300 bg-slate-50 flex flex-col items-center justify-center gap-1 cursor-pointer text-center"
            >
              <Upload className="w-4 h-4 text-[#2563eb]" />
              <span className="font-bold text-slate-700 truncate max-w-full">
                {item.file ? item.file.name : item.label}
              </span>
              <input
                type="file"
                className="hidden"
                onChange={(e) => item.setter(e.target.files?.[0] || null)}
              />
            </label>
          ))}
        </div>
        */}

        <button
          type="submit"
          disabled={submitting}
          className="w-full py-3 rounded-full bg-[#2563eb] hover:bg-[#1d4ed8] text-white text-xs font-bold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
        >
          {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
          <span>{submitting ? "Submitting..." : "Register as Partner"}</span>
        </button>

        <p className="text-center text-xs text-slate-500">
          Already registered?{" "}
          <Link to="/login" className="text-[#2563eb] font-bold hover:underline">
            Sign in
          </Link>
        </p>
        <noscript>Enable JavaScript to continue.</noscript>
        <p className="text-xs text-center text-blue-700">
          <a href="https://www.finsocap.com/">Finsocap</a> ·{" "}
          <a href="https://www.finsocap.com/privacy-policy">Privacy policy</a> ·{" "}
          <a href="https://www.finsocap.com/contact">Support</a>
        </p>
      </form>
    </div>
  );
}
