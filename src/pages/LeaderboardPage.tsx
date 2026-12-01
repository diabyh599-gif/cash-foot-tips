import { useMemo } from 'react';
import { Trophy, TrendingUp, TrendingDown, Target, Medal, Crown } from 'lucide-react';
import { useLeaderboard, useSession } from '@/lib/hooks';
import { Card, SectionTitle } from '@/components/ui';

export default function LeaderboardPage() {
  const { entries, loading } = useLeaderboard();
  const { user } = useSession();

  const myRank = useMemo(() => {
    if (!user) return null;
    const idx = entries.findIndex((e) => e.id === user.id);
    return idx >= 0 ? idx + 1 : null;
  }, [entries, user]);

  if (loading) {
    return (
      <div className="space-y-3">
        <SectionTitle accent="gold">Classement</SectionTitle>
        {[1, 2, 3, 4].map((i) => <Card key={i} className="pp-shimmer"><div className="h-14" /></Card>)}
      </div>
    );
  }

  const top3 = entries.slice(0, 3);
  const rest = entries.slice(3);

  return (
    <div className="space-y-5 pp-animate-in">
      <SectionTitle accent="gold">Classement</SectionTitle>

      {/* Podium */}
      {top3.length > 0 && (
        <div className="grid grid-cols-3 gap-2 items-end">
          {top3[1] && <PodiumCard entry={top3[1]} rank={2} />}
          {top3[0] && <PodiumCard entry={top3[0]} rank={1} />}
          {top3[2] && <PodiumCard entry={top3[2]} rank={3} />}
        </div>
      )}

      {/* My rank badge */}
      {myRank && (
        <div className="flex items-center gap-2 rounded-xl bg-emerald-500/10 border border-emerald-500/20 px-3.5 py-2.5">
          <Medal size={16} className="text-emerald-400" />
          <span className="text-sm text-white font-semibold">Votre rang: #{myRank}</span>
          <span className="ml-auto text-xs text-gray-400">{entries.find((e) => e.id === user?.id)?.total_bets ?? 0} paris</span>
        </div>
      )}

      {/* Full ranking */}
      {entries.length === 0 ? (
        <Card className="text-center py-10">
          <Trophy size={32} className="text-gray-600 mx-auto mb-3" />
          <p className="text-sm font-bold text-white mb-1">Aucun parieur classé pour le moment</p>
          <p className="text-xs text-gray-500">Enregistrez vos paris dans "Mes Paris" pour apparaître au classement !</p>
        </Card>
      ) : (
        <div className="space-y-2">
          {rest.map((e, i) => (
            <RankRow key={e.id} entry={e} rank={i + 4} isMe={e.id === user?.id} />
          ))}
        </div>
      )}
    </div>
  );
}

function PodiumCard({ entry, rank }: { entry: typeof import('@/lib/supabase').LeaderboardEntry.prototype; rank: number }) {
  const heights = { 1: 'h-32', 2: 'h-24', 3: 'h-20' };
  const colors = {
    1: { bg: 'from-amber-400/20 to-amber-600/10', border: 'border-amber-500/30', icon: 'text-amber-400', medal: 'bg-amber-500' },
    2: { bg: 'from-gray-300/15 to-gray-500/10', border: 'border-gray-400/30', icon: 'text-gray-300', medal: 'bg-gray-400' },
    3: { bg: 'from-orange-400/15 to-orange-600/10', border: 'border-orange-500/30', icon: 'text-orange-400', medal: 'bg-orange-500' },
  };
  const c = colors[rank as 1 | 2 | 3];

  return (
    <div className={`flex flex-col items-center justify-end rounded-2xl border ${c.border} bg-gradient-to-b ${c.bg} ${heights[rank as 1 | 2 | 3]} pt-3 pb-2`}>
      <div className={`h-6 w-6 rounded-full ${c.medal} flex items-center justify-center text-xs font-extrabold text-black mb-1`}>
        {rank}
      </div>
      {entry.avatar_url ? (
        <img src={entry.avatar_url} alt="" className="h-8 w-8 rounded-full object-cover border border-white/10 mb-1" />
      ) : (
        <div className="h-8 w-8 rounded-full bg-white/10 flex items-center justify-center mb-1">
          <Crown size={14} className={c.icon} />
        </div>
      )}
      <p className="text-[10px] font-bold text-white truncate max-w-full text-center">{entry.display_name}</p>
      <p className={`text-[9px] font-semibold ${entry.profit >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
        {entry.profit >= 0 ? '+' : ''}{entry.profit.toLocaleString('fr-FR')} F
      </p>
      <p className="text-[8px] text-gray-500 mt-0.5">{entry.win_rate}% reussite</p>
    </div>
  );
}

function RankRow({ entry, rank, isMe }: { entry: typeof import('@/lib/supabase').LeaderboardEntry.prototype; rank: number; isMe: boolean }) {
  return (
    <Card className={`py-2.5 ${isMe ? 'border-emerald-500/30 bg-emerald-500/5' : ''}`}>
      <div className="flex items-center gap-3">
        <span className="text-sm font-bold text-gray-500 w-6 text-center">{rank}</span>
        {entry.avatar_url ? (
          <img src={entry.avatar_url} alt="" className="h-8 w-8 rounded-full object-cover" />
        ) : (
          <div className="h-8 w-8 rounded-full bg-white/10 flex items-center justify-center">
            <Crown size={13} className="text-gray-500" />
          </div>
        )}
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold text-white truncate">{entry.display_name}{isMe && ' (Vous)'}</p>
          <div className="flex items-center gap-2 mt-0.5">
            <span className="text-[10px] text-gray-500">{entry.total_bets} paris</span>
            <span className="text-[10px] text-emerald-400 flex items-center gap-0.5"><Target size={9} /> {entry.win_rate}%</span>
          </div>
        </div>
        <div className="text-right">
          <p className={`text-sm font-bold flex items-center gap-0.5 justify-end ${entry.profit >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
            {entry.profit >= 0 ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
            {entry.profit >= 0 ? '+' : ''}{entry.profit.toLocaleString('fr-FR')}
          </p>
          <p className="text-[10px] text-gray-500">ROI {entry.roi >= 0 ? '+' : ''}{entry.roi}%</p>
        </div>
      </div>
    </Card>
  );
}
