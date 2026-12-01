import { useState, useRef } from 'react';
import { Crown, Sparkles } from 'lucide-react';
import { TABS, TabKey } from '@/lib/constants';
import MatchsPage from '@/pages/MatchsPage';
import MontantePage from '@/pages/MontantePage';
import BoutiquePage from '@/pages/BoutiquePage';
import CouponsPage from '@/pages/CouponsPage';
import MenuPage from '@/pages/MenuPage';
import MesParisPage from '@/pages/MesParisPage';
import LeaderboardPage from '@/pages/LeaderboardPage';
import MatchDetailsPage from '@/pages/MatchDetailsPage';
import AdminPanel from '@/pages/AdminPanel';
import NotificationBell from '@/components/NotificationBell';
import { Match } from '@/lib/supabase';

export default function App() {
  const [tab, setTab] = useState<TabKey>('matchs');
  const [admin, setAdmin] = useState(false);
  const clickCount = useRef(0);
  const clickTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const handleLogoClick = () => {
    clickCount.current += 1;
    if (clickTimer.current) clearTimeout(clickTimer.current);
    clickTimer.current = setTimeout(() => { clickCount.current = 0; }, 1500);
    if (clickCount.current >= 5) {
      clickCount.current = 0;
      setAdmin(true);
    }
  };

  if (admin) return <AdminPanel onExit={() => setAdmin(false)} />;

  return (
    <div className="min-h-screen text-gray-200">
      {/* Header */}
      <header className="sticky top-0 z-20 border-b border-white/[0.06] pp-glass">
        <div className="mx-auto max-w-md flex items-center justify-between px-4 py-3">
          <button onClick={handleLogoClick} className="flex items-center gap-2.5 group">
            <div className="relative h-9 w-9 rounded-xl bg-gradient-to-br from-emerald-400 to-emerald-600 flex items-center justify-center pp-glow-emerald transition-transform group-hover:scale-105">
              <Crown size={18} className="text-black" />
            </div>
            <div className="text-left leading-tight">
              <p className="text-sm font-extrabold text-white tracking-tight">Pro Prédiction</p>
              <p className="text-[10px] text-emerald-400/80 font-medium flex items-center gap-1">
                <Sparkles size={8} /> Analyses sportives VIP
              </p>
            </div>
          </button>
          <div className="flex items-center gap-1.5">
            <NotificationBell />
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
            </span>
            <span className="rounded-full bg-emerald-500/10 px-2.5 py-1 text-[10px] font-semibold text-emerald-400 border border-emerald-500/20">
              LIVE
            </span>
          </div>
        </div>
      </header>

      {/* Content */}
      <main className="mx-auto max-w-md px-4 pt-4 pb-28">
        {tab === 'matchs' && <MatchsPage onGoBoutique={() => setTab('boutique')} />}
        {tab === 'mesparis' && <MesParisPage onGoMenu={() => setTab('menu')} />}
        {tab === 'montante' && <MontantePage />}
        {tab === 'boutique' && <BoutiquePage />}
        {tab === 'coupons' && <CouponsPage />}
        {tab === 'menu' && <MenuPage onGoBoutique={() => setTab('boutique')} onGoAdmin={() => setAdmin(true)} />}
      </main>

      {/* Bottom nav */}
      <nav className="fixed bottom-0 left-0 right-0 z-20 border-t border-white/[0.06] pp-glass">
        <div className="mx-auto max-w-md flex items-stretch justify-between px-2 py-1.5">
          {TABS.map((t) => {
            const active = tab === t.key;
            return (
              <button
                key={t.key}
                onClick={() => setTab(t.key)}
                className="relative flex flex-1 flex-col items-center gap-0.5 py-1.5 transition-colors"
              >
                {active && (
                  <span className="absolute top-0 left-1/2 -translate-x-1/2 h-0.5 w-6 rounded-full bg-emerald-400" />
                )}
                <t.icon
                  size={21}
                  className={`transition-all duration-200 ${active ? 'text-emerald-400 scale-110' : 'text-gray-600'}`}
                  style={active ? { filter: 'drop-shadow(0 0 6px rgba(16,185,129,0.5))' } : undefined}
                />
                <span className={`text-[10px] font-medium transition-colors ${active ? 'text-emerald-400' : 'text-gray-600'}`}>
                  {t.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
