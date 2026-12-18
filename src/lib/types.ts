export type UserRole = 'consumer' | 'vendor' | 'creator';

export type UserRoleLabel = 'Customer' | 'Local Vendor' | 'Influencer';

export type BackendMode = 'local' | 'supabase';

export type VendorType = 'street_cart' | 'home_based' | 'local_shop' | 'service_provider';

export type VerificationLevel = 'unverified' | 'phone_verified' | 'location_checked';

export type VendorPlan = 'free' | 'plus' | 'growth';

export type CreatorPlan = 'starter' | 'creator_pro' | 'campaign';

export type CollabType = 'Barter' | 'Paid' | 'Hybrid';

export type CollabStatus = 'pending' | 'accepted' | 'rejected' | 'completed';

export type AddressSource = 'google_places' | 'osm' | 'manual' | 'seed';

export interface UserAccount {
  id: string;
  name: string;
  phone: string;
  role: UserRole;
  area: string;
  verified: boolean;
  consumerPass: boolean;
  unlockedVendorIds: string[];
  savedVendorIds: string[];
  vendorId?: string;
  creatorId?: string;
  profileComplete?: boolean;
  createdAt?: string;
}

export interface AddressValue {
  address: string;
  placeId?: string;
  latitude?: number;
  longitude?: number;
  mapsUrl?: string;
  source?: AddressSource;
}

export interface VendorOffer {
  id: string;
  title: string;
  detail: string;
  validUntil?: string;
}

export type Meridiem = 'AM' | 'PM';

/** One flexible business-hours slot, e.g. 8:00 AM to 12:00 PM. */
export interface VendorTimeSlot {
  fromHour: string;
  fromMinute: string;
  fromPeriod: Meridiem;
  toHour: string;
  toMinute: string;
  toPeriod: Meridiem;
}

export interface Vendor {
  id: string;
  ownerUserId?: string;
  name: string;
  category: string;
  description: string;
  area: string;
  landmark?: string;
  /** Full formatted Google / postal address of the business. */
  googleAddress?: string;
  googlePlaceId?: string;
  latitude?: number;
  longitude?: number;
  googleMapsUrl?: string;
  addressSource?: AddressSource;
  city: string;
  phone: string;
  whatsapp?: boolean;
  instagram?: string;
  rating: number;
  reviews: number;
  priceLevel: 1 | 2 | 3;
  image: string;
  gallery?: string[];
  verified: boolean;
  verificationLevel?: VerificationLevel;
  plus: boolean;
  plan?: VendorPlan;
  tags: string[];
  openTime: string;
  /** Structured hours used by onboarding/profile editing; openTime stays as the display label. */
  hours?: VendorTimeSlot[];
  informal: boolean;
  vendorType?: VendorType;
  offers?: VendorOffer[];
}

export interface Creator {
  id: string;
  ownerUserId?: string;
  name: string;
  niche: string;
  followers: number;
  engagement: number;
  avgViews?: string;
  area: string;
  instagram: string;
  facebook?: string;
  youtube?: string;
  phone?: string;
  /** Empty string means the influencer removed their profile photo. */
  image: string;
  bio: string;
  growthPitch?: string;
  charges?: string;
  collabTypes?: CollabType[];
  collabsDone: number;
  rating?: number;
  reviewCount?: number;
  metricsSelfReported?: boolean;
  categories: string[];
  plan?: CreatorPlan;
}

export interface CollabPost {
  id: string;
  title: string;
  type: CollabType;
  category: string;
  area: string;
  description: string;
  budget?: string;
  postedById?: string;
  postedByName: string;
  postedByRole: 'vendor' | 'creator';
  date: string;
  status: 'open' | 'fulfilled';
  requestCount: number;
}

export interface CollabRequest {
  id: string;
  postId: string;
  direction: 'vendor_to_creator' | 'creator_to_vendor' | 'post_reply';
  fromId: string;
  fromName: string;
  fromRole: 'vendor' | 'creator';
  toId: string;
  toName: string;
  toRole: 'vendor' | 'creator';
  collabType: CollabType;
  budgetOrOffer?: string;
  message: string;
  status: CollabStatus;
  date: string;
  vendorReviewed?: boolean;
  creatorReviewed?: boolean;
}

