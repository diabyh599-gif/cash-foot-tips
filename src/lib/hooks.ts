import { useEffect, useState } from 'react';
import { supabase, Match, UserBet, Notification, UserProfile, LeaderboardEntry, Referral } from '@/lib/supabase';
import { isVipActive } from '@/lib/vip';
import type { User } from '@supabase/supabase-js';

export function useVip() {
  const [vip, setVip] = useState(isVipActive());
  const listener = () => setVip(isVipActive());
  useEffect(() => {
    window.addEventListener('pp-vip-changed', listener);
    return () => window.removeEventListener('pp-vip-changed', listener);
  }, []);
  return vip;
}

export function useSession() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setUser(data.session?.user ?? null);
      setLoading(false);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });

    return () => { listener.subscription.unsubscribe(); };
  }, []);

  const signInWithGoogle = async () => {
    await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: window.location.origin,
      },
    });
  };

  const signOut = async () => {
    await supabase.auth.signOut();
  };

  return { user, loading, signInWithGoogle, signOut };
}

export function useMatches() {
  const [matches, setMatches] = useState<Match[]>([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    const load = async () => {
      const { data } = await supabase
        .from('matches')
        .select('*')
        .order('sort_order', { ascending: true })
        .order('match_time', { ascending: true });
      setMatches((data as Match[]) || []);
      setLoading(false);
    };
    load();
    const channel = supabase
      .channel('matches-changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'matches' }, load)
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, []);
  return { matches, loading };
}

export function useUserBets(userId: string | null) {
  const [bets, setBets] = useState<UserBet[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!userId) {
      setBets([]);
      setLoading(false);
      return;
    }
    const load = async () => {
      const { data } = await supabase
        .from('user_bets')
        .select('*')
        .order('created_at', { ascending: false });
      setBets((data as UserBet[]) || []);
      setLoading(false);
    };
    load();
    const channel = supabase
      .channel('user-bets-changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'user_bets' }, load)
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [userId]);

  const addBet = async (bet: Omit<UserBet, 'id' | 'user_id' | 'created_at' | 'potential_winnings'>) => {
    const potential = Math.round(bet.stake * bet.odds);
    const { data, error } = await supabase
      .from('user_bets')
      .insert({ ...bet, potential_winnings: potential })
      .select()
      .single();
    if (error) return { success: false, error: error.message };
    return { success: true, bet: data as UserBet };
  };

  const updateBetStatus = async (id: string, status: 'pending' | 'won' | 'lost') => {
    await supabase.from('user_bets').update({ status }).eq('id', id);
  };

  const deleteBet = async (id: string) => {
    await supabase.from('user_bets').delete().eq('id', id);
  };

  return { bets, loading, addBet, updateBetStatus, deleteBet };
}

export function useNotifications(userId: string | null) {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    if (!userId) {
      setNotifications([]);
      setUnreadCount(0);
      return;
    }
    const load = async () => {
      const { data } = await supabase
        .from('notifications')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(20);
      const list = (data as Notification[]) || [];
      setNotifications(list);
      setUnreadCount(list.filter((n) => !n.read).length);
    };
    load();
    const channel = supabase
      .channel('notifications-changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'notifications' }, load)
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [userId]);

  const markAsRead = async (id: string) => {
    await supabase.from('notifications').update({ read: true }).eq('id', id);
  };

  const markAllAsRead = async () => {
    await supabase.from('notifications').update({ read: true }).eq('user_id', userId).eq('read', false);
  };

  return { notifications, unreadCount, markAsRead, markAllAsRead };
}

export function useUserProfile(userId: string | null) {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!userId) {
      setProfile(null);
      setLoading(false);
      return;
    }
    const load = async () => {
      const { data } = await supabase
        .from('user_profiles')
        .select('*')
        .eq('id', userId)
        .maybeSingle();
      setProfile((data as UserProfile) || null);
      setLoading(false);
    };
    load();
  }, [userId]);

  return { profile, loading };
}

export function useLeaderboard() {
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      const { data } = await supabase
        .from('leaderboard')
        .select('*')
        .order('profit', { ascending: false })
        .limit(50);
      setEntries((data as LeaderboardEntry[]) || []);
      setLoading(false);
    };
    load();
  }, []);

  return { entries, loading };
}

export function useReferrals(userId: string | null) {
  const [referrals, setReferrals] = useState<Referral[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!userId) {
      setReferrals([]);
      setLoading(false);
      return;
    }
    const load = async () => {
      const { data } = await supabase
        .from('referrals')
        .select('*')
        .eq('referrer_id', userId)
        .order('created_at', { ascending: false });
      setReferrals((data as Referral[]) || []);
      setLoading(false);
    };
    load();
  }, [userId]);

  const useReferralCode = async (code: string): Promise<{ success: boolean; error?: string }> => {
    if (!userId) return { success: false, error: 'Non connecté' };
    const { data: referrer } = await supabase
      .from('user_profiles')
      .select('id')
      .eq('referral_code', code.toUpperCase().trim())
      .maybeSingle();
    if (!referrer) return { success: false, error: 'Code de parrainage invalide' };
    if (referrer.id === userId) return { success: false, error: 'Vous ne pouvez pas utiliser votre propre code' };

    const { data: existing } = await supabase
      .from('referrals')
      .select('id')
      .eq('referred_id', userId)
      .maybeSingle();
    if (existing) return { success: false, error: 'Vous avez déjà utilisé un code de parrainage' };

    const { error } = await supabase.from('referrals').insert({
      referrer_id: referrer.id,
      referred_id: userId,
    });
    if (error) return { success: false, error: error.message };
    return { success: true };
  };

  return { referrals, loading, useReferralCode };
}
