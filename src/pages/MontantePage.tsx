import { useEffect, useState } from 'react';
import { TrendingUp, Target, Flag, Check, X, Zap, ChevronRight } from 'lucide-react';
import { supabase, MontanteConfig, MontanteStep } from '@/lib/supabase';
import { Card, SectionTitle, StatusBadge } from '@/components/ui';

export default function MontantePage() {
  const [config, setConfig] = useState<MontanteConfig | null>(null);
  const [steps, setSteps] = useState<MontanteStep[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      const [{ data: cfg }, { data: stp }] = await Promise.all([
        supabase.from('montante_config').select('*').maybeSingle(),
        supabase.from('montante_steps').select('*').order('step_number', { ascending: true }),
      ]);
      setConfig(cfg as MontanteConfig | null);
      setSteps((stp as MontanteStep[]) || []);
      setLoading(false);
    };
    load();
    const channel = supabase
      .channel('montante-changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'montante_config' }, load)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'montante_steps' }, load)
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, []);

  if (loading) {
    return (
      <div className="space-y-3 pp-animate-in">
        {[1, 2, 3].map((i) => <Card key={i} className="pp-shimmer"><div className="h-32" /></Card>)}
      </div>
    );
  }
  if (!config) return <p className="text-sm text-gray-500">Configuration indisponible.</p>;

  const progress = Math.round(((config.current_step - 1) / config.total_steps) * 100);
  const currentCapital = Math.round(Number(config.starting_capital) * Math.pow(Number(config.today_odds), config.current_step - 1));
  const potentialGain = Math.round(currentCapital * Number(config.today_odds));

  return (
    <div className="space-y-5 pp-animate-in">
      {/* Hero card */}
      <div className="relative rounded-2xl overflow-hidden border border-emerald-500/20 bg-gradient-to-br from-emerald-900/30 via-[#131822] to-[#131822] p-4 pp-glow-emerald">
        <div className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-emerald-500/10 blur-3xl" />
        <div className="relative">
          <div className="flex items-center gap-2 mb-4">
            <div className="h-10 w-10 rounded-xl bg-emerald-500/20 flex items-center justify-center">
              <TrendingUp className="text-emerald-400" size={20} />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-white tracking-tight">Défi Montante</h2>
              <p className="text-[11px] text-emerald-400/70">Transformez un petit capital en gros gain</p>
            </div>
          </div>

          <div className="flex items-end justify-between">
            <div>
              <p className="text-xs text-gray-400">Capital de départ</p>
              <p className="text-2xl font-extrabold text-white">{Number(config.starting_capital).toLocaleString('fr-FR')} <span className="text-sm text-gray-500 font-medium">FCFA</span></p>
            </div>
            <div className="text-right">
              <p className="text-xs text-gray-400 flex items-center gap-1 justify-end"><Target size={12} /> Objectif</p>
              <p className="text-xl font-bold pp-gradient-gold">{Number(config.target_capital).toLocaleString('fr-FR')}</p>
            </div>
          </div>

          <div className="mt-4">
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span className="text-gray-400">Palier {config.current_step} / {config.total_steps}</span>
              <span className="text-emerald-400 font-semibold">{progress}%</span>
            </div>
            <div className="h-2.5 rounded-full bg-black/40 overflow-hidden">
              <div className="h-full bg-gradient-to-r from-emerald-500 to-emerald-400 rounded-full transition-all duration-700 relative overflow-hidden">
                <div className="absolute inset-0 pp-shimmer" />
              </div>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-2">
            <div className="rounded-xl bg-black/30 border border-white/[0.04] p-3">
              <p className="text-[10px] uppercase text-gray-500">Capital actuel</p>
              <p className="text-lg font-bold text-white">{currentCapital.toLocaleString('fr-FR')} <span className="text-xs text-gray-500 font-medium">F</span></p>
            </div>
            <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/15 p-3">
              <p className="text-[10px] uppercase text-emerald-400/70 flex items-center gap-1"><Zap size={9} /> Gain potentiel</p>
              <p className="text-lg font-bold text-emerald-300">{potentialGain.toLocaleString('fr-FR')} <span className="text-xs text-emerald-500/70 font-medium">F</span></p>
            </div>
          </div>
        </div>
      </div>

      {/* Steps tracker */}
      <div>
        <SectionTitle>Progression</SectionTitle>
        <div className="flex items-center gap-2 overflow-x-auto pp-scroll-hide pb-2">
          {Array.from({ length: config.total_steps }, (_, i) => {
            const step = steps.find((s) => s.step_number === i + 1);
            const done = step?.status === 'won';
            const lost = step?.status === 'lost';
            const current = i + 1 === config.current_step;
            return (
              <div
                key={i}
                className={`flex flex-col items-center flex-shrink-0 gap-1`}
              >
                <div className={`h-12 w-12 rounded-full flex items-center justify-center text-sm font-bold border-2 transition-all ${
                  done ? 'bg-emerald-500 border-emerald-500 text-black pp-glow-emerald' :
                  lost ? 'bg-red-500/20 border-red-500/40 text-red-400' :
                  current ? 'bg-amber-500/20 border-amber-500 text-amber-400 pp-glow-gold scale-110' :
                  'bg-black/30 border-white/10 text-gray-600'
                }`}>
                  {done ? <Check size={18} /> : lost ? <X size={18} /> : i + 1}
                </div>
                {current && <span className="text-[9px] text-amber-400 font-semibold whitespace-nowrap">En cours</span>}
              </div>
            );
          })}
          <ChevronRight size={20} className="text-gray-700 flex-shrink-0" />
        </div>
      </div>

      {/* Today's ticket */}
      <Card className="border-emerald-500/20 relative overflow-hidden">
        <div className="absolute -right-8 -top-8 h-24 w-24 rounded-full bg-emerald-500/5 blur-2xl" />
        <div className="relative">
          <div className="flex items-center gap-2 mb-2">
            <Flag className="text-emerald-400" size={18} />
            <h3 className="font-bold text-white">Ticket du jour — Palier {config.current_step}</h3>
          </div>
          <div className="rounded-xl bg-black/30 border border-white/[0.04] p-3.5">
            <p className="text-sm text-gray-300">{config.today_prediction || 'Aucun pronostic publié pour ce palier.'}</p>
            <div className="mt-3 flex items-center justify-between">
              <span className="text-xs text-gray-500">Cote sécurisée</span>
              <span className="rounded-lg bg-emerald-500/15 text-emerald-300 px-3 py-1 text-sm font-bold border border-emerald-500/20">
                {Number(config.today_odds).toFixed(2)}
              </span>
            </div>
          </div>
        </div>
      </Card>

      {/* History */}
      {steps.length > 0 && (
        <div>
          <SectionTitle>Historique des paliers</SectionTitle>
          <div className="space-y-2">
            {steps.map((s, i) => (
              <div key={s.id} className="pp-stagger" style={{ animationDelay: `${i * 0.04}s` }}>
                <Card className="py-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-semibold text-white">Palier {s.step_number}</p>
                      <p className="text-xs text-gray-500 mt-0.5">{s.prediction}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-gray-400 font-mono">{Number(s.odds).toFixed(2)}</span>
                      <StatusBadge status={s.status} />
                    </div>
                  </div>
                </Card>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
