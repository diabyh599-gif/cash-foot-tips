import { Trophy, TrendingUp, ShoppingBag, Ticket, Menu as MenuIcon, Lock, ClipboardList, Medal } from 'lucide-react';

export type TabKey = 'matchs' | 'mesparis' | 'montante' | 'boutique' | 'coupons' | 'classement' | 'menu';

export const TABS: { key: TabKey; label: string; icon: typeof Trophy }[] = [
  { key: 'matchs', label: 'Matchs', icon: Trophy },
  { key: 'mesparis', label: 'Mes Paris', icon: ClipboardList },
  { key: 'montante', label: 'Montante', icon: TrendingUp },
  { key: 'boutique', label: 'Boutique', icon: ShoppingBag },
  { key: 'coupons', label: 'Coupons', icon: Ticket },
  { key: 'classement', label: 'Top', icon: Medal },
  { key: 'menu', label: 'Menu', icon: MenuIcon },
];

export const ADMIN_PASSWORD = 'Diaby13@';
export const WHATSAPP_NUMBER = '2250719949973';
export const TELEGRAM_CHANNEL = 'https://t.me/piratepro27';

export function whatsappLink(passName: string): string {
  const msg = `Bonjour, je souhaite acheter le ${passName} pour obtenir mon code VIP sur Pro Prédiction`;
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(msg)}`;
}

export const PAYMENT_METHODS = ['Wave', 'Orange Money', 'MTN MoMo', 'Moov'];

export function copyToClipboard(text: string): Promise<void> {
  return navigator.clipboard.writeText(text);
}

export function LockIcon({ className = '' }: { className?: string }) {
  return <Lock className={className} size={16} />;
}

export const BOOKMAKERS = [
  { name: '1XBET', code: 'Pas encore disponible', color: 'from-emerald-600 to-emerald-800' },
  { name: 'MELBET', code: 'Pas encore disponible', color: 'from-amber-600 to-amber-800' },
];
