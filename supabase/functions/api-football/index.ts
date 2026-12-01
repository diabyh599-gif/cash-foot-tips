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

async function saveApiKey(key: string): Promise<boolean> {
  const { error } = await adminSupabase
    .from("app_settings")
    .upsert(
      { key: SETTING_KEY, value: key, updated_at: new Date().toISOString() },
      { onConflict: "key" }
    );
  return !error;
}

async function fdFetch(path: string, apiKey: string): Promise<any> {
  const resp = await fetch(`${API_BASE}${path}`, {
    headers: { "X-Auth-Token": apiKey },
  });
  if (!resp.ok) {
    const errText = await resp.text();
    let msg = `Football-Data.org erreur HTTP ${resp.status}`;
    if (resp.status === 401 || resp.status === 403) {
      msg = `Clé API invalide ou expirée (HTTP ${resp.status}). Vérifiez votre token.`;
    } else if (resp.status === 429) {
      msg = "Limite de requêtes atteinte (10 req/min). Patientez un instant.";
    }
    throw { status: resp.status, message: msg, raw: errText.slice(0, 500) };
  }
  return resp.json();
}

// ---------- Data types ----------
interface FdMatch {
  id: number;
  utcDate: string;
  status: string;
  matchday?: number;
  season?: { startDate: string; endDate: string };
  competition: { name: string; code?: string; area?: { name: string } };
  homeTeam: { id: number; name: string; crest?: string };
  awayTeam: { id: number; name: string; crest?: string };
  score?: { fullTime: { home: number | null; away: number | null } };
}

interface FdTeamMatch {
  id: number;
  utcDate: string;
  homeTeam: { id: number; name: string; crest?: string };
  awayTeam: { id: number; name: string; crest?: string };
  score: { fullTime: { home: number | null; away: number | null } };
  competition: { name: string };
}

// ---------- Utilities ----------
function mapStatus(status: string): string {
  const map: Record<string, string> = {
    SCHEDULED: "NS", TIMED: "NS", LIVE: "LIVE", IN_PLAY: "LIVE",
    PAUSED: "LIVE", FINISHED: "FT", SUSPENDED: "SUSP",
    POSTPONED: "PST", CANCELLED: "CANC", AWARDED: "AWD",
  };
  return map[status] || status;
}

function isValidDate(dateStr: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(dateStr);
}

