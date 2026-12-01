import { useState, useEffect, useRef } from 'react';
import { Bell, Check, Trophy, TrendingUp, TrendingDown, Info, X } from 'lucide-react';
import { useSession, useNotifications } from '@/lib/hooks';
import { Notification } from '@/lib/supabase';

export default function NotificationBell() {
  const { user } = useSession();
  const { notifications, unreadCount, markAllAsRead, markAsRead } = useNotifications(user?.id ?? null);
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    if (open) document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [open]);

  if (!user) return null;

  const iconForType = (type: string) => {
    switch (type) {
      case 'bet_won': return <TrendingUp size={16} className="text-emerald-400" />;
      case 'bet_lost': return <TrendingDown size={16} className="text-red-400" />;
      case 'new_match': return <Trophy size={16} className="text-amber-400" />;
      default: return <Info size={16} className="text-sky-400" />;
    }
  };

  const timeAgo = (dateStr: string) => {
    const diff = Date.now() - new Date(dateStr).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return 'à l\'instant';
    if (mins < 60) return `il y a ${mins} min`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `il y a ${hours}h`;
    const days = Math.floor(hours / 24);
    return `il y a ${days}j`;
  };

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen((v) => !v)}
        className="relative rounded-xl bg-white/5 hover:bg-white/10 p-2 transition-colors"
      >
        <Bell size={18} className="text-gray-400" />
        {unreadCount > 0 && (
          <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-red-500 text-[9px] font-bold text-white flex items-center justify-center">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 top-full mt-2 w-72 rounded-2xl border border-white/[0.08] bg-[#131822] shadow-2xl z-50 overflow-hidden pp-animate-in">
          <div className="flex items-center justify-between px-3.5 py-3 border-b border-white/[0.06]">
            <span className="text-xs font-bold text-white">Notifications</span>
            {unreadCount > 0 && (
              <button
                onClick={() => markAllAsRead()}
                className="text-[10px] text-emerald-400 hover:text-emerald-300 font-medium flex items-center gap-1"
              >
                <Check size={11} /> Tout lire
              </button>
            )}
          </div>

          <div className="max-h-80 overflow-y-auto pp-scroll-hide">
            {notifications.length === 0 ? (
              <p className="text-xs text-gray-500 text-center py-8">Aucune notification</p>
            ) : (
              notifications.map((n) => (
                <NotificationItem
                  key={n.id}
                  notification={n}
                  icon={iconForType(n.type)}
                  timeAgo={timeAgo(n.created_at)}
                  onRead={() => markAsRead(n.id)}
                />
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function NotificationItem({ notification, icon, timeAgo, onRead }: {
  notification: Notification;
  icon: React.ReactNode;
  timeAgo: string;
  onRead: () => void;
}) {
  return (
    <button
      onClick={onRead}
      className={`w-full text-left flex gap-2.5 px-3.5 py-3 border-b border-white/[0.03] transition-colors hover:bg-white/[0.03] ${!notification.read ? 'bg-emerald-500/[0.04]' : ''}`}
    >
      <div className="flex-shrink-0 mt-0.5">{icon}</div>
      <div className="flex-1 min-w-0">
        <p className="text-xs font-semibold text-white truncate">{notification.title}</p>
        <p className="text-[11px] text-gray-400 mt-0.5 leading-snug">{notification.message}</p>
        <p className="text-[9px] text-gray-600 mt-1">{timeAgo}</p>
      </div>
      {!notification.read && (
        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 flex-shrink-0 mt-1.5" />
      )}
    </button>
  );
}
