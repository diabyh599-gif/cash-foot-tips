import { supabase, VipCode } from './supabase';

const DEVICE_KEY = 'pp_device_id';
const ACTIVE_CODE_KEY = 'pp_active_code';

export function getDeviceId(): string {
  let id = localStorage.getItem(DEVICE_KEY);
  if (!id) {
    id = 'dev-' + Math.random().toString(36).slice(2, 12) + Date.now().toString(36);
    localStorage.setItem(DEVICE_KEY, id);
  }
  return id;
}

export interface ActiveCode {
  code: string;
  expiresAt: string;
  durationDays: number;
}

export function getStoredActiveCode(): ActiveCode | null {
  const raw = localStorage.getItem(ACTIVE_CODE_KEY);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as ActiveCode;
    if (new Date(parsed.expiresAt).getTime() < Date.now()) {
      localStorage.removeItem(ACTIVE_CODE_KEY);
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function isVipActive(): boolean {
  return getStoredActiveCode() !== null;
}

export function getRemainingTime(): string {
  const active = getStoredActiveCode();
  if (!active) return '';
  const ms = new Date(active.expiresAt).getTime() - Date.now();
  if (ms <= 0) return 'Expiré';
  const days = Math.floor(ms / (1000 * 60 * 60 * 24));
  const hours = Math.floor((ms % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
  const mins = Math.floor((ms % (1000 * 60 * 60)) / (1000 * 60));
  if (days > 0) return `${days}j ${hours}h restants`;
  if (hours > 0) return `${hours}h ${mins}min restants`;
  return `${mins}min restants`;
}

export async function redeemCode(codeInput: string): Promise<{ success: boolean; message: string }> {
  const code = codeInput.trim().toUpperCase();
  if (!code) return { success: false, message: 'Veuillez entrer un code.' };

  const { data, error } = await supabase
    .from('vip_codes')
    .select('*')
    .eq('code', code)
    .maybeSingle();

  if (error || !data) {
    return { success: false, message: 'Code introuvable ou invalide.' };
  }

  const vip = data as VipCode;

  if (vip.revoked) {
    return { success: false, message: 'Ce code a été révoqué.' };
  }

  const now = new Date();
  // Already used by another device
  if (vip.used && vip.device_id && vip.device_id !== getDeviceId()) {
    return { success: false, message: 'Ce code est déjà utilisé sur un autre appareil.' };
  }

  // If already used on this device, check expiry
  if (vip.used && vip.device_id === getDeviceId() && vip.expires_at) {
    if (new Date(vip.expires_at).getTime() < now.getTime()) {
      return { success: false, message: 'Ce code a expiré.' };
    }
    // Still valid — re-store
    const active: ActiveCode = {
      code: vip.code,
      expiresAt: vip.expires_at,
      durationDays: vip.duration_days,
    };
    localStorage.setItem(ACTIVE_CODE_KEY, JSON.stringify(active));
    return { success: true, message: `Accès VIP actif ! (${vip.duration_days}j)` };
  }

  // Fresh redemption
  const expiresAt = new Date(now.getTime() + vip.duration_days * 24 * 60 * 60 * 1000).toISOString();
  const deviceId = getDeviceId();

  const { error: updError } = await supabase
    .from('vip_codes')
    .update({
      used: true,
      device_id: deviceId,
      activated_at: now.toISOString(),
      expires_at: expiresAt,
    })
    .eq('id', vip.id);

  if (updError) {
    return { success: false, message: 'Erreur lors de l\'activation du code.' };
  }

  const active: ActiveCode = {
    code: vip.code,
    expiresAt,
    durationDays: vip.duration_days,
  };
  localStorage.setItem(ACTIVE_CODE_KEY, JSON.stringify(active));
  return { success: true, message: `Code validé ! Accès VIP pendant ${vip.duration_days} jour(s).` };
}

export function clearActiveCode() {
  localStorage.removeItem(ACTIVE_CODE_KEY);
}