export interface Review {
  id: string;
  vendorId: string;
  targetId?: string;
  targetType?: 'vendor' | 'creator';
  author: string;
  authorRole?: UserRole;
  rating: number;
  text: string;
  collabId?: string;
  date: string;
}

export const CATEGORIES = [
  'Street Food',
  'Vegetables',
  'Florist',
  'Home Services & Plumbing',
  'Tailoring & Boutique',
  'Sweets',
  'Jewellery',
  'Beauty & Makeup',
  'Repair & Alteration',
  'Juice & Beverages',
] as const;

export const CATEGORY_EMOJI: Record<string, string> = {
  'Street Food': '🥘',
  Vegetables: '🥬',
  Florist: '🌻',
  'Home Services & Plumbing': '🔧',
  'Tailoring & Boutique': '🧵',
  Sweets: '🍬',
  Jewellery: '💎',
  'Beauty & Makeup': '💄',
  'Repair & Alteration': '🧰',
  'Juice & Beverages': '🥤',
};

export const AREAS = [
  'Alkapuri',
  'Fatehgunj',
  'Gotri',
  'Sayajigunj',
  'Mandvi',
  'Karelibaug',
  'Raopura',
  'Sama',
  'Waghodia Road',
  'Old City',
  'Akota',
] as const;

export const VENDOR_TYPE_LABELS: Record<VendorType, string> = {
  street_cart: 'Roadside Cart / Stall',
  home_based: 'Home-Based Artist / Seller',
  service_provider: 'Independent Service Provider',
  local_shop: 'Established Shop / Boutique',
};

export const ROLE_LABELS: Record<UserRole, UserRoleLabel> = {
  consumer: 'Customer',
  vendor: 'Local Vendor',
  creator: 'Influencer',
};

export const CREATOR_NICHES = [
  'Food Influencer & Blogger',
  'Wedding & Events',
  'Lifestyle & Home',
  'Fashion & Thrift',
  'City & Hidden Gems',
  'Beauty & Makeup',
] as const;

export const CREATOR_PLAN_LABELS: Record<CreatorPlan, string> = {
  starter: 'Rising Creator',
  creator_pro: 'Creator Pro',
  campaign: 'Campaign Studio',
};

export const DEFAULT_VENDOR_SLOT: VendorTimeSlot = {
  fromHour: '8',
  fromMinute: '00',
  fromPeriod: 'AM',
  toHour: '8',
  toMinute: '00',
  toPeriod: 'PM',
};

export const HOUR_OPTIONS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12'] as const;
export const MINUTE_OPTIONS = ['00', '15', '30', '45'] as const;

export function formatTimeSlot(slot: VendorTimeSlot): string {
  return `${slot.fromHour}:${slot.fromMinute} ${slot.fromPeriod} – ${slot.toHour}:${slot.toMinute} ${slot.toPeriod}`;
}

export function formatVendorHours(slots: VendorTimeSlot[]): string {
  const labels = slots
    .map((slot) => formatTimeSlot(slot).trim())
    .filter(Boolean);
  return labels.length ? labels.join(', ') : 'Timings not shared';
}

/** Best-effort conversion of a legacy openTime label into editable slots. */
export function hoursFromOpenTime(openTime?: string): VendorTimeSlot[] {
  if (!openTime) return [{ ...DEFAULT_VENDOR_SLOT }];
  const parseSide = (raw: string): Pick<VendorTimeSlot, 'fromHour' | 'fromMinute' | 'fromPeriod'> | null => {
    const match = raw.trim().match(/^(\d{1,2})(?::(\d{2}))?\s*(AM|PM)$/i);
    if (!match) return null;
    return {
      fromHour: String(Math.min(12, Math.max(1, Number(match[1])))),
      fromMinute: match[2] ?? '00',
      fromPeriod: match[3].toUpperCase() as Meridiem,
    };
  };
  const pairs: VendorTimeSlot[] = [];
  const rawSegments = openTime.split(/\s*[·,]\s*/);
  for (const segment of rawSegments) {
    const parts = segment.split(/\s*[–—-]\s*/);
    if (parts.length !== 2) continue;
    const from = parseSide(parts[0]);
    const to = parseSide(parts[1]);
    if (from && to) {
      pairs.push({ ...from, toHour: to.fromHour, toMinute: to.fromMinute, toPeriod: to.fromPeriod });
    }
  }
  if (pairs.length) return pairs;
  return [{ ...DEFAULT_VENDOR_SLOT }];
}
