import { Crown, User, Send, MessageCircle, ShieldAlert, Clock, CheckCircle2, LogOut, LogIn } from 'lucide-react';
import { TELEGRAM_CHANNEL, WHATSAPP_NUMBER } from '@/lib/constants';
import { getStoredActiveCode, getRemainingTime } from '@/lib/vip';
import { useSession } from '@/lib/hooks';
import { Card, SectionTitle } from '@/components/ui';
import { useState, useEffect } from 'react';

export default function MenuPage({ onGoBoutique, onGoAdmin }: { onGoBoutique: () => void; onGoAdmin: () => void }) {
  const [active, setActive] = useState(getStoredActiveCode());
  const { user, signInWithGoogle, signOut } = useSession();

  useEffect(() => {
    const listener = () => setActive(getStoredActiveCode());
    window.addEventListener('pp-vip-changed', listener);
    return () => window.removeEventListener('pp-vip-changed', listener);
  }, []);

  const handleGoogleSignIn = async () => {
    await signInWithGoogle();
  };

  const handleSignOut = async () => {
    await signOut();
  };

  const userAvatar = user?.user_metadata?.avatar_url as string | undefined;
  const userName = (user?.user_metadata?.full_name as string) || (user?.user_metadata?.name as string) || user?.email || 'Utilisateur';

  return (
    <div className="space-y-5 pp-animate-in">
      <SectionTitle>Menu</SectionTitle>

      {/* Auth / User status */}
      <Card className={user ? 'border-emerald-500/20' : ''}>
        {user ? (
          <div>
            <div className="flex items-center gap-3">
              {userAvatar ? (
                <img src={userAvatar} alt="" className="h-12 w-12 rounded-full object-cover border-2 border-emerald-500/30" />
              ) : (
                <div className="h-12 w-12 rounded-full bg-emerald-500/20 flex items-center justify-center">
                  <Crown className="text-emerald-400" size={22} />
                </div>
              )}
              <div className="flex-1 min-w-0">
                <p className="font-bold text-white truncate">{userName}</p>
                {user.email && <p className="text-xs text-gray-500 truncate">{user.email}</p>}
              </div>
            </div>
            <button
              onClick={handleSignOut}
              className="mt-3 w-full flex items-center justify-center gap-2 rounded-xl bg-white/5 hover:bg-white/10 py-2.5 text-sm font-medium text-gray-300 transition-colors"
            >
              <LogOut size={15} /> Se déconnecter
            </button>
          </div>
        ) : (
          <div>
            <div className="flex items-center gap-3">
              <div className="h-12 w-12 rounded-xl bg-white/5 flex items-center justify-center">
                <User className="text-gray-500" size={24} />
              </div>
              <div className="flex-1">
                <p className="font-bold text-white">Visiteur</p>
                <p className="text-xs text-gray-500 mt-0.5">Connectez-vous pour synchroniser votre compte</p>
              </div>
            </div>
            <button
              onClick={handleGoogleSignIn}
              className="mt-3 w-full flex items-center justify-center gap-2.5 rounded-xl bg-white hover:bg-gray-100 py-2.5 text-sm font-bold text-gray-800 transition-all hover:scale-[1.01] active:scale-95"
            >
              <GoogleIcon /> Se connecter avec Google
            </button>
          </div>
        )}
      </Card>

      {/* VIP status */}
      <Card className={active ? 'border-emerald-500/30' : ''}>
        <div className="flex items-center gap-3">
          <div className={`h-12 w-12 rounded-xl flex items-center justify-center ${active ? 'bg-emerald-500/20' : 'bg-white/5'}`}>
            {active ? <Crown className="text-emerald-400" size={24} /> : <User className="text-gray-500" size={24} />}
          </div>
          <div className="flex-1">
            <p className="font-bold text-white">
              {active ? 'Membre VIP actif' : 'Accès VIP requis'}
            </p>
            {active ? (
              <p className="text-xs text-gray-400 flex items-center gap-1.5 mt-0.5">
                <Clock size={12} className="text-emerald-400" /> {getRemainingTime()}
              </p>
            ) : (
              <p className="text-xs text-gray-500 mt-0.5">Aucun accès VIP actif</p>
            )}
          </div>
        </div>
        {!active && (
          <button
            onClick={onGoBoutique}
            className="mt-3 w-full rounded-xl bg-amber-500 hover:bg-amber-400 py-2.5 text-sm font-bold text-black transition-colors"
          >
            Obtenir un code VIP
          </button>
        )}
        {active && (
          <div className="mt-3 flex items-center gap-1.5 text-xs text-emerald-400">
            <CheckCircle2 size={14} /> Accès débloqué sur cet appareil
          </div>
        )}
      </Card>

      {/* Networks & support */}
      <div>
        <SectionTitle>Réseaux & Support</SectionTitle>
        <div className="space-y-2.5">
          <a
            href={TELEGRAM_CHANNEL}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-3 rounded-2xl border border-white/[0.06] bg-[#151A24] p-4 hover:border-sky-500/30 transition-colors"
          >
            <div className="h-10 w-10 rounded-xl bg-sky-500/15 flex items-center justify-center">
              <Send className="text-sky-400" size={20} />
            </div>
            <div className="flex-1">
              <p className="text-sm font-semibold text-white">Canal Telegram gratuit</p>
              <p className="text-xs text-gray-500">Pronostics gratuits et analyses</p>
            </div>
          </a>

          <a
            href={`https://wa.me/${WHATSAPP_NUMBER}`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-3 rounded-2xl border border-white/[0.06] bg-[#151A24] p-4 hover:border-emerald-500/30 transition-colors"
          >
            <div className="h-10 w-10 rounded-xl bg-emerald-500/15 flex items-center justify-center">
              <MessageCircle className="text-emerald-400" size={20} />
            </div>
            <div className="flex-1">
              <p className="text-sm font-semibold text-white">Support WhatsApp</p>
              <p className="text-xs text-gray-500">+225 07 19 94 99 73</p>
            </div>
          </a>
        </div>
      </div>

      {/* Legal / responsible gambling */}
      <Card className="border-red-500/20 bg-red-950/10">
        <div className="flex items-start gap-2.5">
          <ShieldAlert className="text-red-400 flex-shrink-0 mt-0.5" size={20} />
          <div>
            <h3 className="font-bold text-white text-sm">Jeu Responsable — 18+</h3>
            <p className="mt-1.5 text-xs text-gray-400 leading-relaxed">
              Les paris sportifs comportent des risques. Aucun gain n'est garanti.
              L'abonnement donne accès à des analyses sportives et non à une promesse de résultat.
              Ne misez que ce que vous pouvez vous permettre de perdre.
            </p>
          </div>
        </div>
      </Card>

      {/* Hidden admin trigger */}
      <button
        onClick={onGoAdmin}
        className="block mx-auto text-[10px] text-gray-700 hover:text-gray-500 transition-colors"
      >
        •
      </button>
    </div>
  );
}

function GoogleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
      <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
      <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
      <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
      <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
    </svg>
  );
}
