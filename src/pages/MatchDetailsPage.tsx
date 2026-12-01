import { useEffect, useState } from 'react';
import { ChevronLeft, TrendingUp, Loader2, Zap, Activity, Swords, Target } from 'lucide-react';
import { Card } from '@/components/ui';
import { Match } from '@/lib/supabase';

interface MatchDetailsData {
  homeTeam: string;
  awayTeam: string;
  homeForm: { played: number; wins: number; draws: number; losses: number; goalsFor: number; goalsAgainst: number; points: number };
  awayForm: { played: number; wins: number; draws: number; losses: number; goalsFor: number; goalsAgainst: number; points: number };
  homeRecent: { date: string; opponent: string; score: string; result: string; isHome: boolean; competition: string }[];
  awayRecent: { date: string; opponent: string; score: string; result: string; isHome: boolean; competition: string }[];
  h2h: { date: string; score: string; competition: string; homeTeam: string; awayTeam: string; homeWon: boolean }[];
  prediction: { recommendation: string; confidence: number; reasoning: string; expectedGoals: number; btts: boolean; over25: boolean };
}

const EDGE_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/api-football`;
const EDGE_HEADERS = {
  Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
  'Content-Type': 'application/json',
};

export default function MatchDetailsPage({ match, onBack }: { match: Match; onBack: () => void }) {
  const [data, setData] = useState<MatchDetailsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchDetails = async () => {
      setLoading(true);
      setError('');
      try {
        // Extract team IDs from logos or use names
        const params = new URLSearchParams({
          action: 'match-details',
          homeTeam: match.home_team,
          awayTeam: match.away_team,
          homeTeamId: '0',
          awayTeamId: '0',
        });

        // Try to find team IDs from the matches table if logos contain IDs
        // Since we don't have IDs stored, we'll search by team name via the API
        const resp = await fetch(`${EDGE_URL}?${params}`, { headers: EDGE_HEADERS });
        const json = await resp.json();

        if (resp.ok && json.homeForm) {
          setData(json);
        } else if (json.error) {
          setError(json.error);
        } else {
          setError('Données non disponibles pour ce match.');
        }
      } catch (err) {
        setError('Erreur réseau: ' + (err instanceof Error ? err.message : String(err)));
      }
      setLoading(false);
    };

    fetchDetails();
  }, [match]);

  return (
    <div className="space-y-4 pp-animate-in">
      {/* Header */}
      <button onClick={onBack} className="flex items-center gap-1.5 text-sm text-gray-400 hover:text-white transition-colors">
        <ChevronLeft size={18} /> Retour aux matchs
      </button>

      <Card className="text-center">
        <p className="text-[10px] text-gray-500 mb-2">{match.competition}</p>
        <div className="flex items-center justify-center gap-3">
          {match.home_logo && <img src={match.home_logo} alt="" className="h-10 w-10 object-contain" />}
          <span className="text-base font-bold text-white">{match.home_team}</span>
          <span className="text-xs text-gray-600">vs</span>
          <span className="text-base font-bold text-white">{match.away_team}</span>
          {match.away_logo && <img src={match.away_logo} alt="" className="h-10 w-10 object-contain" />}
        </div>
        <p className="text-[10px] text-gray-500 mt-2">
          {new Date(match.match_time).toLocaleString('fr-FR', { dateStyle: 'medium', timeStyle: 'short' })}
        </p>
      </Card>

      {loading && (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => <Card key={i} className="pp-shimmer"><div className="h-20" /></Card>)}
        </div>
      )}

      {error && (
        <Card className="border-amber-500/20 bg-amber-950/10">
          <p className="text-sm text-amber-300 text-center">{error}</p>
          <p className="text-xs text-gray-500 text-center mt-1">Les statistiques détaillées nécessitent que les équipes soient identifiées via l'API Football.</p>
        </Card>
      )}

      {data && !loading && (
        <>
          {/* Prediction summary */}
          {data.prediction && (
            <Card className="border-emerald-500/20 bg-emerald-950/5">
              <div className="flex items-center gap-2 mb-2">
                <Zap size={16} className="text-emerald-400" />
                <span className="text-xs font-bold text-white">Pronostic IA</span>
                <span className={`ml-auto text-xs font-bold ${data.prediction.confidence >= 70 ? 'text-emerald-400' : data.prediction.confidence >= 50 ? 'text-amber-400' : 'text-gray-400'}`}>
                  {data.prediction.confidence}% confiance
                </span>
              </div>
              <p className="text-sm font-bold text-emerald-300">{data.prediction.recommendation}</p>
              <div className="mt-2 flex flex-wrap gap-1">
                {data.prediction.over25 && <span className="rounded bg-amber-500/15 px-2 py-0.5 text-[10px] text-amber-300">+2.5 buts</span>}
                {data.prediction.btts && <span className="rounded bg-blue-500/15 px-2 py-0.5 text-[10px] text-blue-300">BTTS</span>}
                <span className="rounded bg-white/5 px-2 py-0.5 text-[10px] text-gray-400">{data.prediction.expectedGoals.toFixed(1)} buts attendus</span>
              </div>
            </Card>
          )}

          {/* Form comparison */}
          <div>
            <div className="flex items-center gap-2 mb-2">
              <Activity size={15} className="text-emerald-400" />
              <h3 className="text-sm font-bold text-white">Forme récente</h3>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <FormCard teamName={data.homeTeam} form={data.homeForm} />
              <FormCard teamName={data.awayTeam} form={data.awayForm} />
            </div>
          </div>

          {/* Recent matches */}
          {data.homeRecent.length > 0 && (
            <div>
              <div className="flex items-center gap-2 mb-2">
                <TrendingUp size={15} className="text-sky-400" />
                <h3 className="text-sm font-bold text-white">Derniers matchs — {data.homeTeam}</h3>
              </div>
              <div className="space-y-1.5">
                {data.homeRecent.map((m, i) => <RecentMatchRow key={i} match={m} />)}
              </div>
            </div>
          )}

          {data.awayRecent.length > 0 && (
            <div>
              <div className="flex items-center gap-2 mb-2">
                <TrendingUp size={15} className="text-sky-400" />
                <h3 className="text-sm font-bold text-white">Derniers matchs — {data.awayTeam}</h3>
              </div>
              <div className="space-y-1.5">
                {data.awayRecent.map((m, i) => <RecentMatchRow key={i} match={m} />)}
              </div>
            </div>
          )}

          {/* Head to head */}
          {data.h2h.length > 0 && (
            <div>
              <div className="flex items-center gap-2 mb-2">
                <Swords size={15} className="text-amber-400" />
                <h3 className="text-sm font-bold text-white">Confrontations directes</h3>
              </div>
              <div className="space-y-1.5">
                {data.h2h.map((m, i) => (
                  <Card key={i} className="py-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] text-gray-500">{new Date(m.date).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' })}</span>
                      <span className="text-xs font-bold text-white">{m.score}</span>
                      <span className="text-[10px] text-gray-500 truncate ml-2">{m.competition}</span>
                    </div>
                  </Card>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}

function FormCard({ teamName, form }: { teamName: string; form: { played: number; wins: number; draws: number; losses: number; goalsFor: number; goalsAgainst: number; points: number } }) {
  const ppg = form.played > 0 ? (form.points / form.played).toFixed(2) : '0.00';
  const resultColor = (r: string) => r === 'V' ? 'bg-emerald-500' : r === 'N' ? 'bg-gray-500' : 'bg-red-500';

  return (
    <Card className="py-3">
      <p className="text-xs font-bold text-white truncate mb-2">{teamName}</p>
      <div className="flex gap-1 mb-2">
        {Array.from({ length: form.played }).map((_, i) => {
          const r = i < form.wins ? 'V' : i < form.wins + form.draws ? 'N' : 'D';
          return <span key={i} className={`h-5 w-5 rounded text-[10px] font-bold text-white flex items-center justify-center ${resultColor(r)}`}>{r}</span>;
        })}
        {form.played === 0 && <span className="text-[10px] text-gray-600">Aucun match</span>}
      </div>
      <div className="grid grid-cols-2 gap-1 text-[10px]">
        <div><span className="text-gray-500">MJ</span> <span className="text-white font-semibold">{form.played}</span></div>
        <div><span className="text-gray-500">PPG</span> <span className="text-white font-semibold">{ppg}</span></div>
        <div><span className="text-gray-500">BP</span> <span className="text-white font-semibold">{form.goalsFor}</span></div>
        <div><span className="text-gray-500">BC</span> <span className="text-white font-semibold">{form.goalsAgainst}</span></div>
      </div>
    </Card>
  );
}

function RecentMatchRow({ match }: { match: { date: string; opponent: string; score: string; result: string; isHome: boolean; competition: string } }) {
  const resultColor = match.result === 'V' ? 'text-emerald-400 bg-emerald-500/15' : match.result === 'N' ? 'text-gray-400 bg-gray-500/15' : 'text-red-400 bg-red-500/15';
  return (
    <Card className="py-2">
      <div className="flex items-center gap-2">
        <span className={`h-5 w-5 rounded text-[10px] font-bold flex items-center justify-center flex-shrink-0 ${resultColor}`}>{match.result}</span>
        <div className="flex-1 min-w-0">
          <p className="text-xs text-white truncate">{match.opponent} <span className="text-gray-500">({match.isHome ? 'D' : 'E'})</span></p>
          <p className="text-[9px] text-gray-600">{match.competition} · {new Date(match.date).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short' })}</p>
        </div>
        <span className="text-xs font-bold text-gray-300">{match.score}</span>
      </div>
    </Card>
  );
}
