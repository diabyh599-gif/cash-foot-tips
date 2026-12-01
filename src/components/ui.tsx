import { useState } from 'react';
import { Copy, Check } from 'lucide-react';
import { copyToClipboard } from '@/lib/constants';

export function CopyButton({ text, label }: { text: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      onClick={async (e) => {
        e.stopPropagation();
        await copyToClipboard(text);
        setCopied(true);
        setTimeout(() => setCopied(false), 1500);
      }}
      className="inline-flex items-center gap-1.5 rounded-lg bg-white/10 hover:bg-white/20 px-2.5 py-1.5 text-xs font-medium text-white transition-all hover:scale-105 active:scale-95"
    >
      {copied ? <Check size={14} className="text-emerald-400" /> : <Copy size={14} />}
      {copied ? 'Copié !' : label ?? 'Copier'}
    </button>
  );
}

export function StatusBadge({ status }: { status: string }) {
  const map: Record<string, { label: string; cls: string }> = {
    pending: { label: 'En attente', cls: 'bg-gray-700/60 text-gray-300 border border-white/5' },
    live: { label: 'En cours', cls: 'bg-blue-600/25 text-blue-300 border border-blue-500/40 pp-pulse-glow' },
    won: { label: 'Gagné', cls: 'bg-emerald-600/25 text-emerald-300 border border-emerald-500/40' },
    lost: { label: 'Perdu', cls: 'bg-red-600/25 text-red-300 border border-red-500/40' },
  };
  const s = map[status] || map.pending;
  return <span className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${s.cls}`}>{s.label}</span>;
}

export function SectionTitle({ children, accent }: { children: React.ReactNode; accent?: 'emerald' | 'gold' }) {
  const bar = accent === 'gold' ? 'bg-amber-500' : accent === 'emerald' ? 'bg-emerald-500' : 'bg-white/40';
  const glow = accent === 'gold' ? 'shadow-[0_0_8px_rgba(245,158,11,0.4)]' : accent === 'emerald' ? 'shadow-[0_0_8px_rgba(16,185,129,0.4)]' : '';
  return (
    <div className="flex items-center gap-2.5 mb-3">
      <div className={`h-5 w-1 rounded-full ${bar} ${glow}`} />
      <h2 className="text-lg font-bold text-white tracking-tight">{children}</h2>
    </div>
  );
}

export function Card({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`rounded-2xl border border-white/[0.06] bg-[#131822] p-4 pp-card-hover ${className}`}>
      {children}
    </div>
  );
}
