import { create } from 'zustand';
import { ROLE_LABELS, type BackendMode,
  CollabPost,
  CollabRequest,
  CollabStatus,
  Creator,
  CreatorPlan,
  Review,
  UserAccount,
  UserRole,
  Vendor,
  VendorOffer,
  VendorPlan,
} from './types';
import {
  SEED_CREATORS,
  SEED_POSTS,
  SEED_REQUESTS,
  SEED_REVIEWS,
  SEED_VENDORS,
} from './seed';
import {
  cloudDeleteAccount,
  cloudGetAccount,
  cloudIncrementPostRequests,
  cloudInsertCreator,
  cloudInsertPost,
  cloudInsertRequest,
  cloudInsertReview,
  cloudInsertVendor,
  cloudRequestOtp,
  cloudUpdateCreator,
  cloudUpdateProfile,
  cloudUpdateRequest,
  cloudUpdateVendor,
  cloudVerifyOtp,
  isSupabaseConfigured,
  loadCloudData,
  probeBackend,
  type OtpRequestInput,
  type OtpRequestResult,
} from './supabase';
import {
  formatPhone,
  isValidIndianMobile,
  normalizePhone,
  normalizeRole,
} from './phone';

export type Page = 'discover' | 'creators' | 'collabs' | 'dashboard' | 'onboarding' | 'pricing' | 'profile';

/** Page the auth-first shell falls back to while signed out (auth gate hides it). */
export const GUEST_PAGE: Page = 'discover';

/** Every role sees only its own window of the product. */
export const ROLE_PAGES: Record<UserRole, Page[]> = {
  consumer: ['discover', 'dashboard', 'pricing', 'profile'],
  vendor: ['creators', 'collabs', 'dashboard', 'pricing', 'profile', 'onboarding'],
  creator: ['discover', 'collabs', 'dashboard', 'pricing', 'profile', 'onboarding'],
};

export function needsOnboarding(account: UserAccount | null): boolean {
  if (!account) return false;
  return (
    (account.role === 'vendor' && !account.vendorId) ||
    (account.role === 'creator' && !account.creatorId)
  );
}

export function defaultPageFor(account: UserAccount): Page {
  if (needsOnboarding(account)) return 'onboarding';
  return account.role === 'consumer' ? 'discover' : 'dashboard';
}

/** Resolves any requested page into a page the signed-in role is allowed to see. */
export function resolvePageForAccount(requested: Page, account: UserAccount | null): Page {
  if (!account) return GUEST_PAGE;
  if (needsOnboarding(account)) return 'onboarding';
  if (requested === 'onboarding') return defaultPageFor(account);
  if (!ROLE_PAGES[account.role].includes(requested)) return defaultPageFor(account);
  return requested;
}

function initialPageFor(account: UserAccount | null, savedPage?: Page): Page {
  if (!account) return GUEST_PAGE;
  if (savedPage) return resolvePageForAccount(savedPage, account);
  return defaultPageFor(account);
}

const STORAGE_KEY = 'collablocal_state_v1';

/** One mobile number = one registered role, forever. */
function alreadyRegisteredMessage(role: UserRole): string {
  return `This mobile number is already registered as a ${ROLE_LABELS[role]}. One number can hold only one role — please log in instead.`;
}

interface PersistedSlice {
  accounts: UserAccount[];
  account: UserAccount | null;
  page?: Page;
  vendors: Vendor[];
  creators: Creator[];
  posts: CollabPost[];
  requests: CollabRequest[];
  reviews: Review[];
}

interface PendingOtp {
  challengeId: string;
  code: string;
  mode: 'signup' | 'login';
  phone: string;
  name: string;
  role: UserRole;
  area: string;
  expiresAt: number;
  attempts: number;
}

export interface OtpVerifyResponse {
  ok: boolean;
  error?: string;
  account?: UserAccount;
}

function makeId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (char) => {
    const random = (Math.random() * 16) | 0;
    const value = char === 'x' ? random : (random & 0x3) | 0x8;
    return value.toString(16);
  });
}

function loadPersisted(): Partial<PersistedSlice> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Partial<PersistedSlice>;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function savePersisted(slice: PersistedSlice) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(slice));
  } catch {
    // Storage can be unavailable in private / restricted browsing modes.
  }
}

