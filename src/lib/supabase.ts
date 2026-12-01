import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string;

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    detectSessionInUrl: true,
  },
});

export type MatchStatus = 'pending' | 'live' | 'won' | 'lost';

export interface Match {
  id: string;
  competition: string;
  match_time: string;
  home_team: string;
  away_team: string;
  home_logo: string | null;
  away_logo: string | null;
  free_prediction: string;
  vip_prediction: string;
  is_vip: boolean;
  status: MatchStatus;
  sort_order: number;
  created_at: string;
}

export interface MontanteConfig {
  id: string;
  starting_capital: number;
  target_capital: number;
  current_step: number;
  total_steps: number;
  today_prediction: string;
  today_odds: number;
  created_at: string;
}

export interface MontanteStep {
  id: string;
  step_number: number;
  prediction: string;
  odds: number;
  status: MatchStatus;
  created_at: string;
}

export interface Coupon {
  id: string;
  title: string;
  booking_code: string;
  bookmaker: string;
  total_odds: number;
  confidence: number;
  description: string;
  status: MatchStatus;
  sort_order: number;
  created_at: string;
}

export interface VipCode {
  id: string;
  code: string;
  duration_days: number;
  used: boolean;
  device_id: string | null;
  activated_at: string | null;
  expires_at: string | null;
  revoked: boolean;
  created_at: string;
}

export interface UserBet {
  id: string;
  user_id: string;
  match_label: string;
  competition: string;
  prediction: string;
  odds: number;
  stake: number;
  status: 'pending' | 'won' | 'lost';
  potential_winnings: number;
  created_at: string;
}

export interface Notification {
  id: string;
  user_id: string;
  type: string;
  title: string;
  message: string;
  read: boolean;
  created_at: string;
}

export interface UserProfile {
  id: string;
  display_name: string;
  avatar_url: string | null;
  referral_code: string;
  referred_by: string | null;
  vip_days_earned: number;
  created_at: string;
}

export interface LeaderboardEntry {
  id: string;
  display_name: string;
  avatar_url: string | null;
  total_bets: number;
  won: number;
  lost: number;
  pending: number;
  total_staked: number;
  total_winnings: number;
  profit: number;
  win_rate: number;
  roi: number;
}

export interface Referral {
  id: string;
  referrer_id: string;
  referred_id: string;
  reward_granted: boolean;
  created_at: string;
}
