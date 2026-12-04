import { ReactNode, useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  Briefcase,
  FileText,
  LayoutDashboard,
  LogOut,
  Menu,
  Plus,
  Search,
  Settings,
  UserCheck,
  Users,
  Wallet,
  X,
  FolderClock,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { normalizePartnerStatus } from "../utils/partnerStatus";
import CommandPalette from "./CommandPalette";

const APPROVED_NAV_ITEMS = [
  { label: "Dashboard", path: "/", icon: LayoutDashboard },
  { label: "Services", path: "/services", icon: Briefcase },
  { label: "Requests", path: "/requests", icon: FileText },
  { label: "Customers", path: "/customers", icon: Users },
  { label: "Drafts", path: "/drafts", icon: FolderClock },
  { label: "Earnings", path: "/earnings", icon: Wallet },
];

const RESTRICTED_NAV_ITEMS = [
  { label: "Account Status", path: "/status", icon: UserCheck },
  { label: "Support", path: "/support", icon: Settings },
  { label: "Profile", path: "/profile", icon: Users },
];

export default function AppShell({ children }: { children: ReactNode }) {
  const { partner, logout } = useAuth();
  const status = normalizePartnerStatus(partner);
  const navItems = status === "APPROVED" ? APPROVED_NAV_ITEMS : RESTRICTED_NAV_ITEMS;
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCmdOpen((v) => !v);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <div className="min-h-screen bg-[#f4f7fe] text-[#0f172a]">
      {/* Top Pill Navigation */}
      <header className="sticky top-0 z-30 backdrop-blur-md bg-white/85 border-b border-slate-200/70">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
          {/* Left: Logo + Mobile Menu Toggle */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-full bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 cursor-pointer"
              aria-label="Open menu"
            >
              <Menu className="w-4 h-4" />
            </button>
            <Link to="/" className="flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-slate-200/80 shadow-xs">
              <img src="/images/Finsocap_logo.png" alt="FinSoCap" className="h-6 w-auto object-contain" />
            </Link>
          </div>

          {/* Center: Desktop Pill Nav */}
          <nav className="hidden lg:flex items-center gap-1 apple-glass rounded-full p-1 overflow-x-auto">
            {navItems.map((item) => {
              const active =
                item.path === "/"
                  ? location.pathname === "/"
                  : location.pathname.startsWith(item.path);
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all whitespace-nowrap ${
                    active
                      ? "bg-[#2563eb] text-white shadow-xs"
                      : "text-slate-600 hover:text-slate-900 hover:bg-slate-100/80"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          {/* Right: Actions */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setCmdOpen(true)}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white border border-slate-200/80 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
              title="Quick Search (Cmd+K)"
            >
              <Search className="w-3.5 h-3.5 text-slate-400" />
              <span className="hidden xl:inline">Search</span>
            </button>

            <Link
              to="/services"
              className="hidden sm:inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-xs transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>New Request</span>
            </Link>

            <Link
              to="/profile"
              className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white border border-slate-200/80 text-xs font-bold text-slate-700 hover:bg-slate-50"
              title="Profile & KYC"
            >
              <Settings className="w-3.5 h-3.5 text-slate-500" />
              <span>Setting</span>
            </Link>

            <Link
              to="/profile"
              className="w-8 h-8 rounded-full bg-[#0f172a] text-white text-xs font-black flex items-center justify-center uppercase shrink-0"
              title={partner?.name || "Partner Profile"}
            >
              {(partner?.name || "P").slice(0, 1)}
            </Link>
          </div>
        </div>
      </header>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs" onClick={() => setMobileOpen(false)} />
          <div className="relative w-72 max-w-[85vw] bg-white h-full shadow-2xl flex flex-col p-5 space-y-5 z-10">
            <div className="flex items-center justify-between">
              <img src="/images/Finsocap_logo.png" alt="FinSoCap" className="h-7 w-auto object-contain" />
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <nav className="flex-1 space-y-1 overflow-y-auto">
              {(status === "APPROVED"
                ? [...navItems, { label: "Profile & KYC", path: "/profile", icon: UserCheck }]
                : navItems
              ).map((item) => {
                const Icon = item.icon;
                const active =
                  item.path === "/"
                    ? location.pathname === "/"
                    : location.pathname.startsWith(item.path);
                return (
                  <Link
                    key={item.path}
                    to={item.path}
                    className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-bold transition-colors ${
                      active ? "bg-[#0f172a] text-white" : "text-slate-600 hover:bg-slate-100"
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>

            <button
              type="button"
              onClick={() => {
                logout();
                navigate("/login");
              }}
              className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-xs font-bold text-rose-600 hover:bg-rose-50 cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span>Logout</span>
            </button>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {children}
      </main>

      <CommandPalette isOpen={cmdOpen} onClose={() => setCmdOpen(false)} />
    </div>
  );
}