function mergeById<T extends { id: string }>(base: T[], cloud: T[]): T[] {
  const map = new Map<string, T>();
  base.forEach((item) => map.set(item.id, item));
  cloud.forEach((item) => map.set(item.id, item));
  return Array.from(map.values());
}

interface AppState {
  page: Page;
  setPage: (page: Page) => void;
  discoverQuery: string;
  setDiscoverQuery: (q: string) => void;

  authModal: { open: boolean; mode: 'login' | 'signup'; role: UserRole };
  openAuthModal: (mode?: 'login' | 'signup', role?: UserRole) => void;
  closeAuthModal: () => void;

  /** Confirmation dialog for the permanent exit (Yes deletes the account row). */
  exitPromptOpen: boolean;
  openExitPrompt: () => void;
  closeExitPrompt: () => void;

  /** Local-mode registered accounts. Never used to sign in when backend === 'supabase'. */
  accounts: UserAccount[];
  account: UserAccount | null;
  currentUser: () => UserAccount | null;

  backend: BackendMode;
  hydrated: boolean;
  loading: boolean;
  dataError: string | null;
  pendingOtp: PendingOtp | null;

  requestOtp: (input: OtpRequestInput) => Promise<OtpRequestResult>;
  verifyOtp: (challengeId: string, code: string) => Promise<OtpVerifyResponse>;
  logout: () => void;
  /** Permanent exit: removes the registered account (and linked profile rows) from the DB. */
  deleteAccount: () => Promise<{ ok: boolean; error?: string }>;

  vendors: Vendor[];
  creators: Creator[];
  posts: CollabPost[];
  requests: CollabRequest[];
  reviews: Review[];

  unlockVendorContact: (vendorId: string) => void;
  activateConsumerPass: () => void;
  setConsumerPass: (active: boolean) => void;
  toggleSaveVendor: (vendorId: string) => void;

  /** Editable account details. The registered mobile number is never part of this patch. */
  updateAccountProfile: (patch: { name?: string; area?: string }) => void;

  addVendor: (v: Omit<Vendor, 'id' | 'rating' | 'reviews'> & { id?: string }) => Vendor;
  addVendorOffer: (vendorId: string, offer: Omit<VendorOffer, 'id'>) => void;
  upgradeVendorPlan: (vendorId: string, plan: VendorPlan) => void;
  updateVendorProfile: (vendorId: string, patch: Partial<Vendor>) => void;

  addCreator: (c: Omit<Creator, 'id' | 'collabsDone'> & { id?: string }) => Creator;
  upgradeCreatorPlan: (creatorId: string, plan: CreatorPlan) => void;
  updateCreatorProfile: (creatorId: string, patch: Partial<Creator>) => void;

  addPost: (p: Omit<CollabPost, 'id' | 'date' | 'requestCount'>) => void;
  addRequest: (r: Omit<CollabRequest, 'id' | 'date' | 'status'>) => CollabRequest;
  updateRequestStatus: (requestId: string, status: CollabStatus) => void;
  addReview: (r: Omit<Review, 'id' | 'date'>) => { ok: boolean; error?: string };
  resetDemo: () => void;
}

const persisted = loadPersisted();

const initialAccounts = Array.isArray(persisted.accounts) ? persisted.accounts : [];
const initialAccount = persisted.account ?? null;
const initialSavedPage = typeof persisted.page === 'string' ? persisted.page : undefined;

function persistFromState(s: AppState) {
  savePersisted({
    accounts: s.backend === 'local' ? s.accounts : [],
    account: s.account,
    page: s.page,
    vendors: s.vendors,
    creators: s.creators,
    posts: s.posts,
    requests: s.requests,
    reviews: s.reviews,
  });
}

