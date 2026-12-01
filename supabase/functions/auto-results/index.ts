import { createClient } from "npm:@supabase/supabase-js@2.57.4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers":
    "Content-Type, Authorization, X-Client-Info, Apikey",
};

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

const adminSupabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
  auth: { persistSession: false },
});

const SETTING_KEY = "football_data_key";
const API_BASE = "https://api.football-data.org/v4";

async function getApiKey(): Promise<string | null> {
  const { data, error } = await adminSupabase
    .from("app_settings")
    .select("value")
    .eq("key", SETTING_KEY)
    .maybeSingle();
  if (error || !data) return null;
  return data.value;
}

async function fdFetch(path: string, apiKey: string): Promise<any> {
  const resp = await fetch(`${API_BASE}${path}`, {
    headers: { "X-Auth-Token": apiKey },
  });
  if (!resp.ok) {
    const errText = await resp.text();
    let msg = `Football-Data.org erreur HTTP ${resp.status}`;
    if (resp.status === 401 || resp.status === 403) {
      msg = `Clé API invalide ou expirée (HTTP ${resp.status}).`;
    } else if (resp.status === 429) {
      msg = "Limite de requêtes atteinte. Patientez un instant.";
    }
    throw { status: resp.status, message: msg, raw: errText.slice(0, 500) };
  }
  return resp.json();
}

interface FdFinishedMatch {
  id: number;
  utcDate: string;
  status: string;
  homeTeam: { id: number; name: string };
  awayTeam: { id: number; name: string };
  score: { fullTime: { home: number | null; away: number | null } };
  competition: { name: string };
}

interface UserBetRow {
  id: string;
  user_id: string;
  match_label: string;
  competition: string;
  prediction: string;
  odds: number;
  stake: number;
  status: string;
  potential_winnings: number;
  created_at: string;
}

function normalize(str: string): string {
  return str.toLowerCase().trim().replace(/\s+/g, " ");
}

function extractTeams(label: string): { home: string; away: string } | null {
  const parts = label.split(/\s+vs?\s+|\s*-\s+/i);
  if (parts.length >= 2) {
    return { home: normalize(parts[0]), away: normalize(parts[1]) };
  }
  return null;
}

function teamsMatch(betTeams: { home: string; away: string }, fdHome: string, fdAway: string): boolean {
  const fdH = normalize(fdHome);
  const fdA = normalize(fdAway);
  const homeMatch = betTeams.home.includes(fdH) || fdH.includes(betTeams.home) ||
    betTeams.home.slice(0, 4) === fdH.slice(0, 4);
  const awayMatch = betTeams.away.includes(fdA) || fdA.includes(betTeams.away) ||
    betTeams.away.slice(0, 4) === fdA.slice(0, 4);
  return homeMatch && awayMatch;
}