function addDays(dateStr: string, days: number): string {
  const d = new Date(dateStr + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

function dateRange(dateStr: string, rangeDays: number): string[] {
  const days: string[] = [];
  const half = Math.floor(rangeDays / 2);
  for (let i = -half; i <= half; i++) {
    days.push(addDays(dateStr, i));
  }
  return days;
}

interface TeamForm {
  played: number;
  wins: number;
  draws: number;
  losses: number;
  goalsFor: number;
  goalsAgainst: number;
  points: number;
}

function emptyForm(): TeamForm {
  return { played: 0, wins: 0, draws: 0, losses: 0, goalsFor: 0, goalsAgainst: 0, points: 0 };
}

// Analyze recent matches to compute form (last N games)
function computeForm(matches: FdTeamMatch[], teamId: number, lastN: number): TeamForm {
  const form = emptyForm();
  const finished = matches
    .filter((m) => m.score?.fullTime?.home != null && m.score?.fullTime?.away != null)
    .sort((a, b) => new Date(b.utcDate).getTime() - new Date(a.utcDate).getTime())
    .slice(0, lastN);

  for (const m of finished) {
    const isHome = m.homeTeam.id === teamId;
    const gf = isHome ? m.score.fullTime.home! : m.score.fullTime.away!;
    const ga = isHome ? m.score.fullTime.away! : m.score.fullTime.home!;
    form.played++;
    form.goalsFor += gf;
    form.goalsAgainst += ga;
    if (gf > ga) { form.wins++; form.points += 3; }
    else if (gf === ga) { form.draws++; form.points += 1; }
    else { form.losses++; }
  }
  return form;
}

interface PredictionResult {
  recommendation: string;
  confidence: number;
  reasoning: string;
  expectedGoals: number;
  likelyOutcome: 'home' | 'draw' | 'away';
  btts: boolean;
  over25: boolean;
}

// Core prediction algorithm
function generatePrediction(homeForm: TeamForm, awayForm: TeamForm, isHomeAdvantage: boolean): PredictionResult {
  const homePpg = homeForm.played > 0 ? homeForm.points / homeForm.played : 1.0;
  const awayPpg = awayForm.played > 0 ? awayForm.points / awayForm.played : 1.0;

  // Expected goals (attack strength vs defensive weakness)
  const homeAttack = homeForm.played > 0 ? homeForm.goalsFor / homeForm.played : 1.2;
  const awayDefense = awayForm.played > 0 ? awayForm.goalsAgainst / awayForm.played : 1.2;
  const awayAttack = awayForm.played > 0 ? awayForm.goalsFor / awayForm.played : 1.0;
  const homeDefense = homeForm.played > 0 ? homeForm.goalsAgainst / homeForm.played : 1.0;

  const homeAdvantageBonus = isHomeAdvantage ? 0.35 : 0;
  const expHomeGoals = Math.max(0.3, (homeAttack * 0.6 + awayDefense * 0.4) + homeAdvantageBonus);
  const expAwayGoals = Math.max(0.2, (awayAttack * 0.6 + homeDefense * 0.4) - homeAdvantageBonus * 0.3);
  const expectedGoals = expHomeGoals + expAwayGoals;

  // Likely outcome
  const homeStrength = homePpg + (expHomeGoals - expAwayGoals) * 0.5 + (isHomeAdvantage ? 0.3 : 0);
  const awayStrength = awayPpg;
  let likelyOutcome: 'home' | 'draw' | 'away';
  if (homeStrength > awayStrength + 0.4) likelyOutcome = 'home';
  else if (awayStrength > homeStrength + 0.4) likelyOutcome = 'away';
  else likelyOutcome = 'draw';

  // BTTS & Over 2.5
  const btts = expHomeGoals >= 0.8 && expAwayGoals >= 0.8;
  const over25 = expectedGoals >= 2.6;

  // Confidence based on form data quantity and strength gap
  const totalGames = homeForm.played + awayForm.played;
  const dataConfidence = Math.min(1, totalGames / 10);
  const gapConfidence = Math.min(1, Math.abs(homeStrength - awayStrength) / 2);
  const confidence = Math.round((0.4 * dataConfidence + 0.6 * gapConfidence) * 100);

  // Build recommendation
  const outcomeLabel = likelyOutcome === 'home' ? 'Victoire domicile' : likelyOutcome === 'away' ? 'Victoire extérieur' : 'Match nul';

  let recommendation: string;
  const parts: string[] = [];

  if (likelyOutcome === 'home') {
    if (over25 && btts) {
      recommendation = `1 & BTTS (les deux marquent)`;
      parts.push(`${outcomeLabel} attendue avec buts des deux côtés`);
    } else if (over25) {
      recommendation = `1 & Plus de 2.5 buts`;
      parts.push(`${outcomeLabel} dans un match offensif`);
    } else {
      recommendation = `Victoire domicile (1)`;
      parts.push(`${outcomeLabel} la plus probable`);
    }
  } else if (likelyOutcome === 'away') {
    if (over25 && btts) {
      recommendation = `2 & BTTS`;
      parts.push(`${outcomeLabel} avec buts des deux côtés`);
    } else if (over25) {
      recommendation = `2 & Plus de 2.5 buts`;
      parts.push(`${outcomeLabel} dans un match ouvert`);
    } else {
      recommendation = `Victoire extérieur (2)`;
      parts.push(`${outcomeLabel} la plus probable`);
    }
  } else {
    if (expectedGoals < 2.2) {
      recommendation = `Moins de 2.5 buts`;
      parts.push(`Match serré et fermé attendu`);
    } else {
      recommendation = `Match nul (X)`;
      parts.push(`Forces équilibrées des deux côtés`);
    }
  }

  if (btts && !recommendation.includes('BTTS')) {
    parts.push(`probabilité que les deux équipes marquent`);
  }

  const homeFormStr = `${homeForm.wins}V ${homeForm.draws}N ${homeForm.losses}D`;
  const awayFormStr = `${awayForm.wins}V ${awayForm.draws}N ${awayForm.losses}D`;
  const reasoning = `Forme domicile: ${homeFormStr} (${homePpg.toFixed(2)} pts/match) | Forme extérieur: ${awayFormStr} (${awayPpg.toFixed(2)} pts/match) | Buts attendus: ${expectedGoals.toFixed(1)} | ${parts.join(', ')}`;

  return { recommendation, confidence, reasoning, expectedGoals, likelyOutcome, btts, over25 };
}

// Fetch recent matches for a team (last 10 finished)
async function fetchTeamForm(teamId: number, apiKey: string): Promise<FdTeamMatch[]> {
  try {
    const data = await fdFetch(`/teams/${teamId}/matches?status=FINISHED&limit=10`, apiKey);
    return (data.matches || []) as FdTeamMatch[];
  } catch {
    return [];
  }
}

// Fetch fixtures for a single date
async function fetchFixturesForDate(date: string, apiKey: string): Promise<FdMatch[]> {
  const data = await fdFetch(`/matches?date=${date}`, apiKey);
  return (data.matches || []) as FdMatch[];
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const url = new URL(req.url);
    const action = url.searchParams.get("action") || "fixtures";

    // ---------- Save API key ----------
    if (action === "save-key") {
      const body = await req.json();
      const apiKey = body?.apiKey?.trim();
      if (!apiKey) {
        return new Response(
          JSON.stringify({ error: "Clé API manquante" }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      const ok = await saveApiKey(apiKey);
      if (!ok) {
        return new Response(
          JSON.stringify({ error: "Erreur lors de l'enregistrement de la clé" }),
          { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      return new Response(
        JSON.stringify({ success: true, message: "Clé API enregistrée" }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // ---------- Key status ----------
    if (action === "key-status") {
      const key = await getApiKey();
      return new Response(
        JSON.stringify({ hasKey: !!key }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // ---------- Fetch fixtures (date range) ----------
    if (action === "fixtures") {
      const apiKey = await getApiKey();
      if (!apiKey) {
        return new Response(
          JSON.stringify({ error: "Aucune clé API configurée." }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      const dateParam = url.searchParams.get("date");
      const rangeParam = url.searchParams.get("range");
      const rangeDays = rangeParam ? Math.min(parseInt(rangeParam) || 1, 7) : 1;
      const baseDate = dateParam && isValidDate(dateParam)
        ? dateParam
        : new Date().toISOString().slice(0, 10);

      // Fetch fixtures across date range
      const dates = rangeDays > 1 ? dateRange(baseDate, rangeDays) : [baseDate];
      const allMatches: FdMatch[] = [];
      const seenIds = new Set<number>();

      for (const d of dates) {
        try {
          const fdMatches = await fetchFixturesForDate(d, apiKey);
          for (const m of fdMatches) {
            if (!seenIds.has(m.id)) {
              seenIds.add(m.id);
              allMatches.push(m);
            }
          }
        } catch (err: any) {
          // If rate-limited, stop fetching more dates
          if (err?.status === 429) {
            if (allMatches.length === 0) throw err;
            break;
          }
          // Other errors: skip this date but continue
        }
      }

      // Filter out matches that are already finished (only show scheduled/live)
      const upcoming = allMatches.filter((m) =>
        m.status === "SCHEDULED" || m.status === "TIMED" || m.status === "LIVE" || m.status === "IN_PLAY" || m.status === "PAUSED"
      );

      const matches = upcoming.map((m) => ({
        id: m.id,
        date: m.utcDate,
        status: mapStatus(m.status),
        league: m.competition?.name || "Compétition inconnue",
        country: m.competition?.area?.name || "",
        homeTeam: m.homeTeam?.name || "Domicile",
        awayTeam: m.awayTeam?.name || "Extérieur",
        homeTeamId: m.homeTeam?.id || 0,
        awayTeamId: m.awayTeam?.id || 0,
        homeLogo: m.homeTeam?.crest || "",
        awayLogo: m.awayTeam?.crest || "",
      }));

      return new Response(
        JSON.stringify({ matches, count: matches.length, date: baseDate, range: rangeDays }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // ---------- Generate prediction for a match ----------
    if (action === "predict") {
      const apiKey = await getApiKey();
      if (!apiKey) {
        return new Response(
          JSON.stringify({ error: "Aucune clé API configurée." }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      const homeTeamId = parseInt(url.searchParams.get("homeTeamId") || "0");
      const awayTeamId = parseInt(url.searchParams.get("awayTeamId") || "0");
      const homeTeam = url.searchParams.get("homeTeam") || "Domicile";
      const awayTeam = url.searchParams.get("awayTeam") || "Extérieur";

      if (!homeTeamId || !awayTeamId) {
        return new Response(
          JSON.stringify({ error: "IDs d'équipes manquants." }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      // Fetch recent form for both teams
      const [homeMatches, awayMatches] = await Promise.all([
        fetchTeamForm(homeTeamId, apiKey),
        fetchTeamForm(awayTeamId, apiKey),
      ]);

      const homeForm = computeForm(homeMatches, homeTeamId, 5);
      const awayForm = computeForm(awayMatches, awayTeamId, 5);

      const prediction = generatePrediction(homeForm, awayForm, true);

      // Build a free and VIP prediction
      const freePrediction = prediction.recommendation;
      const vipPrediction = `${prediction.recommendation} — ${prediction.reasoning}`;

      return new Response(
        JSON.stringify({
          homeTeam,
          awayTeam,
          prediction,
          freePrediction,
          vipPrediction,
          homeForm,
          awayForm,
        }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // ---------- Detailed match stats (head-to-head + recent form) ----------
    if (action === "match-details") {
      const apiKey = await getApiKey();
      if (!apiKey) {
        return new Response(
          JSON.stringify({ error: "Aucune clé API configurée." }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      const homeTeamId = parseInt(url.searchParams.get("homeTeamId") || "0");
      const awayTeamId = parseInt(url.searchParams.get("awayTeamId") || "0");
      const homeTeam = url.searchParams.get("homeTeam") || "Domicile";
      const awayTeam = url.searchParams.get("awayTeam") || "Extérieur";

      if (!homeTeamId || !awayTeamId) {
        return new Response(
          JSON.stringify({ error: "IDs d'équipes manquants." }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      const [homeMatches, awayMatches] = await Promise.all([
        fetchTeamForm(homeTeamId, apiKey),
        fetchTeamForm(awayTeamId, apiKey),
      ]);

      const homeForm = computeForm(homeMatches, homeTeamId, 10);
      const awayForm = computeForm(awayMatches, awayTeamId, 10);

      // Build recent match lists (last 5, most recent first)
      const homeRecent = homeMatches
        .filter((m) => m.score?.fullTime?.home != null && m.score?.fullTime?.away != null)
        .sort((a, b) => new Date(b.utcDate).getTime() - new Date(a.utcDate).getTime())
        .slice(0, 5)
        .map((m) => {
          const isHome = m.homeTeam.id === homeTeamId;
          const gf = isHome ? m.score.fullTime.home! : m.score.fullTime.away!;
          const ga = isHome ? m.score.fullTime.away! : m.score.fullTime.home!;
          const opp = isHome ? m.awayTeam.name : m.homeTeam.name;
          const result = gf > ga ? 'V' : gf === ga ? 'N' : 'D';
          return { date: m.utcDate, opponent: opp, score: `${gf}-${ga}`, result, isHome, competition: m.competition?.name || '' };
        });

      const awayRecent = awayMatches
        .filter((m) => m.score?.fullTime?.home != null && m.score?.fullTime?.away != null)
        .sort((a, b) => new Date(b.utcDate).getTime() - new Date(a.utcDate).getTime())
        .slice(0, 5)
        .map((m) => {
          const isHome = m.homeTeam.id === awayTeamId;
          const gf = isHome ? m.score.fullTime.home! : m.score.fullTime.away!;
          const ga = isHome ? m.score.fullTime.away! : m.score.fullTime.home!;
          const opp = isHome ? m.awayTeam.name : m.homeTeam.name;
          const result = gf > ga ? 'V' : gf === ga ? 'N' : 'D';
          return { date: m.utcDate, opponent: opp, score: `${gf}-${ga}`, result, isHome, competition: m.competition?.name || '' };
        });

      // Head-to-head: matches where both teams played each other
      const h2h = [...homeMatches].filter((m) =>
        (m.homeTeam.id === homeTeamId && m.awayTeam.id === awayTeamId) ||
        (m.homeTeam.id === awayTeamId && m.awayTeam.id === homeTeamId)
      ).sort((a, b) => new Date(b.utcDate).getTime() - new Date(a.utcDate).getTime()).slice(0, 5).map((m) => {
        const homeIsHome = m.homeTeam.id === homeTeamId;
        return {
          date: m.utcDate,
          score: `${m.score.fullTime.home}-${m.score.fullTime.away}`,
          competition: m.competition?.name || '',
          homeTeam: m.homeTeam.name,
          awayTeam: m.awayTeam.name,
          homeWon: m.score.fullTime.home! > m.score.fullTime.away!,
        };
      });

      const prediction = generatePrediction(homeForm, awayForm, true);

      return new Response(
        JSON.stringify({
          homeTeam,
          awayTeam,
          homeForm,
          awayForm,
          homeRecent,
          awayRecent,
          h2h,
          prediction,
        }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    return new Response(
      JSON.stringify({ error: "Action non reconnue" }),
      { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err: any) {
    console.error("Edge function error:", err);
    const msg = err?.message || (err instanceof Error ? err.message : String(err));
    const status = err?.status || 500;
    return new Response(
      JSON.stringify({ error: msg, rawError: err?.raw || "" }),
      { status, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
