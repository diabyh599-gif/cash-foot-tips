import { useState, useMemo } from 'react';
import {
  TrendingUp, TrendingDown, Wallet, Target, Plus, Trash2, Check, X,
  ClipboardList, BarChart3, Loader2, LogIn, Activity, Zap, CheckCircle2,
} from 'lucide-react';
import { useSession, useUserBets } from '@/lib/hooks';
import { Card, SectionTitle, StatusBadge } from '@/components/ui';
import { UserBet } from '@/lib/supabase';

export default function MesParisPage({ onGoMenu }: { onGoMenu: () => void }) {
  const { user } = useSession();
  const { bets, loading, addBet, updateBetStatus, deleteBet } = useUserBets(user?.id ?? null);
  const [showForm, setShowForm] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; msg: string } | null>(null);
  const [saving, setSaving] = useState(false);
  const [validating, setValidating] = useState(false);

  const stats = useMemo(() => {
    const won = bets.filter((b) => b.status === 'won');
    const lost = bets.filter((b) => b.status === 'lost');
    const pending = bets.filter((b) => b.status === 'pending');
    const totalStaked = bets.reduce((s, b) => s + Number(b.stake), 0);
    const totalWinnings = won.reduce((s, b) => s + Number(b.potential_winnings), 0);
    const profit = totalWinnings - totalStaked;
    const roi = totalStaked > 0 ? Math.round((profit / totalStaked) * 100) : 0;
    const winRate = won.length + lost.length > 0
      ? Math.round((won.length / (won.length + lost.length)) * 100)
      : 0;
    return { total: bets.length, won: won.length, lost: lost.length, pending: pending.length, totalStaked, totalWinnings, profit, roi, winRate };
  }, [bets]);

  const chartData = useMemo(() => {
    const settled = bets.filter((b) => b.status === 'won' || b.status === 'lost');
    const chronological = [...settled].sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());
    let cumulative = 0;
    return chronological.map((b) => {
      cumulative += b.status === 'won' ? Number(b.potential_winnings) - Number(b.stake) : -Number(b.stake);
      return { label: b.match_label || 'Match', value: cumulative, status: b.status };
    });
  }, [bets]);

  const handleAddBet = async (bet: { match_label: string; competition: string; prediction: string; odds: number; stake: number }) => {
    setSaving(true);
    setFeedback(null);
    const res = await addBet({ ...bet, status: 'pending' });
    if (res.success) {
      setFeedback({ ok: true, msg: 'Pari enregistré avec succès.' });
      setShowForm(false);
    } else {
      setFeedback({ ok: false, msg: res.error || 'Erreur lors de l\'enregistrement.' });
    }
    setSaving(false);
  };

  const handleValidateResults = async () => {
    setValidating(true);
    setFeedback(null);
    try {
      const resp = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/auto-results`, {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
          'Content-Type': 'application/json',
        },
      });
      const data = await resp.json();
      if (resp.ok && data.success) {
        const validated = data.validated || 0;
        if (validated > 0) {
          setFeedback({ ok: true, msg: `${validated} pari(s) validé(s) automatiquement !` });
        } else {
          setFeedback({ ok: true, msg: 'Aucun résultat disponible pour vos paris en cours pour le moment.' });
        }
      } else {
        setFeedback({ ok: false, msg: data.error || 'Erreur lors de la validation.' });
      }
    } catch {
      setFeedback({ ok: false, msg: 'Erreur réseau lors de la validation.' });
    }
    setValidating(false);
  };

  if (!user) {
    return (
      <div className="space-y-5 pp-animate-in">
        <SectionTitle>Mes Paris</SectionTitle>
        <Card className="text-center py-10">
          <div className="mx-auto h-14 w-14 rounded-xl bg-white/5 flex items-center justify-center mb-4">
            <ClipboardList size={28} className="text-gray-600" />
          </div>
          <p className="text-sm font-bold text-white mb-1">Connectez-vous pour suivre vos paris</p>
          <p className="text-xs text-gray-500 mb-4">Enregistrez vos pronostics, suivez vos gains et analysez vos performances.</p>
          <button onClick={onGoMenu} className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 px-5 py-2.5 text-sm font-bold text-black transition-all hover:scale-105 active:scale-95">
            <LogIn size={16} /> Se connecter
          </button>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-5 pp-animate-in">
      <SectionTitle accent="emerald">Mes Paris</SectionTitle>

      {/* Stats dashboard */}
      <div className="grid grid-cols-2 gap-2.5">
        <StatCard icon={<Wallet size={16} />} label="Misé total" value={`${stats.totalStaked.toLocaleString('fr-FR')}`} suffix="F" color="text-white" />
        <StatCard icon={stats.profit >= 0 ? <TrendingUp size={16} /> : <TrendingDown size={16} />} label="Profit/Perte" value={`${stats.profit >= 0 ? '+' : ''}${stats.profit.toLocaleString('fr-FR')}`} suffix="F" color={stats.profit >= 0 ? 'text-emerald-400' : 'text-red-400'} />
        <StatCard icon={<Target size={16} />} label="Taux de réussite" value={`${stats.winRate}`} suffix="%" color={stats.winRate >= 50 ? 'text-emerald-400' : 'text-amber-400'} />
        <StatCard icon={<BarChart3 size={16} />} label="ROI" value={`${stats.roi >= 0 ? '+' : ''}${stats.roi}`} suffix="%" color={stats.roi >= 0 ? 'text-emerald-400' : 'text-red-400'} />
      </div>

      {/* Performance chart */}
      {chartData.length > 0 && <ProfitChart data={chartData} />}

      {/* Win/Loss/Pending summary */}
      <Card className="py-3">
        <div className="grid grid-cols-3 gap-2 text-center">
          <div>
            <p className="text-2xl font-extrabold text-emerald-400">{stats.won}</p>
            <p className="text-[10px] uppercase text-gray-500 mt-0.5">Gagnés</p>
          </div>
          <div>
            <p className="text-2xl font-extrabold text-red-400">{stats.lost}</p>
            <p className="text-[10px] uppercase text-gray-500 mt-0.5">Perdus</p>
          </div>
          <div>
            <p className="text-2xl font-extrabold text-gray-300">{stats.pending}</p>
            <p className="text-[10px] uppercase text-gray-500 mt-0.5">En cours</p>
          </div>
        </div>
      </Card>

      {/* Add bet button */}
      <div className="flex gap-2">
        <button onClick={() => setShowForm((v) => !v)} className="flex-1 flex items-center justify-center gap-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 py-2.5 text-sm font-bold text-black transition-all hover:scale-[1.01] active:scale-95">
          <Plus size={16} /> Ajouter un pari
        </button>
        <button
          onClick={handleValidateResults}
          disabled={validating || stats.pending === 0}
          className="flex items-center justify-center gap-2 rounded-xl bg-white/5 hover:bg-white/10 disabled:opacity-40 px-4 py-2.5 text-sm font-bold text-emerald-400 transition-all"
          title="Valider automatiquement les résultats de vos paris en cours"
        >
          {validating ? <Loader2 size={16} className="animate-spin" /> : <CheckCircle2 size={16} />}
        </button>
      </div>

      {feedback && <p className={`text-xs ${feedback.ok ? 'text-emerald-400' : 'text-red-400'}`}>{feedback.msg}</p>}

      {showForm && <BetForm onSave={handleAddBet} onCancel={() => setShowForm(false)} saving={saving} />}

      {/* Bets history */}
      <div>
        <SectionTitle>Historique</SectionTitle>
        {loading ? (
          <div className="space-y-2">
            {[1, 2, 3].map((i) => <Card key={i} className="pp-shimmer"><div className="h-16" /></Card>)}
          </div>
        ) : bets.length === 0 ? (
          <Card><p className="text-sm text-gray-500 text-center py-6">Aucun pari enregistré. Ajoutez votre premier pari pour commencer à suivre vos performances !</p></Card>
        ) : (
          <div className="space-y-2.5">
            {bets.map((b, i) => <BetCard key={b.id} bet={b} index={i} onStatusChange={(status) => updateBetStatus(b.id, status)} onDelete={() => deleteBet(b.id)} />)}
          </div>
        )}
      </div>
    </div>
  );
}

/* ---------- Performance Chart ---------- */
function ProfitChart({ data }: { data: { label: string; value: number; status: string }[] }) {
  const W = 320;
  const H = 140;
  const padX = 28;
  const padY = 24;
  const chartW = W - padX * 2;
  const chartH = H - padY * 2;

  const values = data.map((d) => d.value);
  const minVal = Math.min(0, ...values);
  const maxVal = Math.max(0, ...values);
  const range = maxVal - minVal || 1;

  const xStep = data.length > 1 ? chartW / (data.length - 1) : 0;
  const toX = (i: number) => padX + i * xStep;
  const toY = (v: number) => padY + chartH - ((v - minVal) / range) * chartH;
  const zeroY = toY(0);

  const points = data.map((d, i) => ({ x: toX(i), y: toY(d.value), status: d.status }));
  const pathD = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
  const areaD = `${pathD} L ${toX(data.length - 1).toFixed(1)} ${zeroY.toFixed(1)} L ${toX(0).toFixed(1)} ${zeroY.toFixed(1)} Z`;
  const isPositive = data[data.length - 1].value >= 0;
  const lineColor = isPositive ? '#10B981' : '#EF4444';
  const fillColor = isPositive ? 'rgba(16,185,129,0.12)' : 'rgba(239,68,68,0.12)';

  return (
    <Card className="relative overflow-hidden">
      <div className="flex items-center gap-2 mb-2">
        <Activity size={16} className="text-emerald-400" />
        <span className="text-xs font-bold text-white">Évolution du profit</span>
        <span className={`ml-auto text-xs font-bold ${isPositive ? 'text-emerald-400' : 'text-red-400'}`}>
          {isPositive ? '+' : ''}{data[data.length - 1].value.toLocaleString('fr-FR')} F
        </span>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" style={{ maxWidth: '100%' }}>
        {/* Zero line */}
        <line x1={padX} y1={zeroY} x2={W - padX} y2={zeroY} stroke="rgba(255,255,255,0.08)" strokeWidth="1" strokeDasharray="3 3" />
        {/* Area fill */}
        <path d={areaD} fill={fillColor} />
        {/* Line */}
        <path d={pathD} fill="none" stroke={lineColor} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        {/* Points */}
        {points.map((p, i) => (
          <circle key={i} cx={p.x} cy={p.y} r="3" fill={p.status === 'won' ? '#10B981' : '#EF4444'} stroke="#131822" strokeWidth="1.5" />
        ))}
        {/* Min/Max labels */}
        <text x={4} y={padY + 4} fill="rgba(255,255,255,0.3)" fontSize="9" fontFamily="Inter, sans-serif">
          {maxVal > 0 ? `+${maxVal.toLocaleString('fr-FR')}` : maxVal.toLocaleString('fr-FR')}
        </text>
        <text x={4} y={padY + chartH + 4} fill="rgba(255,255,255,0.3)" fontSize="9" fontFamily="Inter, sans-serif">
          {minVal.toLocaleString('fr-FR')}
        </text>
      </svg>
    </Card>
  );
}

/* ---------- Stat Card ---------- */
function StatCard({ icon, label, value, suffix, color }: { icon: React.ReactNode; label: string; value: string; suffix: string; color: string }) {
  return (
    <Card className="py-3">
      <div className="flex items-center gap-1.5 text-gray-500 mb-1">
        {icon}<span className="text-[10px] uppercase tracking-wide">{label}</span>
      </div>
      <p className={`text-xl font-extrabold ${color}`}>{value}<span className="text-xs font-medium text-gray-500 ml-0.5">{suffix}</span></p>
    </Card>
  );
}

/* ---------- Bet Card ---------- */
function BetCard({ bet, index, onStatusChange, onDelete }: { bet: UserBet; index: number; onStatusChange: (status: 'pending' | 'won' | 'lost') => void; onDelete: () => void }) {
  const time = new Date(bet.created_at);
  return (
    <div className="pp-stagger" style={{ animationDelay: `${index * 0.04}s` }}>
      <Card className="py-3">
        <div className="flex items-start justify-between gap-2">
          <div className="flex-1 min-w-0">
            <p className="text-[10px] text-gray-500">{bet.competition || 'Compétition'}</p>
            <p className="text-sm font-semibold text-white truncate mt-0.5">{bet.match_label || 'Match'}</p>
            <p className="text-xs text-gray-400 mt-1">{bet.prediction}</p>
          </div>
          <button onClick={() => { if (confirm('Supprimer ce pari ?')) onDelete(); }} className="rounded-lg bg-red-500/10 hover:bg-red-500/20 p-1.5 flex-shrink-0 transition-colors">
            <Trash2 size={13} className="text-red-400" />
          </button>
        </div>
        <div className="mt-2 flex items-center gap-2 flex-wrap">
          <span className="rounded bg-black/30 px-2 py-0.5 text-[10px] text-gray-400">Cote {Number(bet.odds).toFixed(2)}</span>
          <span className="rounded bg-black/30 px-2 py-0.5 text-[10px] text-gray-400">Mise {Number(bet.stake).toLocaleString('fr-FR')} F</span>
          {bet.status === 'won' && <span className="rounded bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-300">+{Number(bet.potential_winnings).toLocaleString('fr-FR')} F</span>}
          <span className="text-[10px] text-gray-600 ml-auto">{time.toLocaleDateString('fr-FR', { day: '2-digit', month: 'short' })}</span>
        </div>
        <div className="mt-2.5 flex items-center gap-1.5">
          <StatusBadge status={bet.status} />
          <div className="ml-auto flex gap-1.5">
            {bet.status !== 'won' && <button onClick={() => onStatusChange('won')} className="rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 px-2.5 py-1.5 text-[10px] font-bold text-emerald-400 flex items-center gap-1 transition-colors"><Check size={12} /> Gagné</button>}
            {bet.status !== 'lost' && <button onClick={() => onStatusChange('lost')} className="rounded-lg bg-red-500/10 hover:bg-red-500/20 px-2.5 py-1.5 text-[10px] font-bold text-red-400 flex items-center gap-1 transition-colors"><X size={12} /> Perdu</button>}
            {bet.status !== 'pending' && <button onClick={() => onStatusChange('pending')} className="rounded-lg bg-white/5 hover:bg-white/10 px-2.5 py-1.5 text-[10px] font-bold text-gray-400 transition-colors">Annuler</button>}
          </div>
        </div>
      </Card>
    </div>
  );
}

/* ---------- Bet Form ---------- */
function BetForm({ onSave, onCancel, saving }: { onSave: (bet: { match_label: string; competition: string; prediction: string; odds: number; stake: number }) => void; onCancel: () => void; saving: boolean }) {
  const [f, setF] = useState({ match_label: '', competition: '', prediction: '', odds: '1.50', stake: '1000' });
  return (
    <Card className="border-emerald-500/30">
      <div className="space-y-2.5">
        <input className="pp-input" placeholder="Match (ex: Arsenal vs Chelsea)" value={f.match_label} onChange={(e) => setF({ ...f, match_label: e.target.value })} />
        <input className="pp-input" placeholder="Compétition (ex: Premier League)" value={f.competition} onChange={(e) => setF({ ...f, competition: e.target.value })} />
        <input className="pp-input" placeholder="Pronostic (ex: Victoire Arsenal)" value={f.prediction} onChange={(e) => setF({ ...f, prediction: e.target.value })} />
        <div className="grid grid-cols-2 gap-2">
          <input type="number" step="0.01" className="pp-input" placeholder="Cote" value={f.odds} onChange={(e) => setF({ ...f, odds: e.target.value })} />
          <input type="number" className="pp-input" placeholder="Mise (FCFA)" value={f.stake} onChange={(e) => setF({ ...f, stake: e.target.value })} />
        </div>
        <div className="rounded-lg bg-black/30 border border-white/[0.04] px-3 py-2">
          <p className="text-[10px] uppercase text-gray-500">Gain potentiel</p>
          <p className="text-sm font-bold text-emerald-400">{Math.round(Number(f.stake) * Number(f.odds) || 0).toLocaleString('fr-FR')} FCFA</p>
        </div>
        <div className="flex gap-2 pt-1">
          <button onClick={() => onSave({ match_label: f.match_label, competition: f.competition, prediction: f.prediction, odds: Number(f.odds), stake: Number(f.stake) })} disabled={saving || !f.match_label || !f.prediction || Number(f.odds) <= 0 || Number(f.stake) <= 0} className="flex-1 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 py-2.5 text-sm font-bold text-black flex items-center justify-center gap-1.5">
            {saving ? <Loader2 size={15} className="animate-spin" /> : <Check size={15} />} Enregistrer
          </button>
          <button onClick={onCancel} className="rounded-xl bg-white/5 hover:bg-white/10 px-4 py-2.5 text-sm text-gray-300">Annuler</button>
        </div>
      </div>
    </Card>
  );
}
