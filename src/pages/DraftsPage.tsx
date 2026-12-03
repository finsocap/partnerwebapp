import { Link } from "react-router-dom";
import { FolderClock } from "lucide-react";

export default function DraftsPage() {
  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 p-10 text-center space-y-3">
      <FolderClock className="w-10 h-10 text-blue-500 mx-auto" />
      <h1 className="text-lg font-black text-slate-900">Saved Service Request Drafts</h1>
      <p className="text-xs text-slate-500 max-w-md mx-auto">
        Drafts autosaved during the Service Request Wizard appear here grouped by customer.
      </p>
      <Link to="/services" className="inline-block px-5 py-2.5 rounded-xl bg-blue-600 text-white text-xs font-bold">
        Start New Application
      </Link>
    </div>
  );
}

