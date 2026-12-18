import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type {
  AddressSource,
  CollabPost,
  CollabRequest,
  CollabStatus,
  CollabType,
  Creator,
  CreatorPlan,
  Meridiem,
  Review,
  UserAccount,
  UserRole,
  Vendor,
  VendorOffer,
  VendorPlan,
  VendorTimeSlot,
  VendorType,
  VerificationLevel,
} from './types';
import { normalizeRole } from './phone';

const url = (import.meta.env.VITE_SUPABASE_URL ?? '') as string;
const anonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY ?? '') as string;

export const isSupabaseConfigured = Boolean(url && anonKey);

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(url, anonKey)
  : null;

type Row = Record<string, unknown>;
type CloudResult = { error: string | null };

function rows(value: unknown): Row[] {
  return Array.isArray(value) ? (value as Row[]) : [];
}

function str(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback;
}

function optionalStr(value: unknown): string | undefined {
  return typeof value === 'string' && value.trim() ? value : undefined;
}

function num(value: unknown, fallback = 0): number {
  const parsed = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function optionalNum(value: unknown): number | undefined {
  if (value === null || value === undefined || value === '') return undefined;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : undefined;
}

function strArray(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : [];
}

function normalizePriceLevel(value: unknown): 1 | 2 | 3 {
  const level = Math.round(num(value, 1));
  return level <= 1 ? 1 : level === 2 ? 2 : 3;
}

function normalizeVendorType(value: unknown): VendorType | undefined {
  return value === 'street_cart' || value === 'home_based' || value === 'local_shop' || value === 'service_provider'
    ? value
    : undefined;
}

function normalizeVerification(value: unknown): VerificationLevel | undefined {
  return value === 'unverified' || value === 'phone_verified' || value === 'location_checked'
    ? value
    : undefined;
}

function normalizePlan(value: unknown): VendorPlan | undefined {
  return value === 'free' || value === 'plus' || value === 'growth' ? value : undefined;
}

function normalizeCreatorPlan(value: unknown): CreatorPlan {
  return value === 'creator_pro' || value === 'campaign' ? value : 'starter';
}

function normalizeMeridiem(value: unknown): Meridiem {
  return String(value).toUpperCase() === 'PM' ? 'PM' : 'AM';
}

export function normalizeTimeSlots(value: unknown): VendorTimeSlot[] {
  if (!Array.isArray(value)) return [];
  return (value as Row[])
    .map((slot) => ({
      fromHour: str(slot.fromHour, '8'),
      fromMinute: str(slot.fromMinute, '00'),
      fromPeriod: normalizeMeridiem(slot.fromPeriod),
      toHour: str(slot.toHour, '8'),
      toMinute: str(slot.toMinute, '00'),
      toPeriod: normalizeMeridiem(slot.toPeriod),
    }))
    .filter((slot) => slot.fromHour && slot.toHour);
}

function normalizeAddressSource(value: unknown): AddressSource | undefined {
  return value === 'google_places' || value === 'osm' || value === 'manual' || value === 'seed'
    ? value
    : undefined;
}

function normalizeCollabType(value: unknown): CollabType {
  return value === 'Paid' || value === 'Hybrid' ? value : 'Barter';
}

function normalizeCollabStatus(value: unknown): CollabStatus {
  return value === 'accepted' || value === 'rejected' || value === 'completed' ? value : 'pending';
}

export function formatWhen(value: unknown): string {
  if (typeof value !== 'string' || !value) return 'Recently';
  const time = new Date(value).getTime();
  if (Number.isNaN(time)) return value;
  const mins = Math.max(0, Math.round((Date.now() - time) / 60000));
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins} min ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours} hr ago`;
  const days = Math.round(hours / 24);
  if (days < 7) return `${days} day${days === 1 ? '' : 's'} ago`;
  return new Date(time).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

/* ------------------------------------------------------------------ */
/* Row -> app model mappers                                           */
/* ------------------------------------------------------------------ */

export function rowToAccount(row: Row): UserAccount {
  return {
    id: str(row.id),
    name: str(row.name, 'CollabLocal member'),
    phone: str(row.phone),
    role: normalizeRole(row.role),
    area: str(row.area, 'Vadodara'),
    verified: row.verified !== false,
    consumerPass: Boolean(row.consumerPass ?? row.consumer_pass),
    unlockedVendorIds: strArray(row.unlockedVendorIds ?? row.unlocked_vendor_ids),
    savedVendorIds: strArray(row.savedVendorIds ?? row.saved_vendor_ids),
    vendorId: optionalStr(row.vendorId ?? row.vendor_id),
    creatorId: optionalStr(row.creatorId ?? row.creator_id),
    profileComplete: Boolean(row.profileComplete ?? row.profile_complete),
    createdAt: optionalStr(row.createdAt ?? row.created_at),
  };
}

export function rowToVendor(row: Row): Vendor {
  const offers: VendorOffer[] = Array.isArray(row.offers)
    ? (row.offers as Row[]).map((offer, index) => ({
        id: str(offer.id, `off-${index}`),
        title: str(offer.title, 'Local offer'),
        detail: str(offer.detail),
        validUntil: optionalStr(offer.validUntil),
      }))
    : [];

  return {
    id: str(row.id),
    ownerUserId: optionalStr(row.owner_user_id),
    name: str(row.name, 'Local vendor'),
    category: str(row.category, 'Street Food'),
    description: str(row.description),
    area: str(row.area, 'Vadodara'),
    landmark: optionalStr(row.landmark),
    googleAddress: optionalStr(row.google_address),
    googlePlaceId: optionalStr(row.google_place_id),
    latitude: optionalNum(row.latitude),
    longitude: optionalNum(row.longitude),
    googleMapsUrl: optionalStr(row.google_maps_url),
    addressSource: normalizeAddressSource(row.address_source),
    city: str(row.city, 'Vadodara'),
    phone: str(row.phone),
    whatsapp: Boolean(row.whatsapp),
    instagram: optionalStr(row.instagram),
    rating: num(row.rating),
    reviews: Math.round(num(row.reviews)),
    priceLevel: normalizePriceLevel(row.price_level),
    image: str(row.image),
    gallery: strArray(row.gallery),
    verified: Boolean(row.verified),
    verificationLevel: normalizeVerification(row.verification_level),
    plus: Boolean(row.plus),
    plan: normalizePlan(row.plan),
    tags: strArray(row.tags),
    openTime: str(row.open_time, 'Timings not shared'),
    hours: normalizeTimeSlots(row.hours),
    informal: Boolean(row.informal),
    vendorType: normalizeVendorType(row.vendor_type),
    offers,
  };
}

export function rowToCreator(row: Row): Creator {
  return {
    id: str(row.id),
    ownerUserId: optionalStr(row.owner_user_id),
    name: str(row.name, 'Local creator'),
    niche: str(row.niche, 'Lifestyle & Home'),
    followers: Math.round(num(row.followers)),
    engagement: num(row.engagement),
    avgViews: optionalStr(row.avg_views),
    area: str(row.area, 'Vadodara'),
    instagram: str(row.instagram),
    facebook: optionalStr(row.facebook),
    youtube: optionalStr(row.youtube),
    phone: optionalStr(row.phone),
    image: str(row.image),
    bio: str(row.bio),
    growthPitch: optionalStr(row.growth_pitch),
    charges: optionalStr(row.charges),
    collabTypes: strArray(row.collab_types).map(normalizeCollabType),
    collabsDone: Math.round(num(row.collabs_done)),
    rating: optionalNum(row.rating),
    reviewCount: optionalNum(row.review_count),
    metricsSelfReported: row.metrics_self_reported !== false,
    categories: strArray(row.categories),
    plan: normalizeCreatorPlan(row.plan),
  };
}

export function rowToPost(row: Row): CollabPost {
  return {
    id: str(row.id),
    title: str(row.title),
    type: normalizeCollabType(row.type),
    category: str(row.category, 'Street Food'),
    area: str(row.area, 'Vadodara'),
    description: str(row.description),
    budget: optionalStr(row.budget),
    postedById: optionalStr(row.posted_by_id),
    postedByName: str(row.posted_by_name, 'CollabLocal member'),
    postedByRole: row.posted_by_role === 'creator' ? 'creator' : 'vendor',
    date: formatWhen(row.created_at),
    status: row.status === 'fulfilled' ? 'fulfilled' : 'open',
    requestCount: Math.round(num(row.request_count)),
  };
}

export function rowToRequest(row: Row): CollabRequest {
  return {
    id: str(row.id),
    postId: str(row.post_id, 'direct'),
    direction:
      row.direction === 'vendor_to_creator' || row.direction === 'creator_to_vendor'
        ? row.direction
        : 'post_reply',
    fromId: str(row.from_id),
    fromName: str(row.from_name, 'CollabLocal member'),
    fromRole: row.from_role === 'creator' ? 'creator' : 'vendor',
    toId: str(row.to_id),
    toName: str(row.to_name, 'CollabLocal member'),
    toRole: row.to_role === 'creator' ? 'creator' : 'vendor',
    collabType: normalizeCollabType(row.collab_type),
    budgetOrOffer: optionalStr(row.budget_or_offer),
    message: str(row.message),
    status: normalizeCollabStatus(row.status),
    date: formatWhen(row.created_at),
    vendorReviewed: Boolean(row.vendor_reviewed),
    creatorReviewed: Boolean(row.creator_reviewed),
  };
}

export function rowToReview(row: Row): Review {
  return {
    id: str(row.id),
    vendorId: str(row.vendor_id),
    targetId: optionalStr(row.target_id) ?? str(row.vendor_id),
    targetType: row.target_type === 'creator' ? 'creator' : 'vendor',
    author: str(row.author, 'Neighbour'),
    authorRole: row.author_role ? normalizeRole(row.author_role) : undefined,
    rating: Math.min(5, Math.max(1, Math.round(num(row.rating, 5)))),
    text: str(row.text),
    collabId: optionalStr(row.collab_id),
    date: formatWhen(row.created_at),
  };
}

/* ------------------------------------------------------------------ */
/* App model -> row payloads                                          */
/* ------------------------------------------------------------------ */

function vendorToRow(vendor: Vendor): Row {
  return {
    id: vendor.id,
    owner_user_id: vendor.ownerUserId ?? null,
    name: vendor.name,
    category: vendor.category,
    description: vendor.description,
    area: vendor.area,
    landmark: vendor.landmark ?? null,
    google_address: vendor.googleAddress ?? null,
    google_place_id: vendor.googlePlaceId ?? null,
    latitude: vendor.latitude ?? null,
    longitude: vendor.longitude ?? null,
    google_maps_url: vendor.googleMapsUrl ?? null,
    address_source: vendor.addressSource ?? null,
    city: vendor.city,
    phone: vendor.phone,
    whatsapp: Boolean(vendor.whatsapp),
    instagram: vendor.instagram ?? null,
    rating: vendor.rating,
    reviews: vendor.reviews,
    price_level: vendor.priceLevel,
    image: vendor.image,
    gallery: vendor.gallery ?? [],
    verified: vendor.verified,
    verification_level: vendor.verificationLevel ?? 'phone_verified',
    plus: vendor.plus,
    plan: vendor.plan ?? 'free',
    tags: vendor.tags,
    open_time: vendor.openTime,
    hours: vendor.hours ?? [],
    informal: vendor.informal,
    vendor_type: vendor.vendorType ?? null,
    offers: vendor.offers ?? [],
  };
}

function creatorToRow(creator: Creator): Row {
  return {
    id: creator.id,
    owner_user_id: creator.ownerUserId ?? null,
    name: creator.name,
    niche: creator.niche,
    followers: creator.followers,
    engagement: creator.engagement,
    avg_views: creator.avgViews ?? null,
    area: creator.area,
    instagram: creator.instagram,
    facebook: creator.facebook ?? null,
    youtube: creator.youtube ?? null,
    phone: creator.phone ?? null,
    image: creator.image,
    bio: creator.bio,
    growth_pitch: creator.growthPitch ?? null,
    charges: creator.charges ?? null,
    collab_types: creator.collabTypes ?? [],
    collabs_done: creator.collabsDone,
    rating: creator.rating ?? 0,
    review_count: creator.reviewCount ?? 0,
    metrics_self_reported: creator.metricsSelfReported ?? true,
    categories: creator.categories,
    plan: creator.plan ?? 'starter',
  };
}

/* ------------------------------------------------------------------ */
/* Backend probe + auth RPCs                                          */
/* ------------------------------------------------------------------ */

let cachedBackendFeatures: string[] = [];

/** Returns true only when the CollabLocal SQL migration is installed in Supabase. */
export async function probeBackend(): Promise<boolean> {
  if (!supabase) return false;
  try {
    const { data, error } = await supabase.rpc('collablocal_backend_status');
    if (error) return false;
    const status = (data ?? {}) as { ok?: boolean; features?: unknown };
    cachedBackendFeatures = Array.isArray(status.features) ? status.features.map(String) : [];
    return Boolean(status.ok);
  } catch {
    return false;
  }
}

/** True when the installed migration's status RPC advertises the feature. */
export function cloudSupportsFeature(feature: string): boolean {
  return cachedBackendFeatures.includes(feature);
}

export interface OtpRequestInput {
  mode: 'signup' | 'login';
  phone: string;
  name?: string;
  role?: UserRole;
  area?: string;
}

export interface OtpRequestResult {
  ok: boolean;
  challengeId?: string;
  devOtp?: string;
  error?: string;
}

export async function cloudRequestOtp(input: OtpRequestInput): Promise<OtpRequestResult> {
  if (!supabase) return { ok: false, error: 'Supabase is not configured.' };
  try {
    const { data, error } = await supabase.rpc('collablocal_send_otp', {
      p_phone: input.phone,
      p_purpose: input.mode,
      p_role: input.role ?? null,
      p_name: input.name ?? null,
      p_area: input.area ?? null,
    });
    if (error) return { ok: false, error: error.message };
    const result = (data ?? {}) as Row;
    if (!result.ok) return { ok: false, error: str(result.error, 'Could not send OTP. Please try again.') };
    return {
      ok: true,
      challengeId: str(result.challengeId),
      devOtp: str(result.devOtp),
    };
  } catch {
    return { ok: false, error: 'Could not reach the verification service. Please try again.' };
  }
}

export interface OtpVerifyResult {
  ok: boolean;
  account?: UserAccount;
  error?: string;
}

export async function cloudVerifyOtp(challengeId: string, code: string): Promise<OtpVerifyResult> {
  if (!supabase) return { ok: false, error: 'Supabase is not configured.' };
  try {
    const { data, error } = await supabase.rpc('collablocal_verify_otp', {
      p_challenge_id: challengeId,
      p_code: code,
    });
    if (error) return { ok: false, error: error.message };
    const result = (data ?? {}) as Row;
    if (!result.ok) return { ok: false, error: str(result.error, 'Incorrect OTP. Please try again.') };
    const accountRow = (result.account ?? {}) as Row;
    return { ok: true, account: rowToAccount(accountRow) };
  } catch {
    return { ok: false, error: 'Could not verify the OTP. Please try again.' };
  }
}

export async function cloudDeleteAccount(userId: string): Promise<CloudResult> {
  if (!supabase) return { error: null };
  try {
    const { data, error } = await supabase.rpc('collablocal_delete_account', { p_user_id: userId });
    if (error) return { error: error.message };
    const result = (data ?? {}) as Row;
    if (!result.ok) return { error: str(result.error, 'Could not delete this account. Please try again.') };
    return { error: null };
  } catch {
    return { error: 'Could not reach the account service. Please try again.' };
  }
}

/** Re-validates a cached session id after refresh and returns the fresh profile. */
export async function cloudGetAccount(
  userId: string,
): Promise<{ account?: UserAccount; error: string | null }> {
  if (!supabase) return { error: null };
  try {
    // Dedicated read RPC (migration v4). On an older v3 database it does not
    // exist yet, so fall back to an empty-patch profile call (same response shape).
    const read = cloudSupportsFeature('get-profile')
      ? await supabase.rpc('collablocal_get_profile', { p_user_id: userId })
      : await supabase.rpc('collablocal_update_profile', {
          p_user_id: userId,
          p_patch: {},
        });
    if (read.error) return { error: read.error.message };
    const result = (read.data ?? {}) as Row;
    if (!result.ok) return { error: str(result.error, 'Account not found.') };
    return { account: rowToAccount((result.account ?? {}) as Row), error: null };
  } catch {
    return { error: 'Could not reach the account service. Please try again.' };
  }
}

export async function cloudUpdateProfile(account: UserAccount): Promise<CloudResult> {
  if (!supabase) return { error: null };
  const { error } = await supabase.rpc('collablocal_update_profile', {
    p_user_id: account.id,
    p_patch: {
      name: account.name,
      area: account.area,
      consumerPass: account.consumerPass,
      unlockedVendorIds: account.unlockedVendorIds,
      savedVendorIds: account.savedVendorIds,
      vendorId: account.vendorId ?? null,
      creatorId: account.creatorId ?? null,
      profileComplete: account.profileComplete ?? false,
    },
  });
  return { error: error?.message ?? null };
}

/* ------------------------------------------------------------------ */
/* Marketplace data                                                   */
/* ------------------------------------------------------------------ */

export interface CloudData {
  vendors: Vendor[];
  creators: Creator[];
  posts: CollabPost[];
  requests: CollabRequest[];
  reviews: Review[];
  error: string | null;
}

export async function loadCloudData(): Promise<CloudData> {
  const empty: CloudData = { vendors: [], creators: [], posts: [], requests: [], reviews: [], error: null };
  if (!supabase) return empty;

  const [vendorRes, creatorRes, postRes, requestRes, reviewRes] = await Promise.all([
    supabase.from('vendors').select('*').order('created_at', { ascending: false }),
    supabase.from('creators').select('*').order('created_at', { ascending: false }),
    supabase.from('collab_posts').select('*').order('created_at', { ascending: false }),
    supabase.from('collab_requests').select('*').order('created_at', { ascending: false }),
    supabase.from('reviews').select('*').order('created_at', { ascending: false }),
  ]);

  const firstError = vendorRes.error || creatorRes.error || postRes.error || requestRes.error || reviewRes.error;

  return {
    vendors: rows(vendorRes.data).map(rowToVendor),
    creators: rows(creatorRes.data).map(rowToCreator),
    posts: rows(postRes.data).map(rowToPost),
    requests: rows(requestRes.data).map(rowToRequest),
    reviews: rows(reviewRes.data).map(rowToReview),
    error: firstError?.message ?? null,
  };
}

export async function cloudInsertVendor(vendor: Vendor): Promise<CloudResult> {
  if (!supabase) return { error: null };
  const { error } = await supabase.from('vendors').insert([vendorToRow(vendor)]);
  return { error: error?.message ?? null };
}

export async function cloudUpdateVendor(vendorId: string, patch: Partial<Vendor>): Promise<CloudResult> {
  if (!supabase) return { error: null };
  const payload: Row = {};
  if (patch.name !== undefined) payload.name = patch.name;
  if (patch.category !== undefined) payload.category = patch.category;
  if (patch.area !== undefined) payload.area = patch.area;
  if (patch.landmark !== undefined) payload.landmark = patch.landmark ?? null;
  if (patch.phone !== undefined) payload.phone = patch.phone;
  if (patch.whatsapp !== undefined) payload.whatsapp = Boolean(patch.whatsapp);
  if (patch.instagram !== undefined) payload.instagram = patch.instagram || null;
  if (patch.image !== undefined) payload.image = patch.image;
  if (patch.gallery !== undefined) payload.gallery = patch.gallery;
  if (patch.tags !== undefined) payload.tags = patch.tags;
  if (patch.offers !== undefined) payload.offers = patch.offers;
  if (patch.plus !== undefined) payload.plus = patch.plus;
  if (patch.plan !== undefined) payload.plan = patch.plan;
  if (patch.rating !== undefined) payload.rating = patch.rating;
  if (patch.reviews !== undefined) payload.reviews = patch.reviews;
  if (patch.verified !== undefined) payload.verified = patch.verified;
  if (patch.description !== undefined) payload.description = patch.description;
  if (patch.openTime !== undefined) payload.open_time = patch.openTime;
  if (patch.hours !== undefined) payload.hours = patch.hours;
  if (Object.keys(payload).length === 0) return { error: null };
  const { error } = await supabase.from('vendors').update(payload).eq('id', vendorId);
  return { error: error?.message ?? null };
}

export async function cloudInsertCreator(creator: Creator): Promise<CloudResult> {
  if (!supabase) return { error: null };
  const { error } = await supabase.from('creators').insert([creatorToRow(creator)]);
  return { error: error?.message ?? null };
}

export async function cloudUpdateCreator(creatorId: string, patch: Partial<Creator>): Promise<CloudResult> {
  if (!supabase) return { error: null };
  const payload: Row = {};
  if (patch.name !== undefined) payload.name = patch.name;
  if (patch.niche !== undefined) payload.niche = patch.niche;
  if (patch.followers !== undefined) payload.followers = patch.followers;
  if (patch.engagement !== undefined) payload.engagement = patch.engagement;
  if (patch.avgViews !== undefined) payload.avg_views = patch.avgViews ?? null;
  if (patch.area !== undefined) payload.area = patch.area;
  if (patch.instagram !== undefined) payload.instagram = patch.instagram;
  if (patch.facebook !== undefined) payload.facebook = patch.facebook || null;
  if (patch.youtube !== undefined) payload.youtube = patch.youtube || null;
  if (patch.phone !== undefined) payload.phone = patch.phone ?? null;
  if (patch.image !== undefined) payload.image = patch.image;
  if (patch.bio !== undefined) payload.bio = patch.bio;
  if (patch.growthPitch !== undefined) payload.growth_pitch = patch.growthPitch ?? null;
  if (patch.charges !== undefined) payload.charges = patch.charges ?? null;
  if (patch.collabTypes !== undefined) payload.collab_types = patch.collabTypes;
  if (patch.categories !== undefined) payload.categories = patch.categories;
  if (patch.plan !== undefined) payload.plan = patch.plan;
  if (Object.keys(payload).length === 0) return { error: null };
  const { error } = await supabase.from('creators').update(payload).eq('id', creatorId);
  return { error: error?.message ?? null };
}

export async function cloudInsertPost(post: CollabPost): Promise<CloudResult> {
  if (!supabase) return { error: null };
  const { error } = await supabase.from('collab_posts').insert([
    {
      id: post.id,
      title: post.title,
      type: post.type,
      category: post.category,
      area: post.area,
      description: post.description,
      budget: post.budget ?? null,
      posted_by_id: post.postedById ?? null,
      posted_by_name: post.postedByName,
      posted_by_role: post.postedByRole,
      status: post.status,
      request_count: post.requestCount,
    },
  ]);
  return { error: error?.message ?? null };
}

export async function cloudIncrementPostRequests(postId: string, requestCount: number): Promise<CloudResult> {
  if (!supabase) return { error: null };
  const { error } = await supabase
    .from('collab_posts')
    .update({ request_count: requestCount })
    .eq('id', postId);
  return { error: error?.message ?? null };
}

export async function cloudInsertRequest(request: CollabRequest): Promise<CloudResult> {
  if (!supabase) return { error: null };
  const { error } = await supabase.from('collab_requests').insert([
    {
      id: request.id,
      post_id: request.postId,
      direction: request.direction,
      from_id: request.fromId,
      from_name: request.fromName,
      from_role: request.fromRole,
      to_id: request.toId,
      to_name: request.toName,
      to_role: request.toRole,
      collab_type: request.collabType,
      budget_or_offer: request.budgetOrOffer ?? null,
      message: request.message,
      status: request.status,
      vendor_reviewed: Boolean(request.vendorReviewed),
      creator_reviewed: Boolean(request.creatorReviewed),
    },
  ]);
  return { error: error?.message ?? null };
}

export async function cloudUpdateRequest(
  requestId: string,
  patch: Partial<Pick<CollabRequest, 'status' | 'vendorReviewed' | 'creatorReviewed'>>,
): Promise<CloudResult> {
  if (!supabase) return { error: null };
  const payload: Row = {};
  if (patch.status !== undefined) payload.status = patch.status;
  if (patch.vendorReviewed !== undefined) payload.vendor_reviewed = patch.vendorReviewed;
  if (patch.creatorReviewed !== undefined) payload.creator_reviewed = patch.creatorReviewed;
  if (Object.keys(payload).length === 0) return { error: null };
  const { error } = await supabase.from('collab_requests').update(payload).eq('id', requestId);
  return { error: error?.message ?? null };
}

export async function cloudInsertReview(review: Review): Promise<CloudResult> {
  if (!supabase) return { error: null };
  const { error } = await supabase.from('reviews').insert([
    {
      id: review.id,
      vendor_id: review.vendorId,
      target_id: review.targetId ?? review.vendorId,
      target_type: review.targetType ?? 'vendor',
      author: review.author,
      author_role: review.authorRole ?? null,
      rating: review.rating,
      text: review.text,
      collab_id: review.collabId ?? null,
    },
  ]);
  return { error: error?.message ?? null };
}
