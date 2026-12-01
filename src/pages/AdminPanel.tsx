import { useEffect, useState } from 'react';
import {
  Trophy, TrendingUp, Ticket, Crown, Plus, Trash2, Pencil, X, Check,
  LogOut, RefreshCw, AlertTriangle, Calendar, Search, Key, Loader2, Zap, Globe,
  CheckCircle2,
} from 'lucide-react';
import { supabase, Match, Coupon, MontanteConfig, MontanteStep, VipCode, MatchStatus } from '@/lib/supabase';
import { ADMIN_PASSWORD } from '@/lib/constants';
import { Card, StatusBadge, CopyButton } from '@/components/ui';

type AdminTab = 'matches' | 'montante' | 'coupons' | 'codes' | 'api' | 'results';

export default function AdminPanel({ onExit }: { onExit: () => void }) {
  const [authed, setAuthed] = useState(false);
  const [pw, setPw] = useState('');
  const [err, setErr] = useState(false);
  const [tab, setTab] = useState<AdminTab>('matches');

  if (!authed) {
    return (
      <div className="min-h-screen flex items-center justify-center px-6">
        <Card className="w-full max-w-sm border-amber-500/20">
          <div className="flex items-center gap-2 mb-4">
            <div className="h-10 w-10 rounded-xl bg-amber-500/15 flex items-center justify-center">
              <Crown className="text-amber-400" size={20} />
            </div>
            <div>
              <h2 className="font-bold text-white">Espace Administrateur</h2>
              <p className="text-[10px] text-gray-500">Pro Prédiction — Back-office</p>
            </div>
          </div>
          <input
            type="password"
            value={pw}
            onChange={(e) => setPw(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                if (pw === ADMIN_PASSWORD) setAuthed(true);
                else setErr(true);
              }
            }}
            placeholder="Mot de passe administrateur"
            className="w-full rounded-xl bg-black/40 border border-white/10 px-3.5 py-2.5 text-sm text-white placeholder-gray-600 focus:border-amber-500/50 focus:outline-none"
          />
          {err && <p className="mt-2 text-xs text-red-400">Mot de passe incorrect.</p>}
          <div className="mt-3 flex gap-2">
            <button
              onClick={() => { if (pw === ADMIN_PASSWORD) { setAuthed(true); setErr(false); } else setErr(true); }}
              className="flex-1 rounded-xl bg-amber-500 hover:bg-amber-400 py-2.5 text-sm font-bold text-black"
            >
              Se connecter
            </button>
            <button onClick={onExit} className="rounded-xl bg-white/5 hover:bg-white/10 px-4 py-2.5 text-sm text-gray-300">
              Retour
            </button>
          </div>
        </Card>
      </div>
    );
  }

  const tabs: { key: AdminTab; label: string; icon: typeof Trophy }[] = [
    { key: 'matches', label: 'Matchs', icon: Trophy },
    { key: 'montante', label: 'Montante', icon: TrendingUp },
    { key: 'coupons', label: 'Coupons', icon: Ticket },
    { key: 'codes', label: 'Codes VIP', icon: Crown },
    { key: 'api', label: 'API Football', icon: Globe },
    { key: 'results', label: 'Résultats', icon: CheckCircle2 },
  ];

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-10 border-b border-white/[0.06] pp-glass">
        <div className="mx-auto max-w-2xl flex items-center justify-between px-4 py-3">
          <div className="flex items-center gap-2">
            <div className="h-7 w-7 rounded-lg bg-amber-500/15 flex items-center justify-center">
              <Crown className="text-amber-400" size={15} />
            </div>
            <span className="font-bold text-white text-sm">Admin — Pro Prédiction</span>
          </div>
          <button onClick={onExit} className="flex items-center gap-1.5 text-xs text-gray-400 hover:text-white transition-colors">
            <LogOut size={14} /> Quitter
          </button>
        </div>
        <div className="mx-auto max-w-2xl px-4 flex gap-1 overflow-x-auto pp-scroll-hide pb-2">
          {tabs.map((t) => (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-all ${
                tab === t.key ? 'bg-amber-500 text-black pp-glow-gold' : 'bg-white/5 text-gray-400 hover:text-white hover:bg-white/10'
              }`}
            >
              <t.icon size={14} /> {t.label}
            </button>
          ))}
        </div>
      </header>

      <main className="mx-auto max-w-2xl px-4 py-5">
        {tab === 'matches' && <AdminMatches />}
        {tab === 'montante' && <AdminMontante />}
        {tab === 'coupons' && <AdminCoupons />}
        {tab === 'codes' && <AdminCodes />}
        {tab === 'api' && <AdminApiFootball />}
        {tab === 'results' && <AdminResults />}
      </main>
    </div>
  );
}

/* ---------------------------- Matches ---------------------------- */
function AdminMatches() {
  const [matches, setMatches] = useState<Match[]>([]);
  const [editing, setEditing] = useState<Match | null>(null);
  const [showForm, setShowForm] = useState(false);

  const load = async () => {
    const { data } = await supabase.from('matches').select('*').order('sort_order').order('created_at', { ascending: false });
    setMatches((data as Match[]) || []);
  };
  useEffect(() => { load(); }, []);

  const blank: Partial<Match> = {
    competition: '', match_time: new Date().toISOString().slice(0, 16),
    home_team: '', away_team: '', free_prediction: '', vip_prediction: '', is_vip: true, status: 'pending', sort_order: 0,
  };

  const save = async (m: Partial<Match>) => {
    if (m.id) {
      await supabase.from('matches').update(m).eq('id', m.id);
    } else {
      await supabase.from('matches').insert({
        competition: m.competition, match_time: new Date(m.match_time!).toISOString(),
        home_team: m.home_team, away_team: m.away_team, free_prediction: m.free_prediction,
        vip_prediction: m.vip_prediction, is_vip: m.is_vip ?? true, status: m.status ?? 'pending',
        sort_order: m.sort_order ?? 0,
      });
    }
    setShowForm(false); setEditing(null); load();
  };

  const remove = async (id: string) => {
    if (!confirm('Supprimer ce match ?')) return;
    await supabase.from('matches').delete().eq('id', id); load();
  };

  const setStatus = async (m: Match, status: MatchStatus) => {
    await supabase.from('matches').update({ status }).eq('id', m.id); load();
  };

  return (
    <div className="space-y-3">
      <button
        onClick={() => { setEditing(null); setShowForm(true); }}
        className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 py-2.5 text-sm font-bold text-black"
      >
        <Plus size={16} /> Ajouter un match
      </button>

      {showForm && <MatchForm initial={editing || blank} onSave={save} onCancel={() => { setShowForm(false); setEditing(null); }} />}

      {matches.map((m) => (
        <Card key={m.id} className="py-3">
          <div className="flex items-start justify-between gap-2">
            <div className="flex-1 min-w-0">
              <p className="text-xs text-gray-500">{m.competition}</p>
              <p className="text-sm font-semibold text-white truncate">{m.home_team} vs {m.away_team}</p>
              <div className="mt-1 flex items-center gap-2">
                <StatusBadge status={m.status} />
                {m.is_vip && <span className="text-[10px] text-amber-400 font-semibold">VIP</span>}
              </div>
            </div>
            <div className="flex gap-1.5 flex-shrink-0">
              <button onClick={() => { setEditing(m); setShowForm(true); }} className="rounded-lg bg-white/5 hover:bg-white/10 p-2"><Pencil size={14} className="text-gray-300" /></button>
              <button onClick={() => remove(m.id)} className="rounded-lg bg-red-500/10 hover:bg-red-500/20 p-2"><Trash2 size={14} className="text-red-400" /></button>
            </div>
          </div>
          <div className="mt-2 flex gap-1.5">
            {(['pending', 'live', 'won', 'lost'] as MatchStatus[]).map((s) => (
              <button key={s} onClick={() => setStatus(m, s)}
                className={`rounded-lg px-2.5 py-1 text-[11px] font-medium transition-colors ${
                  m.status === s ? 'bg-emerald-500 text-black' : 'bg-white/5 text-gray-400 hover:text-white'
                }`}>
                {s === 'pending' ? 'Attente' : s === 'live' ? 'En cours' : s === 'won' ? 'Gagné' : 'Perdu'}
              </button>
            ))}
          </div>
        </Card>
      ))}
    </div>
  );
}

function MatchForm({ initial, onSave, onCancel }: { initial: Partial<Match>; onSave: (m: Partial<Match>) => void; onCancel: () => void }) {
  const [f, setF] = useState({
    competition: initial.competition || '',
    match_time: initial.match_time ? new Date(initial.match_time).toISOString().slice(0, 16) : '',
    home_team: initial.home_team || '',
    away_team: initial.away_team || '',
    free_prediction: initial.free_prediction || '',
    vip_prediction: initial.vip_prediction || '',
    is_vip: initial.is_vip ?? true,
    status: initial.status || 'pending',
    sort_order: initial.sort_order ?? 0,
  });

  return (
    <Card className="border-emerald-500/30">
      <div className="space-y-2.5">
        <input className="pp-input" placeholder="Compétition (ex: Ligue 1)" value={f.competition} onChange={(e) => setF({ ...f, competition: e.target.value })} />
        <input type="datetime-local" className="pp-input" value={f.match_time} onChange={(e) => setF({ ...f, match_time: e.target.value })} />
        <div className="grid grid-cols-2 gap-2">
          <input className="pp-input" placeholder="Équipe domicile" value={f.home_team} onChange={(e) => setF({ ...f, home_team: e.target.value })} />
          <input className="pp-input" placeholder="Équipe visiteur" value={f.away_team} onChange={(e) => setF({ ...f, away_team: e.target.value })} />
        </div>
        <input className="pp-input" placeholder="Pronostic gratuit" value={f.free_prediction} onChange={(e) => setF({ ...f, free_prediction: e.target.value })} />
        <input className="pp-input" placeholder="Pronostic VIP" value={f.vip_prediction} onChange={(e) => setF({ ...f, vip_prediction: e.target.value })} />
        <div className="grid grid-cols-2 gap-2">
          <label className="flex items-center gap-2 text-sm text-gray-300">
            <input type="checkbox" checked={f.is_vip} onChange={(e) => setF({ ...f, is_vip: e.target.checked })} /> Match VIP
          </label>
          <input type="number" className="pp-input" placeholder="Ordre" value={f.sort_order} onChange={(e) => setF({ ...f, sort_order: Number(e.target.value) })} />
        </div>
        <div className="flex gap-2 pt-1">
          <button onClick={() => onSave({ ...f, id: initial.id })} className="flex-1 rounded-xl bg-emerald-500 hover:bg-emerald-400 py-2.5 text-sm font-bold text-black">Enregistrer</button>
          <button onClick={onCancel} className="rounded-xl bg-white/5 hover:bg-white/10 px-4 py-2.5 text-sm text-gray-300">Annuler</button>
        </div>
      </div>
    </Card>
  );
}

/* ---------------------------- Montante ---------------------------- */
function AdminMontante() {
  const [config, setConfig] = useState<MontanteConfig | null>(null);
  const [steps, setSteps] = useState<MontanteStep[]>([]);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    const [{ data: cfg }, { data: stp }] = await Promise.all([
      supabase.from('montante_config').select('*').maybeSingle(),
      supabase.from('montante_steps').select('*').order('step_number'),
    ]);
    setConfig(cfg as MontanteConfig); setSteps((stp as MontanteStep[]) || []);
  };
  useEffect(() => { load(); }, []);

  const update = async (patch: Partial<MontanteConfig>) => {
    if (!config) return;
    setSaving(true);
    await supabase.from('montante_config').update(patch).eq('id', config.id);
    setSaving(false); load();
  };

  const addStep = async () => {
    await supabase.from('montante_steps').insert({
      step_number: steps.length + 1, prediction: '', odds: 1.4, status: 'pending',
    });
    load();
  };

  const updStep = async (s: MontanteStep, patch: Partial<MontanteStep>) => {
    await supabase.from('montante_steps').update(patch).eq('id', s.id); load();
  };

  const delStep = async (id: string) => {
    if (!confirm('Supprimer ce palier ?')) return;
    await supabase.from('montante_steps').delete().eq('id', id); load();
  };

  if (!config) return <p className="text-sm text-gray-500">Chargement…</p>;

  return (
    <div className="space-y-3">
      <Card>
        <h3 className="font-bold text-white text-sm mb-3">Configuration Montante</h3>
        <div className="grid grid-cols-2 gap-2.5">
          <Field label="Capital départ (FCFA)" value={config.starting_capital} onChange={(v) => update({ starting_capital: Number(v) })} />
          <Field label="Objectif (FCFA)" value={config.target_capital} onChange={(v) => update({ target_capital: Number(v) })} />
          <Field label="Palier actuel" value={config.current_step} onChange={(v) => update({ current_step: Number(v) })} />
          <Field label="Total paliers" value={config.total_steps} onChange={(v) => update({ total_steps: Number(v) })} />
          <Field label="Cote du jour" value={config.today_odds} onChange={(v) => update({ today_odds: Number(v) })} />
        </div>
        <div className="mt-2.5">
          <label className="text-xs text-gray-500">Pronostic du jour</label>
          <textarea className="pp-input mt-1" rows={2} value={config.today_prediction} onChange={(e) => update({ today_prediction: e.target.value })} />
        </div>
        {saving && <p className="mt-2 text-xs text-emerald-400">Enregistrement…</p>}
      </Card>

      <div className="flex items-center justify-between">
        <h3 className="font-bold text-white text-sm">Paliers</h3>
        <button onClick={addStep} className="flex items-center gap-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 px-3 py-1.5 text-xs font-bold text-black">
          <Plus size={14} /> Ajouter
        </button>
      </div>

      {steps.map((s) => (
        <Card key={s.id} className="py-3">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-semibold text-white">Palier {s.step_number}</span>
            <button onClick={() => delStep(s.id)} className="rounded-lg bg-red-500/10 hover:bg-red-500/20 p-1.5"><Trash2 size={13} className="text-red-400" /></button>
          </div>
          <input className="pp-input mb-2" placeholder="Pronostic" defaultValue={s.prediction}
            onBlur={(e) => updStep(s, { prediction: e.target.value })} />
          <div className="flex gap-2 items-center">
            <input type="number" step="0.01" className="pp-input flex-1" placeholder="Cote" defaultValue={s.odds}
              onBlur={(e) => updStep(s, { odds: Number(e.target.value) })} />
            {(['pending', 'won', 'lost'] as MatchStatus[]).map((st) => (
              <button key={st} onClick={() => updStep(s, { status: st })}
                className={`rounded-lg px-2.5 py-2 text-[11px] font-medium ${
                  s.status === st ? 'bg-emerald-500 text-black' : 'bg-white/5 text-gray-400'
                }`}>
                {st === 'pending' ? 'Attente' : st === 'won' ? 'Gagné' : 'Perdu'}
              </button>
            ))}
          </div>
        </Card>
      ))}
    </div>
  );
}

function Field({ label, value, onChange }: { label: string; value: number; onChange: (v: string) => void }) {
  return (
    <div>
      <label className="text-xs text-gray-500">{label}</label>
      <input type="number" className="pp-input mt-1" defaultValue={value} key={value}
        onBlur={(e) => onChange(e.target.value)} />
    </div>
  );
}

/* ---------------------------- Coupons ---------------------------- */
function AdminCoupons() {
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Coupon | null>(null);

  const load = async () => {
    const { data } = await supabase.from('coupons').select('*').order('sort_order').order('created_at', { ascending: false });
    setCoupons((data as Coupon[]) || []);
  };
  useEffect(() => { load(); }, []);

  const blank: Partial<Coupon> = { title: '', booking_code: '', bookmaker: '1XBET', total_odds: 1.5, confidence: 85, description: '', status: 'pending', sort_order: 0 };

  const save = async (c: Partial<Coupon>) => {
    if (c.id) await supabase.from('coupons').update(c).eq('id', c.id);
    else await supabase.from('coupons').insert({
      title: c.title, booking_code: c.booking_code, bookmaker: c.bookmaker, total_odds: c.total_odds,
      confidence: c.confidence, description: c.description, status: c.status ?? 'pending', sort_order: c.sort_order ?? 0,
    });
    setShowForm(false); setEditing(null); load();
  };

  const remove = async (id: string) => {
    if (!confirm('Supprimer ce coupon ?')) return;
    await supabase.from('coupons').delete().eq('id', id); load();
  };

  return (
    <div className="space-y-3">
      <button onClick={() => { setEditing(null); setShowForm(true); }}
        className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 py-2.5 text-sm font-bold text-black">
        <Plus size={16} /> Ajouter un coupon
      </button>

      {showForm && <CouponForm initial={editing || blank} onSave={save} onCancel={() => { setShowForm(false); setEditing(null); }} />}

      {coupons.map((c) => (
        <Card key={c.id} className="py-3">
          <div className="flex items-start justify-between gap-2">
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-white truncate">{c.title || 'Coupon'}</p>
              <p className="text-xs text-gray-500 font-mono truncate">{c.booking_code}</p>
              <div className="mt-1 flex items-center gap-2">
                <StatusBadge status={c.status} />
                <span className="text-xs text-emerald-400">Cote {Number(c.total_odds).toFixed(2)}</span>
              </div>
            </div>
            <div className="flex gap-1.5">
              <button onClick={() => { setEditing(c); setShowForm(true); }} className="rounded-lg bg-white/5 hover:bg-white/10 p-2"><Pencil size={14} className="text-gray-300" /></button>
              <button onClick={() => remove(c.id)} className="rounded-lg bg-red-500/10 hover:bg-red-500/20 p-2"><Trash2 size={14} className="text-red-400" /></button>
            </div>
          </div>
        </Card>
      ))}
    </div>
  );
}

function CouponForm({ initial, onSave, onCancel }: { initial: Partial<Coupon>; onSave: (c: Partial<Coupon>) => void; onCancel: () => void }) {
  const [f, setF] = useState({
    title: initial.title || '', booking_code: initial.booking_code || '', bookmaker: initial.bookmaker || '1XBET',
    total_odds: initial.total_odds ?? 1.5, confidence: initial.confidence ?? 85, description: initial.description || '',
    status: initial.status || 'pending', sort_order: initial.sort_order ?? 0,
  });
  return (
    <Card className="border-emerald-500/30">
      <div className="space-y-2.5">
        <input className="pp-input" placeholder="Titre" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} />
        <input className="pp-input" placeholder="Code de réservation" value={f.booking_code} onChange={(e) => setF({ ...f, booking_code: e.target.value })} />
        <input className="pp-input" placeholder="Bookmaker (1XBET, MELBET...)" value={f.bookmaker} onChange={(e) => setF({ ...f, bookmaker: e.target.value })} />
        <textarea className="pp-input" rows={2} placeholder="Description / matchs du ticket" value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} />
        <div className="grid grid-cols-3 gap-2">
          <input type="number" step="0.01" className="pp-input" placeholder="Cote" value={f.total_odds} onChange={(e) => setF({ ...f, total_odds: Number(e.target.value) })} />
          <input type="number" className="pp-input" placeholder="Confiance %" value={f.confidence} onChange={(e) => setF({ ...f, confidence: Number(e.target.value) })} />
          <input type="number" className="pp-input" placeholder="Ordre" value={f.sort_order} onChange={(e) => setF({ ...f, sort_order: Number(e.target.value) })} />
        </div>
        <div className="flex gap-2 pt-1">
          <button onClick={() => onSave({ ...f, id: initial.id })} className="flex-1 rounded-xl bg-emerald-500 hover:bg-emerald-400 py-2.5 text-sm font-bold text-black">Enregistrer</button>
          <button onClick={onCancel} className="rounded-xl bg-white/5 hover:bg-white/10 px-4 py-2.5 text-sm text-gray-300">Annuler</button>
        </div>
      </div>
    </Card>
  );
}

/* ---------------------------- VIP Codes ---------------------------- */
function AdminCodes() {
  const [codes, setCodes] = useState<VipCode[]>([]);
  const [duration, setDuration] = useState(1);
  const [generating, setGenerating] = useState(false);

  const load = async () => {
    const { data } = await supabase.from('vip_codes').select('*').order('created_at', { ascending: false });
    setCodes((data as VipCode[]) || []);
  };
  useEffect(() => { load(); }, []);

  const generate = async () => {
    setGenerating(true);
    const code = 'VIP-' + Math.floor(1000 + Math.random() * 9000);
    await supabase.from('vip_codes').insert({ code, duration_days: duration });
    setGenerating(false); load();
  };

  const revoke = async (id: string) => {
    if (!confirm('Révoquer ce code ?')) return;
    await supabase.from('vip_codes').update({ revoked: true }).eq('id', id); load();
  };

  const remove = async (id: string) => {
    if (!confirm('Supprimer définitivement ce code ?')) return;
    await supabase.from('vip_codes').delete().eq('id', id); load();
  };

  return (
    <div className="space-y-3">
      <Card className="border-amber-500/20">
        <h3 className="font-bold text-white text-sm mb-3 flex items-center gap-2"><Crown size={16} className="text-amber-400" /> Générer un code VIP</h3>
        <div className="flex gap-2">
          <select value={duration} onChange={(e) => setDuration(Number(e.target.value))} className="pp-input flex-1">
            <option value={1}>Pass Journée (24h)</option>
            <option value={7}>Pass Semaine (7 jours)</option>
            <option value={30}>Pass Mois (30 jours)</option>
          </select>
          <button onClick={generate} disabled={generating}
            className="rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-50 px-4 py-2.5 text-sm font-bold text-black flex items-center gap-1.5">
            <RefreshCw size={15} /> Générer
          </button>
        </div>
      </Card>

      <p className="text-xs text-gray-500">{codes.length} code(s) au total</p>

      {codes.map((c) => (
        <Card key={c.id} className="py-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-mono text-sm font-bold text-white">{c.code}</span>
                <CopyButton text={c.code} />
              </div>
              <div className="mt-1 flex flex-wrap items-center gap-1.5">
                <span className="rounded bg-white/5 px-1.5 py-0.5 text-[10px] text-gray-400">{c.duration_days}j</span>
                {c.revoked ? (
                  <span className="rounded bg-red-500/20 px-1.5 py-0.5 text-[10px] text-red-400 flex items-center gap-1"><X size={10} /> Révoqué</span>
                ) : c.used ? (
                  <span className="rounded bg-blue-500/20 px-1.5 py-0.5 text-[10px] text-blue-300 flex items-center gap-1"><Check size={10} /> Utilisé</span>
                ) : (
                  <span className="rounded bg-emerald-500/20 px-1.5 py-0.5 text-[10px] text-emerald-300">Disponible</span>
                )}
                {c.expires_at && c.used && (
                  <span className="text-[10px] text-gray-500">
                    Exp. {new Date(c.expires_at).toLocaleDateString('fr-FR')}
                  </span>
                )}
              </div>
            </div>
            <div className="flex gap-1.5">
              {!c.revoked && (
                <button onClick={() => revoke(c.id)} title="Révoquer" className="rounded-lg bg-amber-500/10 hover:bg-amber-500/20 p-2">
                  <AlertTriangle size={14} className="text-amber-400" />
                </button>
              )}
              <button onClick={() => remove(c.id)} title="Supprimer" className="rounded-lg bg-red-500/10 hover:bg-red-500/20 p-2">
                <Trash2 size={14} className="text-red-400" />
              </button>
            </div>
          </div>
        </Card>
      ))}
    </div>
  );
}

/* ---------------------------- API Football ---------------------------- */
interface ApiMatch {
  id: number;
  date: string;
  status: string;
  league: string;
  country: string;
  homeTeam: string;
  awayTeam: string;
  homeTeamId: number;
  awayTeamId: number;
  homeLogo: string;
  awayLogo: string;
}

interface PredictionData {
  recommendation: string;
  confidence: number;
  reasoning: string;
  expectedGoals: number;
  likelyOutcome: 'home' | 'draw' | 'away';
  btts: boolean;
  over25: boolean;
}

const EDGE_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/api-football`;
const EDGE_HEADERS = {
  Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
  'Content-Type': 'application/json',
};

function AdminApiFootball() {
  const [keyInput, setKeyInput] = useState('');
  const [hasKey, setHasKey] = useState(false);
  const [keyMsg, setKeyMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [savingKey, setSavingKey] = useState(false);

  const [fixtures, setFixtures] = useState<ApiMatch[]>([]);
  const [loadingFixtures, setLoadingFixtures] = useState(false);
  const [fixtureError, setFixtureError] = useState('');
  const [search, setSearch] = useState('');
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().slice(0, 10));
  const [rangeDays, setRangeDays] = useState(3);
  const [publishingId, setPublishingId] = useState<number | null>(null);
  const [publishedIds, setPublishedIds] = useState<number[]>([]);
  const [publishMode, setPublishMode] = useState<'free' | 'vip'>('vip');
  const [analyzingId, setAnalyzingId] = useState<number | null>(null);
  const [predictions, setPredictions] = useState<Record<number, PredictionData>>({});
  const [autoAnalyze, setAutoAnalyze] = useState(false);
  const [analyzeProgress, setAnalyzeProgress] = useState('');

  const checkKey = async () => {
    const resp = await fetch(`${EDGE_URL}?action=key-status`, { headers: EDGE_HEADERS });
    const data = await resp.json();
    setHasKey(!!data.hasKey);
  };
  useEffect(() => { checkKey(); }, []);

  const saveKey = async () => {
    if (!keyInput.trim()) return;
    setSavingKey(true);
    setKeyMsg(null);
    try {
      const resp = await fetch(`${EDGE_URL}?action=save-key`, {
        method: 'POST',
        headers: EDGE_HEADERS,
        body: JSON.stringify({ apiKey: keyInput.trim() }),
      });
      const data = await resp.json();
      if (resp.ok && data.success) {
        setHasKey(true);
        setKeyMsg({ ok: true, text: 'Clé API enregistrée en toute sécurité.' });
        setKeyInput('');
      } else {
        setKeyMsg({ ok: false, text: data.error || 'Erreur lors de l\'enregistrement.' });
      }
    } catch {
      setKeyMsg({ ok: false, text: 'Erreur réseau.' });
    }
    setSavingKey(false);
  };

  const loadFixtures = async () => {
    setLoadingFixtures(true);
    setFixtureError('');
    setFixtures([]);
    setPredictions({});
    try {
      const resp = await fetch(`${EDGE_URL}?action=fixtures&date=${selectedDate}&range=${rangeDays}`, { headers: EDGE_HEADERS });
      const data = await resp.json();
      if (resp.ok && data.matches) {
        setFixtures(data.matches);
        if (data.matches.length === 0) setFixtureError('Aucun match trouvé pour cette période.');
      } else {
        setFixtureError(data.error || 'Erreur lors du chargement des matchs.');
      }
    } catch (err) {
      setFixtureError('Erreur réseau: ' + (err instanceof Error ? err.message : String(err)));
    }
    setLoadingFixtures(false);
  };

  const analyzeMatch = async (m: ApiMatch): Promise<PredictionData | null> => {
    try {
      const params = new URLSearchParams({
        action: 'predict',
        homeTeamId: String(m.homeTeamId),
        awayTeamId: String(m.awayTeamId),
        homeTeam: m.homeTeam,
        awayTeam: m.awayTeam,
      });
      const resp = await fetch(`${EDGE_URL}?${params}`, { headers: EDGE_HEADERS });
      const data = await resp.json();
      if (resp.ok && data.prediction) {
        return data.prediction as PredictionData;
      }
      return null;
    } catch {
      return null;
    }
  };

  const handleAnalyze = async (m: ApiMatch) => {
    setAnalyzingId(m.id);
    const pred = await analyzeMatch(m);
    if (pred) {
      setPredictions((prev) => ({ ...prev, [m.id]: pred }));
    }
    setAnalyzingId(null);
  };

  const handleAutoAnalyze = async () => {
    setAutoAnalyze(true);
    setAnalyzeProgress('Analyse en cours…');
    const newPreds: Record<number, PredictionData> = {};
    // Analyze in small batches to respect rate limits
    for (let i = 0; i < filtered.length; i++) {
      const m = filtered[i];
      setAnalyzeProgress(`Analyse ${i + 1}/${filtered.length} — ${m.homeTeam} vs ${m.awayTeam}`);
      const pred = await analyzeMatch(m);
      if (pred) {
        newPreds[m.id] = pred;
        setPredictions((prev) => ({ ...prev, [m.id]: pred }));
      }
      // Small delay between calls to respect 10 req/min limit
      if (i < filtered.length - 1) {
        await new Promise((r) => setTimeout(r, 250));
      }
    }
    setAutoAnalyze(false);
    setAnalyzeProgress(`${Object.keys(newPreds).length} match(s) analysés`);
    setTimeout(() => setAnalyzeProgress(''), 3000);
  };

  const publishMatch = async (m: ApiMatch, asVip: boolean) => {
    setPublishingId(m.id);
    const pred = predictions[m.id];
    const freePred = pred ? pred.recommendation : (asVip ? '' : 'À analyser');
    const vipPred = pred ? `${pred.recommendation} — ${pred.reasoning}` : (asVip ? 'À analyser' : '');
    const { error } = await supabase.from('matches').insert({
      competition: `${m.league} (${m.country})`,
      match_time: new Date(m.date).toISOString(),
      home_team: m.homeTeam,
      away_team: m.awayTeam,
      home_logo: m.homeLogo || null,
      away_logo: m.awayLogo || null,
      free_prediction: asVip ? '' : freePred,
      vip_prediction: asVip ? vipPred : '',
      is_vip: asVip,
      status: 'pending',
      sort_order: 0,
    });
    if (!error) {
      setPublishedIds((prev) => [...prev, m.id]);
    } else {
      alert('Erreur lors de la publication: ' + error.message);
    }
    setPublishingId(null);
  };

  const filtered = fixtures.filter((m) => {
    if (!search) return true;
    const q = search.toLowerCase();
    return (
      m.homeTeam.toLowerCase().includes(q) ||
      m.awayTeam.toLowerCase().includes(q) ||
      m.league.toLowerCase().includes(q) ||
      m.country.toLowerCase().includes(q)
    );
  });

  const confidenceColor = (c: number) => c >= 70 ? 'text-emerald-400' : c >= 50 ? 'text-amber-400' : 'text-gray-400';

  return (
    <div className="space-y-4">
      {/* API Key section */}
      <Card className={hasKey ? 'border-emerald-500/20' : 'border-amber-500/20'}>
        <div className="flex items-center gap-2 mb-3">
          <Key size={18} className={hasKey ? 'text-emerald-400' : 'text-amber-400'} />
          <h3 className="font-bold text-white text-sm">Clé Football-Data.org</h3>
          {hasKey && (
            <span className="ml-auto rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-300 flex items-center gap-1">
              <Check size={11} /> Configurée
            </span>
          )}
        </div>

        <p className="text-xs text-gray-400 mb-3">
          Votre clé est stockée de façon sécurisée côté serveur. Elle n'est jamais exposée dans le navigateur.
          Obtenez votre token gratuit sur{' '}
          <a href="https://www.football-data.org/" target="_blank" rel="noopener noreferrer" className="text-emerald-400 underline">
            football-data.org
          </a>.
        </p>

        <div className="flex gap-2">
          <input
            type="password"
            value={keyInput}
            onChange={(e) => setKeyInput(e.target.value)}
            placeholder="Collez votre token Football-Data.org ici…"
            className="pp-input font-mono"
          />
          <button
            onClick={saveKey}
            disabled={savingKey || !keyInput.trim()}
            className="rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-40 px-4 py-2.5 text-sm font-bold text-black whitespace-nowrap"
          >
            {savingKey ? '…' : 'Enregistrer'}
          </button>
        </div>
        {keyMsg && (
          <p className={`mt-2 text-xs ${keyMsg.ok ? 'text-emerald-400' : 'text-red-400'}`}>
            {keyMsg.text}
          </p>
        )}
      </Card>

      {/* Load fixtures */}
      <Card>
        <div className="flex items-center gap-2 mb-3">
          <Calendar size={18} className="text-emerald-400" />
          <h3 className="font-bold text-white text-sm">Charger les matchs</h3>
        </div>
        <div className="space-y-2">
          <div className="flex gap-2">
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="pp-input flex-1"
            />
            <select
              value={rangeDays}
              onChange={(e) => setRangeDays(Number(e.target.value))}
              className="pp-input w-28"
            >
              <option value={1}>1 jour</option>
              <option value={3}>3 jours</option>
              <option value={5}>5 jours</option>
              <option value={7}>7 jours</option>
            </select>
          </div>
          <button
            onClick={loadFixtures}
            disabled={loadingFixtures || !hasKey}
            className="w-full rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 py-2.5 text-sm font-bold text-black flex items-center justify-center gap-1.5"
          >
            {loadingFixtures ? <Loader2 size={16} className="animate-spin" /> : <Search size={16} />}
            {loadingFixtures ? 'Chargement…' : 'Charger les matchs'}
          </button>
        </div>
        {!hasKey && (
          <p className="mt-2 text-xs text-amber-400 flex items-center gap-1.5">
            <AlertTriangle size={13} /> Configurez d'abord votre clé API ci-dessus.
          </p>
        )}
        {fixtureError && (
          <p className="mt-2 text-xs text-red-400">{fixtureError}</p>
        )}
        {fixtures.length > 0 && (
          <p className="mt-2 text-xs text-gray-500">{fixtures.length} match(s) trouvé(s) — {filtered.length} affiché(s)</p>
        )}
      </Card>

      {/* Search bar */}
      {fixtures.length > 0 && (
        <div className="relative">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-600" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Rechercher une équipe, une ligue…"
            className="pp-input pl-9"
          />
        </div>
      )}

      {/* Publish mode + Auto-analyze */}
      {filtered.length > 0 && (
        <div className="space-y-2">
          <div className="flex items-center gap-2 rounded-xl bg-[#151A24] border border-white/[0.06] p-2">
            <Zap size={16} className="text-amber-400 ml-1" />
            <span className="text-xs text-gray-400 mr-1">Publier comme:</span>
            <button
              onClick={() => setPublishMode('free')}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${publishMode === 'free' ? 'bg-emerald-500 text-black' : 'bg-white/5 text-gray-400'}`}
            >
              Gratuit
            </button>
            <button
              onClick={() => setPublishMode('vip')}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${publishMode === 'vip' ? 'bg-amber-500 text-black' : 'bg-white/5 text-gray-400'}`}
            >
              VIP
            </button>
          </div>
          <button
            onClick={handleAutoAnalyze}
            disabled={autoAnalyze}
            className="w-full rounded-xl bg-gradient-to-r from-violet-500 to-blue-500 hover:from-violet-400 hover:to-blue-400 disabled:opacity-50 py-2.5 text-sm font-bold text-white flex items-center justify-center gap-2 pp-glow"
          >
            {autoAnalyze ? <Loader2 size={16} className="animate-spin" /> : <Zap size={16} />}
            {autoAnalyze ? analyzeProgress : 'Analyser tous les matchs (IA)'}
          </button>
          {analyzeProgress && !autoAnalyze && (
            <p className="text-xs text-emerald-400 text-center">{analyzeProgress}</p>
          )}
        </div>
      )}

      {/* Fixtures list */}
      <div className="space-y-2">
        {filtered.map((m) => {
          const published = publishedIds.includes(m.id);
          const pred = predictions[m.id];
          return (
            <Card key={m.id} className="py-2.5">
              <div className="flex items-center gap-3">
                <div className="flex-1 min-w-0">
                  <p className="text-[10px] text-gray-500 truncate">{m.league} — {m.country}</p>
                  <div className="flex items-center justify-between gap-2 mt-0.5">
                    <div className="flex items-center gap-1.5 min-w-0">
                      {m.homeLogo && <img src={m.homeLogo} alt="" className="h-5 w-5 object-contain flex-shrink-0" />}
                      <p className="text-sm font-semibold text-white truncate">{m.homeTeam}</p>
                    </div>
                    <span className="text-[10px] text-gray-600 flex-shrink-0">vs</span>
                    <div className="flex items-center gap-1.5 min-w-0 justify-end">
                      <p className="text-sm font-semibold text-white truncate text-right">{m.awayTeam}</p>
                      {m.awayLogo && <img src={m.awayLogo} alt="" className="h-5 w-5 object-contain flex-shrink-0" />}
                    </div>
                  </div>
                  <p className="text-[10px] text-gray-600 mt-0.5">
                    {new Date(m.date).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}
                    {m.status && m.status !== 'NS' && ` · ${m.status}`}
                  </p>
                </div>
              </div>
              {/* Prediction result */}
              {pred && (
                <div className="mt-2 rounded-lg bg-black/40 border border-emerald-500/15 p-2.5 pp-animate-in">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-bold text-emerald-300">{pred.recommendation}</p>
                    <span className={`text-[11px] font-bold ${confidenceColor(pred.confidence)}`}>{pred.confidence}%</span>
                  </div>
                  <div className="mt-1.5 flex flex-wrap gap-1">
                    {pred.over25 && <span className="rounded bg-amber-500/15 px-1.5 py-0.5 text-[9px] text-amber-300">+2.5 buts</span>}
                    {pred.btts && <span className="rounded bg-blue-500/15 px-1.5 py-0.5 text-[9px] text-blue-300">BTTS</span>}
                    <span className="rounded bg-white/5 px-1.5 py-0.5 text-[9px] text-gray-400">{pred.expectedGoals.toFixed(1)} buts attendus</span>
                  </div>
                </div>
              )}
              {/* Actions */}
              <div className="mt-2 flex gap-1.5">
                {!pred && !published && (
                  <button
                    onClick={() => handleAnalyze(m)}
                    disabled={analyzingId === m.id || autoAnalyze}
                    className="flex-1 rounded-lg bg-white/5 hover:bg-white/10 disabled:opacity-50 py-2 text-[11px] font-bold text-gray-300 flex items-center justify-center gap-1"
                  >
                    {analyzingId === m.id ? <Loader2 size={12} className="animate-spin" /> : <Zap size={12} />}
                    Analyser
                  </button>
                )}
                {published ? (
                  <span className="flex-1 flex items-center justify-center gap-1 text-[11px] font-semibold text-emerald-400 py-2">
                    <Check size={14} /> Publié
                  </span>
                ) : (
                  <button
                    onClick={() => publishMatch(m, publishMode === 'vip')}
                    disabled={publishingId === m.id}
                    className={`flex-1 rounded-lg py-2 text-[11px] font-bold flex items-center justify-center gap-1 disabled:opacity-50 ${
                      publishMode === 'vip'
                        ? 'bg-amber-500 hover:bg-amber-400 text-black'
                        : 'bg-emerald-500 hover:bg-emerald-400 text-black'
                    }`}
                  >
                    {publishingId === m.id ? <Loader2 size={12} className="animate-spin" /> : <Plus size={12} />}
                    Publier{pred ? ' avec pronostic' : ''}
                  </button>
                )}
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}

/* ---------------------------- Auto-Results ---------------------------- */
function AdminResults() {
  const [validating, setValidating] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; text: string; details?: string } | null>(null);
  const [resultsList, setResultsList] = useState<{ match: string; status: string }[]>([]);

  const validateNow = async () => {
    setValidating(true);
    setResult(null);
    setResultsList([]);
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
        const pending = data.pending || 0;
        if (validated > 0) {
          setResult({ ok: true, text: data.message, details: `${validated} pari(s) mis à jour sur ${pending} en attente.` });
          setResultsList(data.results || []);
        } else {
          setResult({ ok: true, text: data.message || 'Aucun pari à valider pour le moment.', details: `${pending} pari(s) en attente n\'ont pas encore de résultat disponible.` });
        }
      } else {
        setResult({ ok: false, text: data.error || 'Erreur lors de la validation.' });
      }
    } catch (err) {
      setResult({ ok: false, text: 'Erreur réseau: ' + (err instanceof Error ? err.message : String(err)) });
    }
    setValidating(false);
  };

  return (
    <div className="space-y-4">
      <Card className="border-emerald-500/20">
        <div className="flex items-center gap-2 mb-3">
          <div className="h-9 w-9 rounded-xl bg-emerald-500/15 flex items-center justify-center">
            <CheckCircle2 size={18} className="text-emerald-400" />
          </div>
          <div>
            <h3 className="font-bold text-white text-sm">Validation automatique des résultats</h3>
            <p className="text-[10px] text-gray-500">Compare les paris en attente avec les résultats réels via Football-Data.org</p>
          </div>
        </div>

        <div className="rounded-lg bg-black/30 border border-white/[0.04] p-3 space-y-2">
          <div className="flex items-start gap-2">
            <div className="h-5 w-5 rounded-full bg-emerald-500/15 flex items-center justify-center flex-shrink-0 mt-0.5">
              <span className="text-[10px] font-bold text-emerald-400">1</span>
            </div>
            <p className="text-xs text-gray-400">Récupère tous les paris avec le statut "en attente"</p>
          </div>
          <div className="flex items-start gap-2">
            <div className="h-5 w-5 rounded-full bg-emerald-500/15 flex items-center justify-center flex-shrink-0 mt-0.5">
              <span className="text-[10px] font-bold text-emerald-400">2</span>
            </div>
            <p className="text-xs text-gray-400">Cherche les matchs terminés des 7 derniers jours sur Football-Data.org</p>
          </div>
          <div className="flex items-start gap-2">
            <div className="h-5 w-5 rounded-full bg-emerald-500/15 flex items-center justify-center flex-shrink-0 mt-0.5">
              <span className="text-[10px] font-bold text-emerald-400">3</span>
            </div>
            <p className="text-xs text-gray-400">Met à jour le statut (gagné/perdu) et envoie une notification à chaque utilisateur</p>
          </div>
        </div>

        <button
          onClick={validateNow}
          disabled={validating}
          className="mt-3 w-full rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 py-3 text-sm font-bold text-black flex items-center justify-center gap-2 transition-all hover:scale-[1.01] active:scale-95"
        >
          {validating ? <Loader2 size={16} className="animate-spin" /> : <CheckCircle2 size={16} />}
          {validating ? 'Validation en cours…' : 'Valider les résultats maintenant'}
        </button>

        {result && (
          <div className={`mt-3 rounded-lg p-3 pp-animate-in ${result.ok ? 'bg-emerald-500/10 border border-emerald-500/20' : 'bg-red-500/10 border border-red-500/20'}`}>
            <p className={`text-sm font-bold ${result.ok ? 'text-emerald-300' : 'text-red-300'}`}>{result.text}</p>
            {result.details && <p className="text-xs text-gray-400 mt-1">{result.details}</p>}
          </div>
        )}
      </Card>

      {resultsList.length > 0 && (
        <div className="space-y-2">
          <h3 className="font-bold text-white text-sm">Résultats de la validation</h3>
          {resultsList.map((r, i) => (
            <Card key={i} className="py-2.5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs text-gray-300 truncate flex-1">{r.match}</p>
                <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${r.status === 'won' ? 'bg-emerald-500/15 text-emerald-400' : 'bg-red-500/15 text-red-400'}`}>
                  {r.status === 'won' ? 'Gagné' : 'Perdu'}
                </span>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
