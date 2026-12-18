import type { UserRole } from './types';

/** Returns the last 10 digits of an Indian mobile number, or '' when incomplete. */
export function normalizePhone(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  const national = digits.length > 10 ? digits.slice(-10) : digits;
  return national.length === 10 ? national : '';
}

export function formatPhone(raw: string): string {
  const digits = normalizePhone(raw);
  if (!digits) return raw.trim();
  return `+91 ${digits.slice(0, 5)} ${digits.slice(5)}`;
}

export function isValidIndianMobile(raw: string): boolean {
  const digits = normalizePhone(raw);
  return /^[6-9]\d{9}$/.test(digits);
}

export function maskPhone(raw: string): string {
  const digits = normalizePhone(raw);
  if (!digits) return '••••••••••';
  return `+91 ${digits.slice(0, 2)}••• ••${digits.slice(8)}`;
}

export function normalizeRole(role: unknown): UserRole {
  return role === 'vendor' || role === 'creator' ? role : 'consumer';
}

export const ROLE_HOME: Record<UserRole, 'discover' | 'dashboard' | 'onboarding'> = {
  consumer: 'discover',
  vendor: 'onboarding',
  creator: 'onboarding',
};

/** Where a verified account should land after OTP. */
export function routeForAccount(account: { role: UserRole; vendorId?: string; creatorId?: string }): 'discover' | 'dashboard' | 'onboarding' {
  if (account.role === 'consumer') return 'discover';
  if (account.role === 'vendor') return account.vendorId ? 'dashboard' : 'onboarding';
  return account.creatorId ? 'dashboard' : 'onboarding';
}