function determineBetResult(bet: UserBetRow, homeScore: number, awayScore: number): 'won' | 'lost' {
  const pred = normalize(bet.prediction);
  const homeWin = homeScore > awayScore;
  const draw = homeScore === awayScore;
  const awayWin = awayScore > homeScore;
  const totalGoals = homeScore + awayScore;
  const btts = homeScore > 0 && awayScore > 0;

  // 1X2 markets
  if (pred.includes('victoire domicile') || pred.includes('victoire dom') || /\b1\b/.test(pred) && !pred.includes('1 &') && !pred.includes('1x')) {
    return homeWin ? 'won' : 'lost';
  }
  if (pred.includes('victoire ext') || pred.includes('victoire vis') || /\b2\b/.test(pred) && !pred.includes('2 &')) {
    return awayWin ? 'won' : 'lost';
  }
  if (pred.includes('match nul') || pred.includes(' nul') || /\bx\b/i.test(pred)) {
    return draw ? 'won' : 'lost';
  }

  // Double chance
  if (pred.includes('1x') || pred.includes('double chance 1x')) {
    return homeWin || draw ? 'won' : 'lost';
  }
  if (pred.includes('x2') || pred.includes('double chance x2')) {
    return awayWin || draw ? 'won' : 'lost';
  }
  if (pred.includes('12') || pred.includes('double chance 12')) {
    return !draw ? 'won' : 'lost';
  }

  // BTTS
  if (pred.includes('btts') || pred.includes('les deux marquent')) {
    if (pred.includes('pas') || pred.includes('non')) {
      return !btts ? 'won' : 'lost';
    }
    return btts ? 'won' : 'lost';
  }

  // Over/Under
  if (pred.includes('plus de 2.5') || pred.includes('over 2.5') || pred.includes('+2.5')) {
    return totalGoals > 2 ? 'won' : 'lost';
  }
  if (pred.includes('moins de 2.5') || pred.includes('under 2.5') || pred.includes('-2.5')) {
    return totalGoals < 3 ? 'won' : 'lost';
  }
  if (pred.includes('plus de 1.5') || pred.includes('over 1.5') || pred.includes('+1.5')) {
    return totalGoals > 1 ? 'won' : 'lost';
  }
  if (pred.includes('plus de 3.5') || pred.includes('over 3.5') || pred.includes('+3.5')) {
    return totalGoals > 3 ? 'won' : 'lost';
  }

  // Combined: "1 & BTTS", "2 & Plus de 2.5 buts", etc.
  if (pred.includes('1 &') || pred.includes('1&')) {
    if (!homeWin) return 'lost';
    if (pred.includes('btts') && !btts) return 'lost';
    if (pred.includes('2.5') && totalGoals <= 2) return 'lost';
    return 'won';
  }
  if (pred.includes('2 &') || pred.includes('2&')) {
    if (!awayWin) return 'lost';
    if (pred.includes('btts') && !btts) return 'lost';
    if (pred.includes('2.5') && totalGoals <= 2) return 'lost';
    return 'won';
  }

  // Default: can't determine, keep pending
  return 'lost';
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const apiKey = await getApiKey();
    if (!apiKey) {
      return new Response(
        JSON.stringify({ error: "Aucune clé API Football-Data.org configurée." }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Fetch all pending bets (across all users)
    const { data: pendingBets, error: betsError } = await adminSupabase
      .from("user_bets")
      .select("*")
      .eq("status", "pending");

    if (betsError) {
      return new Response(
        JSON.stringify({ error: "Erreur lors de la récupération des paris." }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    if (!pendingBets || pendingBets.length === 0) {
      return new Response(
        JSON.stringify({ success: true, message: "Aucun pari en attente à valider.", validated: 0 }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Determine date range from bet creation dates (up to 7 days back)
    const now = new Date();
    const dates: string[] = [];
    for (let i = 0; i <= 7; i++) {
      const d = new Date(now);
      d.setUTCDate(d.getUTCDate() - i);
      dates.push(d.toISOString().slice(0, 10));
    }

    // Fetch finished matches for each date
    const finishedMatches: FdFinishedMatch[] = [];
    const seenIds = new Set<number>();

    for (const date of dates) {
      try {
        const data = await fdFetch(`/matches?date=${date}`, apiKey);
        const matches = (data.matches || []) as FdFinishedMatch[];
        for (const m of matches) {
          if (m.status === "FINISHED" && !seenIds.has(m.id)) {
            seenIds.add(m.id);
            finishedMatches.push(m);
          }
        }
      } catch (err: any) {
        if (err?.status === 429) {
          if (finishedMatches.length === 0) throw err;
          break;
        }
      }
    }

    // Try to match each pending bet to a finished match
    const updates: { id: string; status: 'won' | 'lost'; user_id: string; match_label: string }[] = [];
    const notifications: { user_id: string; type: string; title: string; message: string }[] = [];

    for (const bet of pendingBets as UserBetRow[]) {
      const betTeams = extractTeams(bet.match_label);
      if (!betTeams) continue;

      const matched = finishedMatches.find((m) =>
        teamsMatch(betTeams, m.homeTeam.name, m.awayTeam.name)
      );

      if (!matched) continue;
      if (matched.score?.fullTime?.home == null || matched.score?.fullTime?.away == null) continue;

      const homeScore = matched.score.fullTime.home;
      const awayScore = matched.score.fullTime.away;
      const result = determineBetResult(bet, homeScore, awayScore);

      updates.push({
        id: bet.id,
        status: result,
        user_id: bet.user_id,
        match_label: bet.match_label,
      });

      const scoreStr = `${homeScore}-${awayScore}`;
      if (result === 'won') {
        notifications.push({
          user_id: bet.user_id,
          type: 'bet_won',
          title: 'Pari gagné !',
          message: `${bet.match_label} (${scoreStr}) — Vous gagnez ${Number(bet.potential_winnings).toLocaleString('fr-FR')} FCFA.`,
        });
      } else {
        notifications.push({
          user_id: bet.user_id,
          type: 'bet_lost',
          title: 'Pari perdu',
          message: `${bet.match_label} (${scoreStr}) — Mise perdue de ${Number(bet.stake).toLocaleString('fr-FR')} FCFA.`,
        });
      }
    }

    // Apply updates
    let validatedCount = 0;
    for (const u of updates) {
      const { error } = await adminSupabase
        .from("user_bets")
        .update({ status: u.status })
        .eq("id", u.id);
      if (!error) validatedCount++;
    }

    // Insert notifications
    if (notifications.length > 0) {
      await adminSupabase.from("notifications").insert(notifications);
    }

    return new Response(
      JSON.stringify({
        success: true,
        message: `${validatedCount} pari(s) validé(s) sur ${pendingBets.length} en attente.`,
        validated: validatedCount,
        pending: pendingBets.length,
        results: updates.map((u) => ({
          match: u.match_label,
          status: u.status,
        })),
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err: any) {
    console.error("auto-results error:", err);
    const msg = err?.message || (err instanceof Error ? err.message : String(err));
    const status = err?.status || 500;
    return new Response(
      JSON.stringify({ error: msg }),
      { status, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
