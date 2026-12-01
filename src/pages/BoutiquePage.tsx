import { Crown, Star, Check, MessageCircle, Wallet, Shield } from 'lucide-react';
import { whatsappLink, PAYMENT_METHODS } from '@/lib/constants';
import { Card, SectionTitle } from '@/components/ui';

interface Plan {
  id: string;
  name: string;
  duration: string;
  price: number;
  popular?: boolean;
  perks: string[];
}

const PLANS: Plan[] = [
  {
    id: 'day',
    name: 'Pass Journée',
    duration: '24 heures',
    price: 2000,
    perks: ['Tous les pronostics VIP du jour', 'Accès aux coupons combinés', 'Code à usage unique'],
  },
  {
    id: 'week',
    name: 'Pass Semaine',
    duration: '7 jours',
    price: 10000,
    popular: true,
    perks: ['7 jours de pronostics VIP', 'Accès montante', 'Coupons prioritaires', 'Support WhatsApp'],
  },
  {
    id: 'month',
    name: 'Pass Mois',
    duration: '30 jours',
    price: 25000,
    perks: ['30 jours de pronostics VIP', 'Accès complet montante', 'Tous les coupons', 'Support prioritaire'],
  },
];

export default function BoutiquePage() {
  return (
    <div className="space-y-5 pp-animate-in">
      {/* Hero header */}
      <div className="relative rounded-2xl overflow-hidden border border-amber-500/20 bg-gradient-to-br from-amber-900/20 via-[#131822] to-[#131822] p-5">
        <div className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-amber-500/10 blur-3xl" />
        <div className="relative">
          <div className="flex items-center gap-2 mb-2">
            <Crown className="text-amber-400" size={22} />
            <h2 className="text-lg font-extrabold text-white tracking-tight">Accès VIP</h2>
          </div>
          <p className="text-sm text-gray-400">
            Débloquez tous les pronostics VIP, coupons combinés et la montante. Choisissez votre formule et contactez-nous via WhatsApp.
          </p>
        </div>
      </div>

      <div className="space-y-4">
        {PLANS.map((plan, i) => (
          <div key={plan.id} className="pp-stagger" style={{ animationDelay: `${i * 0.08}s` }}>
            <Card
              className={`relative overflow-hidden pp-card-hover ${plan.popular ? 'border-amber-500/40 pp-glow-gold' : ''}`}
            >
              {plan.popular && (
                <div className="absolute right-0 top-0 rounded-bl-xl bg-gradient-to-r from-amber-500 to-amber-400 px-3 py-1 text-[10px] font-bold uppercase tracking-wide text-black flex items-center gap-1">
                  <Star size={11} /> Populaire
                </div>
              )}
              {plan.popular && (
                <div className="absolute -right-8 -bottom-8 h-24 w-24 rounded-full bg-amber-500/10 blur-2xl" />
              )}
              <div className="relative">
                <div className="flex items-start justify-between pr-16">
                  <div>
                    <div className="flex items-center gap-2">
                      <Crown size={18} className={plan.popular ? 'text-amber-400' : 'text-emerald-400'} />
                      <h3 className="text-lg font-bold text-white">{plan.name}</h3>
                    </div>
                    <p className="text-xs text-gray-500 mt-0.5">Valable {plan.duration}</p>
                  </div>
                </div>

                <div className="mt-3 flex items-baseline gap-1.5">
                  <span className="text-3xl font-extrabold text-white">
                    {plan.price.toLocaleString('fr-FR')}
                  </span>
                  <span className="text-sm text-gray-500">FCFA</span>
                </div>

                <ul className="mt-3 space-y-2">
                  {plan.perks.map((p) => (
                    <li key={p} className="flex items-center gap-2 text-sm text-gray-300">
                      <div className={`h-4 w-4 rounded-full flex items-center justify-center flex-shrink-0 ${plan.popular ? 'bg-amber-500/20' : 'bg-emerald-500/20'}`}>
                        <Check size={10} className={plan.popular ? 'text-amber-400' : 'text-emerald-400'} />
                      </div>
                      {p}
                    </li>
                  ))}
                </ul>

                <a
                  href={whatsappLink(plan.name)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`mt-4 flex w-full items-center justify-center gap-2 rounded-xl py-3 text-sm font-bold transition-all hover:scale-[1.02] active:scale-95 ${
                    plan.popular
                      ? 'bg-amber-500 hover:bg-amber-400 text-black pp-glow-gold'
                      : 'bg-emerald-500 hover:bg-emerald-400 text-black'
                  }`}
                >
                  <MessageCircle size={17} /> Commander via WhatsApp
                </a>
              </div>
            </Card>
          </div>
        ))}
      </div>

      {/* Payment methods */}
      <Card>
        <div className="flex items-center gap-2 mb-3">
          <Wallet size={18} className="text-emerald-400" />
          <h3 className="font-semibold text-white">Moyens de paiement acceptés</h3>
        </div>
        <div className="grid grid-cols-2 gap-2">
          {PAYMENT_METHODS.map((m) => (
            <div key={m} className="rounded-lg bg-black/30 border border-white/[0.04] px-3 py-2.5 text-sm text-gray-300 text-center font-medium">
              {m}
            </div>
          ))}
        </div>
        <div className="mt-3 flex items-center gap-2 text-[11px] text-gray-500">
          <Shield size={12} className="text-emerald-400/60" /> Paiement sécurisé — Code livré après confirmation
        </div>
      </Card>
    </div>
  );
}