export const useApp = create<AppState>((set, get) => {
  const sync = (promise: Promise<{ error: string | null }>) => {
    if (get().backend !== 'supabase') return;
    void promise.then(({ error }) => {
      if (error) console.warn('[CollabLocal] Supabase sync skipped:', error);
    });
  };

  const updateAccount = (
    updater: (account: UserAccount) => UserAccount,
    syncCloud = true,
  ): UserAccount | null => {
    const current = get().account;
    if (!current) return null;
    const updated = updater(current);
    set((s) => ({
      account: updated,
      accounts:
        s.backend === 'local'
          ? s.accounts.map((u) => (u.id === updated.id ? updated : u))
          : s.accounts,
    }));
    persistFromState(get());
    if (syncCloud && get().backend === 'supabase') {
      void cloudUpdateProfile(updated).then(({ error }) => {
        if (error) console.warn('[CollabLocal] Supabase profile sync skipped:', error);
      });
    }
    return updated;
  };

  const activateAccount = (rawAccount: UserAccount) => {
    const account: UserAccount = {
      ...rawAccount,
      phone: formatPhone(rawAccount.phone),
      role: normalizeRole(rawAccount.role),
      verified: true,
      profileComplete: rawAccount.profileComplete ?? rawAccount.role === 'consumer',
    };
    set({ account, pendingOtp: null, authModal: { open: false, mode: 'signup', role: account.role } });
    persistFromState(get());
    return account;
  };

  return {
    page: initialPageFor(initialAccount, initialSavedPage),
    setPage: (requested) => {
      const { account } = get();

      if (!account) {
        set({ page: GUEST_PAGE, authModal: { open: true, mode: 'signup', role: 'consumer' } });
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }

      const page = resolvePageForAccount(requested, account);
      set({ page });
      persistFromState(get());
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    discoverQuery: '',
    setDiscoverQuery: (discoverQuery) => set({ discoverQuery }),

    authModal: { open: false, mode: 'signup', role: 'consumer' },
    openAuthModal: (mode = 'signup', role = 'consumer') => {
      if (get().account) return;
      set({ authModal: { open: true, mode, role: normalizeRole(role) } });
    },
    closeAuthModal: () =>
      set((s) => ({
        authModal: { ...s.authModal, open: false },
        pendingOtp: s.backend === 'local' ? null : s.pendingOtp,
      })),

    exitPromptOpen: false,
    openExitPrompt: () => {
      if (!get().account) return;
      set({ exitPromptOpen: true });
    },
    closeExitPrompt: () => set({ exitPromptOpen: false }),

    accounts: initialAccounts,
    account: initialAccount,
    currentUser: () => get().account,

    backend: 'local',
    hydrated: false,
    loading: isSupabaseConfigured,
    dataError: null,
    pendingOtp: null,

    requestOtp: async (input) => {
      const normalized = normalizePhone(input.phone);
      if (!normalized) {
        return { ok: false, error: 'Enter a valid 10-digit mobile number.' };
      }
      if (!isValidIndianMobile(normalized)) {
        return { ok: false, error: 'Enter a valid Indian mobile number starting with 6, 7, 8 or 9.' };
      }

      const mode = input.mode;
      if (mode === 'signup') {
        const name = (input.name ?? '').trim();
        if (name.length < 2) return { ok: false, error: 'Please enter your full name.' };
        if (!input.area?.trim()) return { ok: false, error: 'Please select your locality.' };
      }

      if (get().backend === 'supabase') {
        return cloudRequestOtp({
          mode,
          phone: normalized,
          name: input.name,
          role: normalizeRole(input.role),
          area: input.area,
        });
      }

      const existing = get().accounts.find((u) => normalizePhone(u.phone) === normalized);
      if (mode === 'signup' && existing) {
        return { ok: false, error: alreadyRegisteredMessage(existing.role) };
      }
      if (mode === 'login' && !existing) {
        return { ok: false, error: 'No account found for this number. Please register first.' };
      }

      const role: UserRole = mode === 'signup' ? normalizeRole(input.role) : existing!.role;
      const name = mode === 'signup' ? (input.name ?? '').trim() : existing!.name;
      const area = mode === 'signup' ? (input.area?.trim() || 'Alkapuri') : existing!.area;
      const code = String(Math.floor(100000 + Math.random() * 900000));
      const challengeId = makeId();

      set({
        pendingOtp: {
          challengeId,
          code,
          mode,
          phone: normalized,
          name,
          role,
          area,
          expiresAt: Date.now() + 5 * 60 * 1000,
          attempts: 0,
        },
      });

      return { ok: true, challengeId, devOtp: code };
    },

    verifyOtp: async (challengeId, rawCode) => {
      const code = rawCode.replace(/\D/g, '');
      if (code.length !== 6) return { ok: false, error: 'Enter the complete 6-digit OTP.' };

      if (get().backend === 'supabase') {
        const result = await cloudVerifyOtp(challengeId, code);
        if (!result.ok || !result.account) {
          return { ok: false, error: result.error ?? 'Could not verify the OTP. Please try again.' };
        }
        const account = activateAccount(result.account);
        return { ok: true, account };
      }

      const pending = get().pendingOtp;
      if (!pending || pending.challengeId !== challengeId) {
        return { ok: false, error: 'Verification session expired. Please request a new OTP.' };
      }
      if (Date.now() > pending.expiresAt) {
        set({ pendingOtp: null });
        return { ok: false, error: 'This OTP has expired. Please resend a new code.' };
      }
      if (pending.attempts >= 5) {
        return { ok: false, error: 'Too many incorrect attempts. Please resend a new OTP.' };
      }
      if (code !== pending.code) {
        const attempts = pending.attempts + 1;
        set({ pendingOtp: { ...pending, attempts } });
        return {
          ok: false,
          error: `Incorrect OTP. ${Math.max(0, 5 - attempts)} attempt${5 - attempts === 1 ? '' : 's'} remaining.`,
        };
      }

      if (pending.mode === 'signup') {
        const duplicate = get().accounts.find((u) => normalizePhone(u.phone) === pending.phone);
        if (duplicate) {
          return { ok: false, error: alreadyRegisteredMessage(duplicate.role) };
        }
        const created: UserAccount = {
          id: makeId(),
          name: pending.name,
          phone: formatPhone(pending.phone),
          role: pending.role,
          area: pending.area,
          verified: true,
          consumerPass: false,
          unlockedVendorIds: [],
          savedVendorIds: [],
          profileComplete: pending.role === 'consumer',
          createdAt: new Date().toISOString(),
        };
        set((s) => ({ accounts: [created, ...s.accounts] }));
        const account = activateAccount(created);
        return { ok: true, account };
      }

      const existing = get().accounts.find((u) => normalizePhone(u.phone) === pending.phone);
      if (!existing) {
        return { ok: false, error: 'No account found for this number. Please register first.' };
      }
      const account = activateAccount(existing);
      return { ok: true, account };
    },

    logout: () => {
      // Logout returns straight to the full-screen auth page (there is no Home page).
      set({
        account: null,
        page: GUEST_PAGE,
        pendingOtp: null,
        exitPromptOpen: false,
        authModal: { open: false, mode: 'signup', role: 'consumer' },
      });
      persistFromState(get());
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },

    deleteAccount: async () => {
      const account = get().account;
      if (!account) {
        set({ exitPromptOpen: false, page: GUEST_PAGE });
        return { ok: true };
      }

      const state = get();
      const vendor =
        state.vendors.find((v) => v.id === account.vendorId) ??
        state.vendors.find((v) => v.ownerUserId === account.id);
      const creator =
        state.creators.find((c) => c.id === account.creatorId) ??
        state.creators.find((c) => c.ownerUserId === account.id);

      // Cloud mode: delete the account row (and linked profile rows) through the
      // SECURITY DEFINER RPC. Nothing is cleared locally if Supabase rejects it.
      if (state.backend === 'supabase') {
        const { error } = await cloudDeleteAccount(account.id);
        if (error) return { ok: false, error };
      }

      const profileIds = new Set<string>(
        [vendor?.id, creator?.id].filter((value): value is string => Boolean(value)),
      );
      set((s) => ({
        accounts:
          s.backend === 'local' ? s.accounts.filter((u) => u.id !== account.id) : s.accounts,
        vendors: vendor ? s.vendors.filter((v) => v.id !== vendor.id) : s.vendors,
        creators: creator ? s.creators.filter((c) => c.id !== creator.id) : s.creators,
        requests: s.requests.filter(
          (r) => !profileIds.has(r.fromId) && !profileIds.has(r.toId),
        ),
        posts: s.posts.filter((p) => p.postedById !== account.id),
        reviews: s.reviews.filter((r) => !profileIds.has(r.targetId ?? r.vendorId)),
        account: null,
        page: GUEST_PAGE,
        pendingOtp: null,
        exitPromptOpen: false,
        authModal: { open: false, mode: 'signup', role: 'consumer' },
      }));
      persistFromState(get());
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return { ok: true };
    },

    vendors: Array.isArray(persisted.vendors) ? persisted.vendors : SEED_VENDORS,
    creators: Array.isArray(persisted.creators) ? persisted.creators : SEED_CREATORS,
    posts: Array.isArray(persisted.posts) ? persisted.posts : SEED_POSTS,
    requests: Array.isArray(persisted.requests) ? persisted.requests : SEED_REQUESTS,
    reviews: Array.isArray(persisted.reviews) ? persisted.reviews : SEED_REVIEWS,

    unlockVendorContact: (vendorId) => {
      if (!get().account) return;
      updateAccount((account) =>
        account.unlockedVendorIds.includes(vendorId)
          ? account
          : { ...account, unlockedVendorIds: [...account.unlockedVendorIds, vendorId] },
      );
    },

    activateConsumerPass: () => {
      if (!get().account) return;
      updateAccount((account) => ({ ...account, consumerPass: true }));
    },

    setConsumerPass: (active) => {
      if (!get().account) return;
      updateAccount((account) => ({ ...account, consumerPass: active }));
    },

    updateAccountProfile: (patch) => {
      const name = patch.name?.trim();
      const area = patch.area?.trim();
      if (name !== undefined && name.length < 2) return;
      updateAccount((account) => ({
        ...account,
        // Mobile number is intentionally immutable — one number, one role forever.
        name: name && name.length >= 2 ? name : account.name,
        area: area || account.area,
      }));
    },

    toggleSaveVendor: (vendorId) => {
      if (!get().account) return;
      updateAccount((account) => ({
        ...account,
        savedVendorIds: account.savedVendorIds.includes(vendorId)
          ? account.savedVendorIds.filter((id) => id !== vendorId)
          : [...account.savedVendorIds, vendorId],
      }));
    },

    addVendor: (v) => {
      const current = get().account;
      const newVendor: Vendor = {
        ...v,
        id: v.id ?? makeId(),
        ownerUserId: current?.id,
        rating: 0,
        reviews: 0,
        verificationLevel:
          v.verificationLevel ?? (v.googleAddress ? 'location_checked' : 'phone_verified'),
        plan: v.plan ?? 'free',
      };
      set((s) => ({
        vendors: [newVendor, ...s.vendors.filter((item) => item.id !== newVendor.id)],
      }));
      updateAccount((account) => ({
        ...account,
        role: 'vendor',
        vendorId: newVendor.id,
        area: newVendor.area,
        profileComplete: true,
      }));
      sync(cloudInsertVendor(newVendor));
      return newVendor;
    },

    addVendorOffer: (vendorId, offer) => {
      const target = get().vendors.find((v) => v.id === vendorId);
      if (!target) return;
      const offers = [{ ...offer, id: `off-${makeId()}` }, ...(target.offers ?? [])];
      set((s) => ({
        vendors: s.vendors.map((v) => (v.id === vendorId ? { ...v, offers } : v)),
      }));
      persistFromState(get());
      sync(cloudUpdateVendor(vendorId, { offers }));
    },

    upgradeVendorPlan: (vendorId, plan) => {
      const plus = plan !== 'free';
      set((s) => ({
        vendors: s.vendors.map((v) => (v.id === vendorId ? { ...v, plan, plus } : v)),
      }));
      persistFromState(get());
      sync(cloudUpdateVendor(vendorId, { plan, plus }));
    },

    updateVendorProfile: (vendorId, patch) => {
      const account = get().account;
      const target = get().vendors.find((v) => v.id === vendorId);
      if (!account || !target) return;
      if (target.ownerUserId && target.ownerUserId !== account.id && account.vendorId !== vendorId) return;
      if (!target.ownerUserId && account.vendorId !== vendorId) return;

      const safePatch: Partial<Vendor> = { ...patch };
      delete safePatch.id;
      delete safePatch.ownerUserId;
      delete safePatch.rating;
      delete safePatch.reviews;

      const updated: Vendor = { ...target, ...safePatch, id: target.id, ownerUserId: target.ownerUserId ?? account.id };
      // Keep the profile photo and gallery in sync when only `image` changes.
      if (safePatch.image !== undefined && safePatch.gallery === undefined) {
        const rest = (target.gallery ?? []).filter((item) => item !== target.image && item !== safePatch.image);
        updated.gallery = safePatch.image ? [safePatch.image, ...rest] : rest;
      }

      set((s) => ({
        vendors: s.vendors.map((v) => (v.id === vendorId ? updated : v)),
      }));
      if (safePatch.area && safePatch.area !== account.area) {
        updateAccount((current) => ({ ...current, area: safePatch.area ?? current.area }));
      }
      persistFromState(get());
      sync(cloudUpdateVendor(vendorId, safePatch));
    },

    addCreator: (c) => {
      const current = get().account;
      const newCreator: Creator = {
        ...c,
        id: c.id ?? makeId(),
        ownerUserId: current?.id,
        collabsDone: 0,
        rating: 0,
        reviewCount: 0,
        metricsSelfReported: true,
        plan: c.plan ?? 'starter',
      };
      set((s) => ({
        creators: [newCreator, ...s.creators.filter((item) => item.id !== newCreator.id)],
      }));
      updateAccount((account) => ({
        ...account,
        role: 'creator',
        creatorId: newCreator.id,
        area: newCreator.area,
        profileComplete: true,
      }));
      sync(cloudInsertCreator(newCreator));
      return newCreator;
    },

    upgradeCreatorPlan: (creatorId, plan) => {
      const account = get().account;
      const target = get().creators.find((c) => c.id === creatorId);
      if (!account || !target) return;
      if (target.id !== account.creatorId && target.ownerUserId !== account.id) return;
      const updated: Creator = { ...target, plan };
      set((s) => ({
        creators: s.creators.map((c) => (c.id === creatorId ? updated : c)),
      }));
      persistFromState(get());
      sync(cloudUpdateCreator(creatorId, { plan }));
    },

    updateCreatorProfile: (creatorId, patch) => {
      const account = get().account;
      const target = get().creators.find((c) => c.id === creatorId);
      if (!account || !target) return;
      if (target.id !== account.creatorId && target.ownerUserId !== account.id) return;

      const safePatch: Partial<Creator> = { ...patch };
      delete safePatch.id;
      delete safePatch.ownerUserId;
      delete safePatch.collabsDone;
      delete safePatch.rating;
      delete safePatch.reviewCount;

      const nextName = safePatch.name?.trim();
      const nextArea = safePatch.area?.trim();
      const updated: Creator = {
        ...target,
        ...safePatch,
        name: nextName && nextName.length >= 2 ? nextName : target.name,
        area: nextArea || target.area,
        id: target.id,
        ownerUserId: target.ownerUserId ?? account.id,
        image: safePatch.image !== undefined ? safePatch.image : target.image,
      };

      set((s) => ({
        creators: s.creators.map((c) => (c.id === creatorId ? updated : c)),
      }));
      updateAccount((current) => ({
        ...current,
        name: nextName && nextName.length >= 2 ? nextName : current.name,
        area: nextArea || current.area,
      }));
      persistFromState(get());
      sync(cloudUpdateCreator(creatorId, safePatch));
    },

    addPost: (p) => {
      const post: CollabPost = {
        ...p,
        id: makeId(),
        date: 'Just now',
        requestCount: 0,
      };
      set((s) => ({ posts: [post, ...s.posts] }));
      persistFromState(get());
      sync(cloudInsertPost(post));
    },

    addRequest: (r) => {
      const req: CollabRequest = {
        ...r,
        id: makeId(),
        status: 'pending',
        date: 'Just now',
      };
      set((s) => {
        const posts = s.posts.map((post) =>
          post.id === r.postId ? { ...post, requestCount: post.requestCount + 1 } : post,
        );
        return { requests: [req, ...s.requests], posts };
      });
      persistFromState(get());
      sync(cloudInsertRequest(req));
      if (r.postId !== 'direct') {
        const updated = get().posts.find((post) => post.id === r.postId);
        if (updated) sync(cloudIncrementPostRequests(updated.id, updated.requestCount));
      }
      return req;
    },

    updateRequestStatus: (requestId, status) => {
      const target = get().requests.find((request) => request.id === requestId);
      if (!target) return;
      const account = get().account;
      if (!account) return;

      // Only the signed-in side that is part of this collaboration can move it forward.
      const myVendor =
        account.role === 'vendor'
          ? get().vendors.find((v) => v.id === account.vendorId) ??
            get().vendors.find((v) => v.ownerUserId === account.id)
          : undefined;
      const myCreator =
        account.role === 'creator'
          ? get().creators.find((c) => c.id === account.creatorId) ??
            get().creators.find((c) => c.ownerUserId === account.id)
          : undefined;
      const myProfile = account.role === 'vendor' ? myVendor : account.role === 'creator' ? myCreator : undefined;
      if (!myProfile) return;

      const isSender =
        target.fromRole === account.role &&
        (target.fromId === myProfile.id || target.fromName === myProfile.name);
      const isReceiver =
        target.toRole === account.role &&
        (target.toId === myProfile.id || target.toName === myProfile.name);
      if (!isSender && !isReceiver) return;

      // Pending -> accepted/rejected is the receiving side's decision (works for both directions).
      if (target.status === 'pending' && (status === 'accepted' || status === 'rejected') && !isReceiver) return;
      if (status === 'completed' && target.status !== 'accepted') return;

      let creators = get().creators;
      if (target && target.status !== 'completed' && status === 'completed') {
        const creatorId = target.fromRole === 'creator' ? target.fromId : target.toId;
        creators = creators.map((creator) =>
          creator.id === creatorId ? { ...creator, collabsDone: creator.collabsDone + 1 } : creator,
        );
      }
      set((s) => ({
        requests: s.requests.map((request) =>
          request.id === requestId ? { ...request, status } : request,
        ),
        creators,
      }));
      persistFromState(get());
      sync(cloudUpdateRequest(requestId, { status }));
    },

    addReview: (r) => {
      const targetId = r.targetId ?? r.vendorId;
      const targetType = r.targetType ?? 'vendor';
      const authorRole = r.authorRole ?? get().account?.role;

      // Vendors and influencers can only rate/review each other after the
      // collaboration has been completed (ended) — never before.
      if (authorRole === 'vendor' || authorRole === 'creator') {
        if (!r.collabId) {
          return {
            ok: false,
            error: 'Ratings & reviews unlock only after your collaboration has ended.',
          };
        }
        const collab = get().requests.find((request) => request.id === r.collabId);
        if (!collab || collab.status !== 'completed') {
          return {
            ok: false,
            error: 'You can rate & review only after the collaboration has been marked completed.',
          };
        }
        const counterpartRole = authorRole === 'vendor' ? 'creator' : 'vendor';
        if (targetType !== counterpartRole) {
          return { ok: false, error: 'A collaboration review must be for your collab partner.' };
        }
        const counterpartId = collab.fromRole === counterpartRole ? collab.fromId : collab.toId;
        if (counterpartId && targetId !== counterpartId) {
          return { ok: false, error: 'This review does not match the completed collaboration.' };
        }
        const alreadyReviewed = authorRole === 'vendor' ? collab.vendorReviewed : collab.creatorReviewed;
        if (alreadyReviewed) {
          return { ok: false, error: 'You have already reviewed this collaboration.' };
        }
      }

      const newReview: Review = {
        ...r,
        targetId,
        targetType,
        id: makeId(),
        date: 'Just now',
      };
      set((s) => {
        const reviews = [newReview, ...s.reviews];

        const vendors = s.vendors.map((vendor) => {
          if (targetType !== 'vendor' || vendor.id !== targetId) return vendor;
          const count = vendor.reviews + 1;
          const avg = vendor.reviews > 0 ? (vendor.rating * vendor.reviews + r.rating) / count : r.rating;
          return { ...vendor, rating: Number(avg.toFixed(1)), reviews: count };
        });

        const creators = s.creators.map((creator) => {
          if (targetType !== 'creator' || creator.id !== targetId) return creator;
          const prevCount = creator.reviewCount ?? 0;
          const prevRating = creator.rating ?? 0;
          const count = prevCount + 1;
          const avg = prevCount > 0 ? (prevRating * prevCount + r.rating) / count : r.rating;
          return { ...creator, rating: Number(avg.toFixed(1)), reviewCount: count };
        });

        const requests = r.collabId
          ? s.requests.map((req) => {
              if (req.id !== r.collabId) return req;
              return targetType === 'creator'
                ? { ...req, vendorReviewed: true }
                : { ...req, creatorReviewed: true };
            })
          : s.requests;

        return { reviews, vendors, creators, requests };
      });
      persistFromState(get());
      sync(cloudInsertReview(newReview));

      const updatedVendor = get().vendors.find((vendor) => vendor.id === targetId);
      if (targetType === 'vendor' && updatedVendor) {
        sync(cloudUpdateVendor(updatedVendor.id, { rating: updatedVendor.rating, reviews: updatedVendor.reviews }));
      }
      const updatedRequest = r.collabId
        ? get().requests.find((request) => request.id === r.collabId)
        : undefined;
      if (updatedRequest) {
        sync(
          cloudUpdateRequest(updatedRequest.id, {
            vendorReviewed: updatedRequest.vendorReviewed,
            creatorReviewed: updatedRequest.creatorReviewed,
          }),
        );
      }
      return { ok: true };
    },

    resetDemo: () => {
      try {
        localStorage.removeItem(STORAGE_KEY);
      } catch {
        // ignore
      }
      set({
        accounts: [],
        account: null,
        pendingOtp: null,
        page: GUEST_PAGE,
        exitPromptOpen: false,
        authModal: { open: false, mode: 'signup', role: 'consumer' },
        vendors: SEED_VENDORS,
        creators: SEED_CREATORS,
        posts: SEED_POSTS,
        requests: SEED_REQUESTS,
        reviews: SEED_REVIEWS,
        dataError: null,
      });
    },
  };
});

let hydratePromise: Promise<void> | null = null;

async function doHydrate() {
  if (!isSupabaseConfigured) {
    useApp.setState({ backend: 'local', hydrated: true, loading: false });
    return;
  }

  const available = await probeBackend();
  if (!available) {
    useApp.setState({ backend: 'local', hydrated: true, loading: false });
    return;
  }

  const cloud = await loadCloudData();
  const state = useApp.getState();

  // Restore the signed-in session across page refreshes. In cloud mode the
  // cached profile id is re-validated against Supabase so a deleted account
  // cannot stay signed in, and the last page is kept if the role can see it.
  let restoredAccount: UserAccount | null = null;
  if (initialAccount?.id) {
    const restored = await cloudGetAccount(initialAccount.id);
    if (restored.account) {
      restoredAccount = restored.account;
    }
  }
  const restoredPage = restoredAccount
    ? initialPageFor(restoredAccount, initialSavedPage)
    : GUEST_PAGE;

  useApp.setState({
    backend: 'supabase',
    hydrated: true,
    loading: false,
    // Local-only demo accounts cannot sign in to the cloud backend; every
    // cloud session must be created through the Supabase OTP flow.
    accounts: [],
    account: restoredAccount,
    page: restoredPage,
    authModal: { open: false, mode: 'signup', role: 'consumer' },
    pendingOtp: null,
    vendors: mergeById(SEED_VENDORS, cloud.vendors),
    creators: mergeById(SEED_CREATORS, cloud.creators),
    posts: mergeById(SEED_POSTS, cloud.posts),
    requests: mergeById(SEED_REQUESTS, cloud.requests),
    reviews: mergeById(SEED_REVIEWS, cloud.reviews),
    dataError: cloud.error ?? state.dataError,
  });
  persistFromState(useApp.getState());
}

/** Probes Supabase once and hydrates marketplace data when the migration is installed. */
export function hydrateFromSupabase(): Promise<void> {
  if (!hydratePromise) hydratePromise = doHydrate();
  return hydratePromise;
}
