import { FormEvent, useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { Eye, EyeOff, Lock, Mail, ShieldCheck, IndianRupee, FileCheck2, Loader2 } from "lucide-react";
import { useAuth } from "../context/AuthContext";

export default function LoginPage() {
  const { login, loading } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPwd, setShowPwd] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    try {
      await login(email.trim(), password);
      navigate("/", { replace: true });
    } catch (err: any) {
      setError(err?.message || "Invalid credentials. Please try again.");
    }
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-12 bg-[#f4f6fa]">
      {/* Left Brand Panel */}
      <div className="hidden lg:flex lg:col-span-6 bg-gradient-to-br from-[#0f172a] via-[#172554] to-[#0f172a] text-white p-12 flex-col justify-between">
        <img src="/images/white_logo.png" alt="FinSoCap" className="h-10 w-auto object-contain self-start" />

        <div className="space-y-6 max-w-lg">
          <h1 className="text-4xl font-black leading-tight">
            FinSoCap <span className="text-blue-400">Partner Portal</span>
          </h1>
          <p className="text-slate-300 text-base leading-relaxed">
            Onboard clients, submit 100+ tax &amp; compliance applications, track live filings, and manage your partner earnings in one place.
          </p>
          <div className="space-y-3 pt-2">
            {[
              { icon: IndianRupee, text: "Transparent upfront partner margins on every service" },
              { icon: ShieldCheck, text: "End-to-end execution by certified CA, CS & Advocates" },
              { icon: FileCheck2, text: "Instant certificate unlock upon payment verification" },
            ].map((item, i) => (
              <div key={i} className="flex items-center gap-3 text-sm text-slate-200 font-medium">
                <div className="w-8 h-8 rounded-xl bg-blue-600/30 text-blue-300 flex items-center justify-center shrink-0">
                  <item.icon className="w-4 h-4" />
                </div>
                <span>{item.text}</span>
              </div>
            ))}
          </div>
        </div>

        <p className="text-xs text-slate-400">© 2026 FinSoCap Enterprise. Partner Network.</p>
      </div>

      {/* Right Login Form */}
      <div className="lg:col-span-6 flex items-center justify-center p-6 sm:p-12">
        <div className="bg-white rounded-3xl border border-slate-200 shadow-xl p-8 w-full max-w-md space-y-6">
          <div className="space-y-1.5">
            <img src="/images/Finsocap_logo.png" alt="FinSoCap" className="h-8 w-auto lg:hidden mb-4" />
            <h2 className="text-2xl font-black text-slate-900">Partner Sign In</h2>
            <p className="text-xs text-slate-500">Sign in with your registered FinSoCap Partner credentials.</p>
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1.5">Email Address</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  required
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="partner@example.com"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm focus:outline-none focus:border-blue-500 focus:bg-white"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1.5">Password</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  required
                  type={showPwd ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm focus:outline-none focus:border-blue-500 focus:bg-white"
                />
                <button
                  type="button"
                  onClick={() => setShowPwd((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  {showPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm shadow-lg shadow-blue-600/25 transition-all inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {loading && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>{loading ? "Signing In..." : "Sign In to Partner Portal"}</span>
            </button>

            <p className="text-center text-xs text-slate-500 pt-1">
              New Partner?{" "}
              <Link to="/register" className="text-blue-600 font-bold hover:underline">
                Register here
              </Link>
            </p>
          </form>
        </div>
      </div>
    </div>
  );
}

