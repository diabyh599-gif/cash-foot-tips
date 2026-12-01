import { useEffect, useState } from 'react';
import { Ticket, Copy, ShieldCheck, Info, TrendingUp } from 'lucide-react';
import { supabase, Coupon } from '@/lib/supabase';
import { Card, SectionTitle, StatusBadge, CopyButton } from '@/components/ui';

export default function CouponsPage() {
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      const { data } = await supabase
        .from('coupons')
        .select('*')
        .order('sort_order', { ascending: true })
        .order('created_at', { ascending: false });
      setCoupons((data as Coupon[]) || []);
      setLoading(false);
    };
    load();
    const channel = supabase
      .channel('coupons-changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'coupons' }, load)
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, []);

  return (
    <div className="space-y-5 pp-animate-in">
      {/* Header */}
      <div className="relative rounded-2xl overflow-hidden border border-white/[0.06] bg-gradient-to-br from-[#131822] to-[#0F131B] p-4">
        <div className="absolute -right-6 -top-6 h-24 w-24 rounded-full bg-emerald-500/5 blur-2xl" />
        <div className="relative">
          <SectionTitle>Coupons combinés</SectionTitle>
          <p className="text-sm text-gray-400 flex items-center gap-1.5">
            <Info size={14} /> Tickets prêts à jouer avec code de réservation.
          </p>
        </div>
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1, 2].map((i) => <Card key={i} className="pp-shimmer"><div className="h-40" /></Card>)}
        </div>
      ) : coupons.length === 0 ? (
        <Card><p className="text-sm text-gray-500 text-center py-6">Aucun coupon disponible pour le moment.</p></Card>
      ) : (
        <div className="space-y-3">
          {coupons.map((c, i) => (
            <div key={c.id} className="pp-stagger" style={{ animationDelay: `${i * 0.08}s` }}>
              <Card className="relative overflow-hidden">
                {/* Ticket notch design */}
                <div className="absolute -left-6 top-1/2 -translate-y-1/2 h-12 w-12 rounded-full bg-[#080B12] border-r border-white/[0.06]" />
                <div className="absolute -right-6 top-1/2 -translate-y-1/2 h-12 w-12 rounded-full bg-[#080B12] border-l border-white/[0.06]" />

                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="h-10 w-10 rounded-xl bg-emerald-500/15 flex items-center justify-center border border-emerald-500/10">
                      <Ticket size={18} className="text-emerald-400" />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-white">{c.title || 'Coupon combiné'}</h3>
                      <p className="text-[11px] text-gray-500">{c.bookmaker}</p>
                    </div>
                  </div>
                  <StatusBadge status={c.status} />
                </div>

                {c.description && (
                  <p className="mt-3 text-sm text-gray-300 leading-relaxed">{c.description}</p>
                )}

                <div className="mt-3 grid grid-cols-3 gap-2">
                  <div className="rounded-lg bg-black/30 border border-white/[0.04] px-2.5 py-2 text-center">
                    <p className="text-[10px] uppercase text-gray-500 flex items-center justify-center gap-1"><TrendingUp size={10} /> Cote</p>
                    <p className="text-sm font-bold text-emerald-400">{Number(c.total_odds).toFixed(2)}</p>
                  </div>
                  <div className="rounded-lg bg-black/30 border border-white/[0.04] px-2.5 py-2 text-center">
                    <p className="text-[10px] uppercase text-gray-500 flex items-center justify-center gap-1"><ShieldCheck size={10} /> Confiance</p>
                    <p className="text-sm font-bold text-amber-400">{c.confidence}%</p>
                  </div>
                  <div className="rounded-lg bg-black/30 border border-white/[0.04] px-2.5 py-2 text-center">
                    <p className="text-[10px] uppercase text-gray-500">Bookmaker</p>
                    <p className="text-sm font-bold text-white">{c.bookmaker}</p>
                  </div>
                </div>

                <div className="mt-3 flex items-center gap-2 rounded-lg bg-black/40 border border-dashed border-white/15 px-3 py-2.5">
                  <Copy size={15} className="text-gray-500 flex-shrink-0" />
                  <span className="flex-1 font-mono text-sm text-white truncate">{c.booking_code}</span>
                  <CopyButton text={c.booking_code} label="Copier" />
                </div>
              </Card>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
