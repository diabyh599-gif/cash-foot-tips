import { useState } from 'react';
import { Lock, Crown, Sparkles, ChevronRight, Trophy, Clock, Activity, ChevronRight as ChevronRightIcon } from 'lucide-react';
import { BOOKMAKERS } from '@/lib/constants';
import { useMatches, useVip } from '@/lib/hooks';
import { redeemCode, getStoredActiveCode, getRemainingTime, clearActiveCode } from '@/lib/vip';
import { Card, CopyButton, StatusBadge, SectionTitle } from '@/components/ui';
import { Match } from '@/lib/supabase';

export default function MatchsPage({ onGoBoutique, onMatchClick }: { onGoBoutique: () => void; onMatchClick?: (match: Match) => void }) {
  const { matches, loading } = useMatches();
  const vip = useVip();
  const [codeInput, setCodeInput] = useState('');
  const [feedback, setFeedback] = useState<{ ok: boolean; msg: string } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const active = getStoredActiveCode();

  const handleRedeem = async () => {
    setSubmitting(true);
    const res = await redeemCode(codeInput);
    setFeedback({ ok: res.success, msg: res.message });
    if (res.success) {
      setCodeInput('');
      window.dispatchEvent(new Event('pp-vip-changed'));
    }
    setSubmitting(false);
  };

  const handleLogout = () => {
    clearActiveCode();
    window.dispatchEvent(new Event('pp-vip-changed'));
    setFeedback(null);
  };

  const liveCount = matches.filter((m) => m.status === 'live').length;

  return (
    <div className="space-y-5 pp-animate-in">
      {/* Bookmakers banner */}
      <div>
        <SectionTitle accent="emerald">Bookmakers partenaires</SectionTitle>
        <div className="flex gap-3 overflow-x-auto pp-scroll-hide -mx-1 px-1 pb-1">
          {BOOKMAKERS.map((b) => (
            <div key={b.name} className={`flex-shrink-0 w-56 rounded-2xl bg-gradient-to-br ${b.color} p-4 relative overflow-hidden pp-card-hover`}>
              <div className="absolute -right-6 -top-6 h-20 w-20 rounded-full bg-white/10 blur-xl" />
              <div className="relative flex items-center justify-between">
                <span className="text-xl font-extrabold text-white tracking-tight">{b.name}</span>
                <Trophy size={18} className="text-white/80" />
              </div>
              <p className="relative mt-2 text-xs text-white/70">Code promo</p>
              <div className="relative mt-1 flex items-center justify-between gap-2">
                <span className="text-sm font-semibold text-white truncate">{b.code}</span>
                <CopyButton text={b.code} />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* VIP access */}
      <Card className={`relative overflow-hidden ${vip ? 'border-emerald-500/30 pp-glow-emerald' : 'border-amber-500/20'}`}>
        {!vip && (
          <div className="absolute -right-8 -top-8 h-32 w-32 rounded-full bg-amber-500/10 blur-2xl" />
        )}
        {vip && (
          <div className="absolute -left-8 -bottom-8 h-32 w-32 rounded-full bg-emerald-500/10 blur-2xl" />
        )}
        <div className="relative">
          {vip ? (
            <div>
              <div className="flex items-center gap-2 text-emerald-400">
                <Crown size={20} />
                <span className="font-bold text-lg">Accès VIP actif</span>
              </div>
              <p className="mt-1.5 text-sm text-gray-400">
                Code <span className="font-mono text-white">{active?.code}</span> — {getRemainingTime()}
              </p>
              <button
                onClick={handleLogout}
                className="mt-3 text-xs text-gray-500 hover:text-gray-300 underline"
              >
                Désactiver l'accès sur cet appareil
              </button>
            </div>
          ) : (
            <div>
              <div className="flex items-center gap-2 text-amber-400">
                <Lock size={18} />
                <span className="font-bold">Accès VIP requis</span>
              </div>
              <p className="mt-1.5 text-sm text-gray-400">
                Entrez votre code d'accès VIP pour débloquer tous les pronostics du jour.
              </p>
              <div className="mt-3 flex gap-2">
                <input
                  value={codeInput}
                  onChange={(e) => setCodeInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleRedeem()}
                  placeholder="VIP-XXXX"
                  className="flex-1 rounded-xl bg-black/40 border border-white/10 px-3.5 py-2.5 text-sm font-mono text-white placeholder-gray-600 focus:border-amber-500/50 focus:outline-none transition-colors"
                />
                <button
                  onClick={handleRedeem}
                  disabled={submitting}
                  className="rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-50 px-4 py-2.5 text-sm font-bold text-black transition-all hover:scale-105 active:scale-95"
                >
                  Débloquer
                </button>
              </div>
              {feedback && (
                <p className={`mt-2 text-xs ${feedback.ok ? 'text-emerald-400' : 'text-red-400'}`}>
                  {feedback.msg}
                </p>
              )}
              <button
                onClick={onGoBoutique}
                className="mt-3 inline-flex items-center gap-1 text-xs text-amber-400 hover:text-amber-300 font-medium"
              >
                <Sparkles size={14} /> Obtenir un code VIP <ChevronRight size={14} />
              </button>
            </div>
          )}
        </div>
      </Card>

      {/* Matches */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <SectionTitle>Matchs du jour</SectionTitle>
          {liveCount > 0 && (
            <span className="flex items-center gap-1.5 rounded-full bg-blue-600/20 border border-blue-500/30 px-2.5 py-1 text-[10px] font-bold text-blue-300">
              <Activity size={11} className="animate-pulse" /> {liveCount} en cours
            </span>
          )}
        </div>
        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <Card key={i} className="pp-shimmer">
                <div className="h-24" />
              </Card>
            ))}
          </div>
        ) : matches.length === 0 ? (
          <Card><p className="text-sm text-gray-500 text-center py-6">Aucun match pour le moment. Revenez bientôt !</p></Card>
        ) : (
          <div className="space-y-3">
            {matches.map((m, i) => (
              <div key={m.id} className="pp-stagger" style={{ animationDelay: `${i * 0.05}s` }}>
                <MatchCard match={m} vip={vip} onClick={() => onMatchClick?.(m)} />
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function MatchCard({ match, vip, onClick }: { match: Match; vip: boolean; onClick?: () => void }) {
  const time = new Date(match.match_time);
  const isLive = match.status === 'live';
  return (
    <Card className={isLive ? 'border-blue-500/20' : ''}>
      <button onClick={onClick} className="w-full text-left">
      {/* League + time */}
      <div className="flex items-center justify-between text-xs">
        <span className="font-medium text-gray-400 flex items-center gap-1.5">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500/60" />
          {match.competition}
        </span>
        <span className={`flex items-center gap-1 ${isLive ? 'text-blue-400 font-semibold' : 'text-gray-500'}`}>
          <Clock size={11} />
          {isLive ? 'LIVE' : time.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}
        </span>
      </div>
      {/* Teams */}
      <div className="mt-3 flex items-center justify-center gap-3 text-base font-bold text-white">
        <span className="flex flex-1 items-center justify-end gap-2.5 min-w-0">
          <span className="truncate text-right">{match.home_team}</span>
          {match.home_logo ? (
            <img src={match.home_logo} alt="" className="h-8 w-8 object-contain flex-shrink-0" />
          ) : (
            <div className="h-8 w-8 rounded-lg bg-white/5 flex items-center justify-center text-[10px] text-gray-600 flex-shrink-0">?</div>
          )}
        </span>
        <span className="text-gray-600 text-xs flex-shrink-0 font-bold px-2 py-1 rounded bg-white/5">VS</span>
        <span className="flex flex-1 items-center gap-2.5 min-w-0">
          {match.away_logo ? (
            <img src={match.away_logo} alt="" className="h-8 w-8 object-contain flex-shrink-0" />
          ) : (
            <div className="h-8 w-8 rounded-lg bg-white/5 flex items-center justify-center text-[10px] text-gray-600 flex-shrink-0">?</div>
          )}
          <span className="truncate">{match.away_team}</span>
        </span>
      </div>
      {/* Predictions */}
      <div className="mt-3.5 grid grid-cols-1 gap-2">
        {/* Free prediction */}
        <div className="rounded-lg bg-black/30 px-3 py-2 border border-white/[0.04]">
          <p className="text-[10px] uppercase tracking-wide text-gray-500 flex items-center gap-1">
            <Trophy size={10} /> Pronostic gratuit
          </p>
          <p className="text-sm text-gray-200 mt-0.5">{match.free_prediction || '—'}</p>
        </div>
        {/* VIP prediction */}
        {match.is_vip ? (
          <div className={`rounded-lg px-3 py-2 ${vip ? 'bg-gradient-to-r from-amber-500/10 to-amber-500/5 border border-amber-500/20 pp-unlock' : 'bg-black/40 border border-white/5'}`}>
            <div className="flex items-center justify-between">
              <p className="text-[10px] uppercase tracking-wide text-amber-400/80 flex items-center gap-1">
                <Crown size={11} /> Pronostic VIP
              </p>
              {!vip && <Lock size={12} className="text-gray-600" />}
            </div>
            {vip ? (
              <p className="text-sm font-medium text-white mt-0.5">{match.vip_prediction || '—'}</p>
            ) : (
              <p className="text-sm text-transparent blur-sm select-none mt-0.5">
                {match.vip_prediction || 'Pronostic réservé aux membres VIP'}
              </p>
            )}
          </div>
        ) : null}
      </div>
      {/* Status */}
      <div className="mt-3 flex items-center justify-between">
        <StatusBadge status={match.status} />
        {onClick && <span className="text-[10px] text-emerald-400 flex items-center gap-0.5">Statistiques <ChevronRightIcon size={12} /></span>}
      </div>
    </button>
    </Card>
  );
}
