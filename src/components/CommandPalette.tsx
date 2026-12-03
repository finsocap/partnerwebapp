import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Search, ArrowRight, X, Briefcase, Users, FileText, Wallet } from "lucide-react";

interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
}

const QUICK_LINKS = [
  { label: "Dashboard Overview", path: "/", icon: Briefcase },
  { label: "Service Catalog (Apply New)", path: "/services", icon: FileText },
  { label: "Customers Directory", path: "/customers", icon: Users },
  { label: "Service Requests", path: "/requests", icon: FileText },
  { label: "Earnings & Ledger", path: "/earnings", icon: Wallet },
  { label: "Payout History", path: "/payouts", icon: Wallet },
  { label: "Help & Support", path: "/support", icon: Briefcase },
];

export default function CommandPalette({ isOpen, onClose }: CommandPaletteProps) {
  const navigate = useNavigate();
  const [query, setQuery] = useState("");

  useEffect(() => {
    if (!isOpen) setQuery("");
  }, [isOpen]);

  if (!isOpen) return null;

  const filtered = QUICK_LINKS.filter((item) =>
    item.label.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-20 p-4 bg-slate-900/60 backdrop-blur-xs">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-lg w-full overflow-hidden">
        <div className="flex items-center gap-3 px-4 py-3 border-b border-slate-100">
          <Search className="w-4 h-4 text-slate-400" />
          <input
            autoFocus
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Jump to services, customers, requests, payouts..."
            className="flex-1 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
          />
          <button type="button" onClick={onClose} className="text-slate-400 hover:text-slate-600 cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-2 max-h-72 overflow-y-auto divide-y divide-slate-50">
          {filtered.map((item) => (
            <button
              key={item.path}
              type="button"
              onClick={() => {
                navigate(item.path);
                onClose();
              }}
              className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl hover:bg-blue-50 text-left transition-colors cursor-pointer group"
            >
              <div className="flex items-center gap-2.5">
                <item.icon className="w-4 h-4 text-blue-600" />
                <span className="text-xs font-bold text-slate-800">{item.label}</span>
              </div>
              <ArrowRight className="w-3.5 h-3.5 text-slate-300 group-hover:text-blue-600" />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

