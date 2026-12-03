import { useEffect, useState } from "react";
import { Bell } from "lucide-react";
import { partnerApi } from "../api/partnerApi";
import { NotificationItem } from "../types/partner";
import { formatDate } from "../utils/formatters";

export default function NotificationsPage() {
  const [items, setItems] = useState<NotificationItem[]>([]);

  useEffect(() => {
    partnerApi.notifications.summary().then((r) => setItems(r.data?.items || [])).catch(() => {});
  }, []);

  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 p-6 space-y-4">
      <div className="flex items-center gap-2">
        <Bell className="w-5 h-5 text-blue-600" />
        <h1 className="text-xl font-black text-slate-900">Notifications</h1>
      </div>
      {items.length === 0 ? (
        <p className="text-xs text-slate-400 py-8 text-center">No notifications right now.</p>
      ) : (
        <div className="space-y-2.5">
          {items.map((n) => (
            <div key={n.id} className="p-4 rounded-xl border border-slate-200 bg-slate-50/60 flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-bold text-slate-900">{n.title}</p>
                <p className="text-xs text-slate-600 mt-0.5">{n.message}</p>
              </div>
              <span className="text-[11px] text-slate-400 shrink-0">{formatDate(n.createdAt)}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

