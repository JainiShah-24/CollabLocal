import {
  Crown,
  Handshake,
  LayoutDashboard,
  Search,
  Sparkles,
  Store,
  UserRound,
  type LucideIcon,
} from 'lucide-react';
import type { Page } from './store';
import type { UserRole } from './types';

export interface NavItem {
  id: Page;
  label: string;
  icon: LucideIcon;
}

/**
 * Role-specific navigation windows. There is intentionally no Home tab:
 * - Customer sees only Discover, Dashboard, Plans and Profile.
 * - Influencer sees Profile, Dashboard, Local Vendors (Discover), Collabs and Plans.
 * - Local Vendor sees Dashboard, Profile, Influencers, Collabs and Plans.
 */
export const ROLE_NAV: Record<UserRole, NavItem[]> = {
  consumer: [
    { id: 'discover', label: 'Discover', icon: Search },
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'pricing', label: 'Plans', icon: Crown },
    { id: 'profile', label: 'Profile', icon: UserRound },
  ],
  creator: [
    { id: 'profile', label: 'Profile', icon: UserRound },
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'discover', label: 'Local Vendors', icon: Store },
    { id: 'collabs', label: 'Collabs', icon: Handshake },
    { id: 'pricing', label: 'Plans', icon: Crown },
  ],
  vendor: [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'profile', label: 'Profile', icon: UserRound },
    { id: 'creators', label: 'Influencers', icon: Sparkles },
    { id: 'collabs', label: 'Collabs', icon: Handshake },
    { id: 'pricing', label: 'Plans', icon: Crown },
  ],
};

export function navItemsForRole(role: UserRole | undefined): NavItem[] {
  return role ? ROLE_NAV[role] : [];
}
