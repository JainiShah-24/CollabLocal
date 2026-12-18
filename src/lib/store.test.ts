import { beforeEach, describe, expect, it } from 'vitest';
import { GUEST_PAGE, ROLE_PAGES, resolvePageForAccount, useApp } from './store';
import {
  acceptedCollabsForProfile,
  completedCollabBetween,
  hasActiveCollabWith,
  pendingRequestsForProfile,
} from './collabs';
import { ROLE_NAV } from './navigation';

const signup = (role: 'consumer' | 'vendor' | 'creator' = 'consumer', phone = '9825012345', name = 'Test Member') =>
  useApp.getState().requestOtp({ mode: 'signup', phone, name, role, area: 'Gotri' });

async function completeSignup(role: 'consumer' | 'vendor' | 'creator' = 'consumer', phone = '9825012345', name = 'Test Member') {
  const sent = await signup(role, phone, name);
  expect(sent.ok).toBe(true);
  expect(sent.devOtp).toMatch(/^\d{6}$/);
  const verified = await useApp.getState().verifyOtp(sent.challengeId!, sent.devOtp!);
  expect(verified.ok).toBe(true);
  return verified;
}

function addTestVendor(name = 'Ramesh Flower Cart') {
  return useApp.getState().addVendor({
    name,
    category: 'Florist',
    description: 'Fresh marigold garlands every morning near Sursagar.',
    area: 'Old City',
    city: 'Vadodara',
    phone: '+91 98250 12345',
    priceLevel: 1,
    image: 'https://example.com/flower.jpg',
    verified: true,
    plus: false,
    tags: ['Garlands'],
    openTime: '6:00 AM – 10:00 AM',
    informal: true,
    googleAddress: 'Sursagar Lake East Gate, Old City, Vadodara, Gujarat 390001',
    googlePlaceId: 'place-xyz',
    latitude: 22.31,
    longitude: 73.18,
    googleMapsUrl: 'https://www.google.com/maps/search/?api=1&query=Sursagar',
    addressSource: 'google_places',
    vendorType: 'street_cart',
  });
}

function addTestCreator(name = 'Ishita Trivedi') {
  return useApp.getState().addCreator({
    name,
    niche: 'Wedding & Lifestyle Creator',
    followers: 31500,
    engagement: 9.2,
    area: 'Gotri',
    instagram: 'ishita.weddings',
    image: 'https://example.com/creator.jpg',
    bio: 'Wedding creator in Vadodara.',
    growthPitch: 'Bridal vendor reels tagging local businesses.',
    charges: '₹2,500 per reel',
    collabTypes: ['Barter', 'Paid'],
    categories: ['Florist'],
  });
}

describe('CollabLocal registration-first store', () => {
  beforeEach(() => {
    useApp.getState().resetDemo();
  });

  it('starts as a guest: no auto-login, no demo bypass and no Home page', () => {
    const state = useApp.getState();
    expect(state.account).toBeNull();
    expect(state.page).toBe(GUEST_PAGE);
    expect(state.backend).toBe('local');
  });

  it('blocks guests from every page and asks them to register instead', () => {
    useApp.getState().setPage('discover');
    let state = useApp.getState();
    expect(state.page).toBe(GUEST_PAGE);
    expect(state.authModal.open).toBe(true);
    expect(state.authModal.mode).toBe('signup');

    state.closeAuthModal();
    state.setPage('dashboard');
    state = useApp.getState();
    expect(state.page).toBe(GUEST_PAGE);
    expect(state.authModal.open).toBe(true);
  });

  it('rejects login for unregistered numbers and duplicate signup for registered numbers', async () => {
    const unknownLogin = await useApp.getState().requestOtp({ mode: 'login', phone: '9876543210' });
    expect(unknownLogin.ok).toBe(false);
    expect(unknownLogin.error).toMatch(/register first/i);

    await completeSignup('consumer', '9825012345', 'Priya Mehta');
    useApp.getState().logout();

    const duplicate = await signup('consumer', '9825012345', 'Someone Else');
    expect(duplicate.ok).toBe(false);
    expect(duplicate.error).toMatch(/already registered/i);
  });

  it('locks one mobile number to one role: a vendor number cannot register as creator or customer', async () => {
    await completeSignup('vendor', '9811122233', 'Meena Kansara');
    useApp.getState().logout();

    const asCreator = await signup('creator', '9811122233', 'Meena Kansara');
    expect(asCreator.ok).toBe(false);
    expect(asCreator.error).toMatch(/already registered as a Local Vendor/i);
    expect(asCreator.error).toMatch(/one role/i);

    const asConsumer = await signup('consumer', '9811122233', 'Meena Kansara');
    expect(asConsumer.ok).toBe(false);
    expect(asConsumer.error).toMatch(/already registered as a Local Vendor/i);

    // The same number can still log in and always comes back with its original role.
    const loginSent = await useApp.getState().requestOtp({ mode: 'login', phone: '9811122233' });
    expect(loginSent.ok).toBe(true);
    const loggedIn = await useApp.getState().verifyOtp(loginSent.challengeId!, loginSent.devOtp!);
    expect(loggedIn.ok).toBe(true);
    expect(loggedIn.account?.role).toBe('vendor');
    expect(useApp.getState().accounts).toHaveLength(1);
  });

  it('validates mobile numbers and signup details before sending an OTP', async () => {
    const badPhone = await useApp.getState().requestOtp({
      mode: 'signup',
      phone: '12345',
      name: 'Test Member',
      role: 'consumer',
      area: 'Gotri',
    });
    expect(badPhone.ok).toBe(false);

    const missingName = await useApp.getState().requestOtp({
      mode: 'signup',
      phone: '9825012345',
      name: 'A',
      role: 'consumer',
      area: 'Gotri',
    });
    expect(missingName.ok).toBe(false);
  });

  it('verifies the OTP, enforces wrong-code attempts, and logs in an existing account', async () => {
    const sent = await signup('consumer', '9825012345', 'Priya Mehta');
    expect(sent.ok).toBe(true);

    const wrong = await useApp.getState().verifyOtp(sent.challengeId!, '000000');
    expect(wrong.ok).toBe(false);
    expect(wrong.error).toMatch(/incorrect otp/i);

    const verified = await useApp.getState().verifyOtp(sent.challengeId!, sent.devOtp!);
    expect(verified.ok).toBe(true);
    expect(verified.account?.name).toBe('Priya Mehta');
    expect(verified.account?.role).toBe('consumer');
    expect(verified.account?.profileComplete).toBe(true);
    expect(useApp.getState().account?.phone).toBe('+91 98250 12345');

    useApp.getState().logout();
    expect(useApp.getState().account).toBeNull();
    expect(useApp.getState().page).toBe(GUEST_PAGE);

    const loginSent = await useApp.getState().requestOtp({ mode: 'login', phone: '9825012345' });
    expect(loginSent.ok).toBe(true);
    const loggedIn = await useApp.getState().verifyOtp(loginSent.challengeId!, loginSent.devOtp!);
    expect(loggedIn.ok).toBe(true);
    expect(loggedIn.account?.name).toBe('Priya Mehta');
    expect(useApp.getState().page).toBe('discover');
  });

  it('forces vendors through the onboarding form before any dashboard access', async () => {
    await completeSignup('vendor', '9825012345', 'Rameshbhai Patel');
    const state = useApp.getState();
    expect(state.account?.role).toBe('vendor');
    expect(state.account?.vendorId).toBeUndefined();
    expect(state.account?.profileComplete).toBe(false);

    state.setPage('onboarding');
    expect(useApp.getState().page).toBe('onboarding');
    state.setPage('dashboard');
    expect(useApp.getState().page).toBe('onboarding');

    const vendor = addTestVendor();

    const after = useApp.getState();
    expect(after.account?.vendorId).toBe(vendor.id);
    expect(after.account?.profileComplete).toBe(true);
    expect(after.vendors[0].name).toBe('Ramesh Flower Cart');
    expect(after.vendors[0].ownerUserId).toBe(after.account?.id);
    expect(after.vendors[0].googleAddress).toContain('Sursagar');

    after.setPage('dashboard');
    expect(useApp.getState().page).toBe('dashboard');

    // Completed vendors cannot be pushed back into onboarding; they see their live status there.
    after.setPage('onboarding');
    expect(useApp.getState().page).toBe('dashboard');
  });

  it('forces creators through the influencer form and keeps the customer flow separate', async () => {
    await completeSignup('creator', '9876543210', 'Ishita Trivedi');
    useApp.getState().setPage('dashboard');
    expect(useApp.getState().page).toBe('onboarding');

    const creator = addTestCreator();
    const after = useApp.getState();
    expect(after.account?.creatorId).toBe(creator.id);
    expect(after.account?.profileComplete).toBe(true);
    after.setPage('dashboard');
    expect(useApp.getState().page).toBe('dashboard');

    useApp.getState().logout();
    await completeSignup('consumer', '9123456789', 'Priya Mehta');
    useApp.getState().setPage('discover');
    expect(useApp.getState().page).toBe('discover');
    useApp.getState().setPage('onboarding');
    expect(useApp.getState().page).toBe('discover');
  });

  it('does not open the auth modal for an already signed-in member', async () => {
    await completeSignup('consumer');
    useApp.getState().openAuthModal('signup', 'vendor');
    expect(useApp.getState().authModal.open).toBe(false);
  });

  it('gives each role only its own page window and nav items (no Home anywhere)', async () => {
    const allNavIds = Object.values(ROLE_NAV).flatMap((items) => items.map((item) => item.id));
    expect(allNavIds).not.toContain('home');
    expect(allNavIds).not.toContain('onboarding');

    expect(ROLE_NAV.consumer.map((item) => item.id)).toEqual(['discover', 'dashboard', 'pricing', 'profile']);
    expect(ROLE_NAV.creator.map((item) => item.id)).toEqual([
      'profile',
      'dashboard',
      'discover',
      'collabs',
      'pricing',
    ]);
    expect(ROLE_NAV.vendor.map((item) => item.id)).toEqual([
      'dashboard',
      'profile',
      'creators',
      'collabs',
      'pricing',
    ]);

    // Customer window
    await completeSignup('consumer', '9825012345', 'Priya Mehta');
    const state = useApp.getState();
    expect(state.page).toBe('discover');
    for (const blocked of ['creators', 'collabs'] as const) {
      state.setPage(blocked);
      expect(useApp.getState().page).toBe('discover');
    }
    expect(ROLE_PAGES.consumer).not.toContain('creators');
    expect(ROLE_PAGES.consumer).not.toContain('collabs');
    useApp.getState().setPage('dashboard');
    expect(useApp.getState().page).toBe('dashboard');
    useApp.getState().setPage('profile');
    expect(useApp.getState().page).toBe('profile');
    useApp.getState().setPage('pricing');
    expect(useApp.getState().page).toBe('pricing');

    // Creator window: cannot open the influencer directory (no seeing other influencers)
    useApp.getState().logout();
    await completeSignup('creator', '9876543210', 'Ishita Trivedi');
    addTestCreator();
    useApp.getState().setPage('discover');
    expect(useApp.getState().page).toBe('discover');
    useApp.getState().setPage('collabs');
    expect(useApp.getState().page).toBe('collabs');
    useApp.getState().setPage('profile');
    expect(useApp.getState().page).toBe('profile');
    useApp.getState().setPage('creators');
    expect(useApp.getState().page).toBe('dashboard');
    expect(ROLE_PAGES.creator).not.toContain('creators');

    // Vendor window: no Discover, has Influencers directory
    useApp.getState().logout();
    await completeSignup('vendor', '9811122233', 'Meena Kansara');
    addTestVendor('Meena Crafts');
    useApp.getState().setPage('creators');
    expect(useApp.getState().page).toBe('creators');
    useApp.getState().setPage('collabs');
    expect(useApp.getState().page).toBe('collabs');
    useApp.getState().setPage('discover');
    expect(useApp.getState().page).toBe('dashboard');
    expect(ROLE_PAGES.vendor).not.toContain('discover');

    // Stale pages are also resolved for rendering
    const vendorAccount = useApp.getState().account!;
    expect(resolvePageForAccount('discover', vendorAccount)).toBe('dashboard');
  });

  it('lets members edit their profile but never their registered mobile number or role', async () => {
    const verified = await completeSignup('consumer', '9825012345', 'Priya Mehta');
    const originalPhone = verified.account!.phone;
    const originalId = verified.account!.id;

    useApp.getState().updateAccountProfile({ name: 'Priya Desai', area: 'Alkapuri' });
    let account = useApp.getState().account!;
    expect(account.name).toBe('Priya Desai');
    expect(account.area).toBe('Alkapuri');
    expect(account.phone).toBe(originalPhone);
    expect(account.id).toBe(originalId);
    expect(account.role).toBe('consumer');

    // Invalid names are ignored rather than corrupting the profile.
    useApp.getState().updateAccountProfile({ name: 'A' });
    account = useApp.getState().account!;
    expect(account.name).toBe('Priya Desai');
    expect(account.area).toBe('Alkapuri');

    // Persisted account records stay in sync and still contain the original number.
    const stored = useApp.getState().accounts.find((item) => item.id === originalId)!;
    expect(stored.name).toBe('Priya Desai');
    expect(stored.phone).toBe(originalPhone);
  });

  it('updates and removes an influencer photo, socials and custom niche', async () => {
    await completeSignup('creator', '9876543210', 'Ishita Trivedi');
    const creator = addTestCreator();

    useApp.getState().updateCreatorProfile(creator.id, {
      image: '',
      niche: 'Travel & Food Vlogger',
      facebook: 'https://facebook.com/ishitatravels',
      youtube: '@ishitatravels',
      area: 'Alkapuri',
    });
    let updated = useApp.getState().creators.find((item) => item.id === creator.id)!;
    expect(updated.image).toBe('');
    expect(updated.niche).toBe('Travel & Food Vlogger');
    expect(updated.facebook).toBe('https://facebook.com/ishitatravels');
    expect(updated.youtube).toBe('@ishitatravels');
    expect(updated.area).toBe('Alkapuri');
    expect(useApp.getState().account?.area).toBe('Alkapuri');

    // Photo can be added back after removal.
    useApp.getState().updateCreatorProfile(creator.id, { image: 'data:image/png;base64,abc' });
    updated = useApp.getState().creators.find((item) => item.id === creator.id)!;
    expect(updated.image).toBe('data:image/png;base64,abc');

    // Clearing socials removes them.
    useApp.getState().updateCreatorProfile(creator.id, { facebook: '', youtube: '' });
    updated = useApp.getState().creators.find((item) => item.id === creator.id)!;
    expect(updated.facebook).toBe('');
    expect(updated.youtube).toBe('');

    // A creator cannot edit someone else's profile.
    useApp.getState().updateCreatorProfile('c1', { name: 'Hijacked' });
    expect(useApp.getState().creators.find((item) => item.id === 'c1')?.name).not.toBe('Hijacked');
  });

  it('updates vendor profile details, flexible hours and removes/adds the business photo', async () => {
    await completeSignup('vendor', '9825012345', 'Rameshbhai Patel');
    const vendor = addTestVendor();

    const slots = [
      { fromHour: '6', fromMinute: '00', fromPeriod: 'AM' as const, toHour: '10', toMinute: '30', toPeriod: 'AM' as const },
      { fromHour: '5', fromMinute: '00', fromPeriod: 'PM' as const, toHour: '9', toMinute: '00', toPeriod: 'PM' as const },
    ];
    useApp.getState().updateVendorProfile(vendor.id, {
      name: 'Shree Ram Flower Cart',
      category: 'Pet Grooming',
      description: 'Fresh flowers and garlands for every festival in Vadodara.',
      hours: slots,
      openTime: '6:00 AM – 10:30 AM, 5:00 PM – 9:00 PM',
      image: '',
    });
    let updated = useApp.getState().vendors.find((item) => item.id === vendor.id)!;
    expect(updated.name).toBe('Shree Ram Flower Cart');
    expect(updated.category).toBe('Pet Grooming');
    expect(updated.hours).toHaveLength(2);
    expect(updated.openTime).toBe('6:00 AM – 10:30 AM, 5:00 PM – 9:00 PM');
    expect(updated.image).toBe('');
    expect(updated.gallery).not.toContain('https://example.com/flower.jpg');

    // Adding the photo back re-inserts it at the front of the gallery.
    useApp.getState().updateVendorProfile(vendor.id, { image: 'https://example.com/new.jpg' });
    updated = useApp.getState().vendors.find((item) => item.id === vendor.id)!;
    expect(updated.image).toBe('https://example.com/new.jpg');
    expect(updated.gallery?.[0]).toBe('https://example.com/new.jpg');

    // A vendor cannot edit someone else's listing.
    useApp.getState().updateVendorProfile('v1', { name: 'Hijacked Vendor' });
    expect(useApp.getState().vendors.find((item) => item.id === 'v1')?.name).not.toBe('Hijacked Vendor');
  });

  it('lets an influencer switch only between influencer plans', async () => {
    await completeSignup('creator', '9876543210', 'Ishita Trivedi');
    const creator = addTestCreator();
    expect(useApp.getState().creators.find((item) => item.id === creator.id)?.plan).toBe('starter');

    useApp.getState().upgradeCreatorPlan(creator.id, 'creator_pro');
    expect(useApp.getState().creators.find((item) => item.id === creator.id)?.plan).toBe('creator_pro');
    useApp.getState().upgradeCreatorPlan(creator.id, 'campaign');
    expect(useApp.getState().creators.find((item) => item.id === creator.id)?.plan).toBe('campaign');

    // Cannot change another creator's plan.
    useApp.getState().upgradeCreatorPlan('c1', 'campaign');
    const c1Plan = useApp.getState().creators.find((item) => item.id === 'c1')?.plan;
    expect(c1Plan).not.toBe('campaign');
  });

  it('shows only accepted collaborations on the Collabs page, for both request directions', async () => {
    await completeSignup('vendor', '9825012345', 'Rameshbhai Patel');
    const vendor = addTestVendor('Patel Flower Cart');
    useApp.getState().logout();
    await completeSignup('creator', '9876543210', 'Test Influencer');
    const creator = addTestCreator('Test Influencer');

    // Direction 1: vendor sends a request to the influencer.
    const vendorToCreator = useApp.getState().addRequest({
      postId: 'direct',
      direction: 'vendor_to_creator',
      fromId: vendor.id,
      fromName: vendor.name,
      fromRole: 'vendor',
      toId: creator.id,
      toName: creator.name,
      toRole: 'creator',
      collabType: 'Barter',
      budgetOrOffer: 'Free festive hamper',
      message: 'Would love a reel for our festive collection.',
    });
    // Direction 2: influencer sends a request to the vendor.
    const creatorToVendor = useApp.getState().addRequest({
      postId: 'direct',
      direction: 'creator_to_vendor',
      fromId: creator.id,
      fromName: creator.name,
      fromRole: 'creator',
      toId: vendor.id,
      toName: vendor.name,
      toRole: 'vendor',
      collabType: 'Paid',
      budgetOrOffer: '₹2,000 per reel',
      message: 'I would love to feature your cart in my next food trail.',
    });

    let requests = useApp.getState().requests;
    // Pending requests are not collaborations yet — they stay in the Dashboard.
    const vendorPending = pendingRequestsForProfile(requests, 'vendor', vendor.id, vendor.name).map((r) => r.id);
    expect(vendorPending).toContain(creatorToVendor.id);
    expect(vendorPending).toContain(vendorToCreator.id);
    const creatorPending = pendingRequestsForProfile(requests, 'creator', creator.id, creator.name).map((r) => r.id);
    expect(creatorPending).toContain(vendorToCreator.id);
    expect(creatorPending).toContain(creatorToVendor.id);
    expect(acceptedCollabsForProfile(requests, 'vendor', vendor.id, vendor.name)).toHaveLength(0);
    expect(acceptedCollabsForProfile(requests, 'creator', creator.id, creator.name)).toHaveLength(0);

    // The sender cannot accept their own outgoing request.
    useApp.getState().updateRequestStatus(creatorToVendor.id, 'accepted');
    requests = useApp.getState().requests;
    expect(requests.find((r) => r.id === creatorToVendor.id)?.status).toBe('pending');

    // Direction vendor -> creator: the influencer (receiver) accepts.
    useApp.getState().updateRequestStatus(vendorToCreator.id, 'accepted');
    requests = useApp.getState().requests;
    expect(requests.find((r) => r.id === vendorToCreator.id)?.status).toBe('accepted');
    expect(acceptedCollabsForProfile(requests, 'creator', creator.id, creator.name).map((r) => r.id)).toContain(
      vendorToCreator.id,
    );
    expect(acceptedCollabsForProfile(requests, 'vendor', vendor.id, vendor.name).map((r) => r.id)).toContain(
      vendorToCreator.id,
    );
    // The still-pending creator -> vendor request is not shown yet.
    expect(acceptedCollabsForProfile(requests, 'vendor', vendor.id, vendor.name).map((r) => r.id)).not.toContain(
      creatorToVendor.id,
    );

    // Direction creator -> vendor: sign back in as the vendor (the receiver) and accept.
    useApp.getState().logout();
    const vendorLogin = await useApp.getState().requestOtp({ mode: 'login', phone: '9825012345' });
    expect(vendorLogin.ok).toBe(true);
    const vendorSession = await useApp.getState().verifyOtp(vendorLogin.challengeId!, vendorLogin.devOtp!);
    expect(vendorSession.account?.role).toBe('vendor');

    useApp.getState().updateRequestStatus(creatorToVendor.id, 'accepted');
    requests = useApp.getState().requests;
    expect(acceptedCollabsForProfile(requests, 'vendor', vendor.id, vendor.name).map((r) => r.id)).toEqual(
      expect.arrayContaining([creatorToVendor.id, vendorToCreator.id]),
    );
    expect(acceptedCollabsForProfile(requests, 'creator', creator.id, creator.name).map((r) => r.id)).toEqual(
      expect.arrayContaining([creatorToVendor.id, vendorToCreator.id]),
    );

    // Rejected requests never appear for either side.
    const rejectedReq = useApp.getState().addRequest({
      postId: 'direct',
      direction: 'creator_to_vendor',
      fromId: creator.id,
      fromName: creator.name,
      fromRole: 'creator',
      toId: vendor.id,
      toName: vendor.name,
      toRole: 'vendor',
      collabType: 'Barter',
      message: 'One more idea that the vendor will reject.',
    });
    useApp.getState().updateRequestStatus(rejectedReq.id, 'rejected');
    requests = useApp.getState().requests;
    expect(requests.find((r) => r.id === rejectedReq.id)?.status).toBe('rejected');
    expect(acceptedCollabsForProfile(requests, 'vendor', vendor.id, vendor.name).map((r) => r.id)).not.toContain(
      rejectedReq.id,
    );
    expect(acceptedCollabsForProfile(requests, 'creator', creator.id, creator.name).map((r) => r.id)).not.toContain(
      rejectedReq.id,
    );

    // An unrelated signed-in member cannot change the status of these collabs.
    useApp.getState().logout();
    await completeSignup('consumer', '9123456789', 'Outsider Customer');
    useApp.getState().updateRequestStatus(vendorToCreator.id, 'rejected');
    expect(useApp.getState().requests.find((r) => r.id === vendorToCreator.id)?.status).toBe('accepted');
  });

  it('keeps seeded pending requests off the Collabs page and accepted/completed ones on it', () => {
    const { requests } = useApp.getState();
    // Vendor v1 has one pending (req-1), one accepted (req-2) and one completed (req-3).
    const vendorAccepted = acceptedCollabsForProfile(requests, 'vendor', 'v1', 'Ramesh Flower Cart').map((r) => r.id);
    expect(vendorAccepted).toContain('req-2');
    expect(vendorAccepted).toContain('req-3');
    expect(vendorAccepted).not.toContain('req-1');

    // Creator c3 has an accepted creator→vendor collab (req-4) and a completed one (req-3).
    const creatorAccepted = acceptedCollabsForProfile(requests, 'creator', 'c3', 'Ishita Trivedi').map((r) => r.id);
    expect(creatorAccepted).toContain('req-4');
    expect(creatorAccepted).toContain('req-3');
    expect(creatorAccepted).not.toContain('req-1');

    // A brand new profile sees none of the seeded collaborations.
    expect(acceptedCollabsForProfile(requests, 'vendor', 'brand-new-vendor', 'New Shop')).toHaveLength(0);
  });

  it('asks before exiting and keeps everything unchanged when the prompt is dismissed', async () => {
    await completeSignup('consumer', '9825012345', 'Priya Mehta');
    const accountId = useApp.getState().account?.id;

    useApp.getState().openExitPrompt();
    expect(useApp.getState().exitPromptOpen).toBe(true);

    // "No, stay as it is": only closes the dialog.
    useApp.getState().closeExitPrompt();
    const after = useApp.getState();
    expect(after.exitPromptOpen).toBe(false);
    expect(after.account?.id).toBe(accountId);
    expect(after.accounts).toHaveLength(1);
    expect(after.page).toBe('discover');
  });

  it('permanently deletes the registered account entry and returns to the auth page', async () => {
    await completeSignup('vendor', '9825012345', 'Rameshbhai Patel');
    const vendor = addTestVendor('Patel Flower Cart');
    useApp.getState().logout();

    await completeSignup('consumer', '9123456789', 'Other Member');
    useApp.getState().logout();

    const loginSent = await useApp.getState().requestOtp({ mode: 'login', phone: '9825012345' });
    expect(loginSent.ok).toBe(true);
    const session = await useApp.getState().verifyOtp(loginSent.challengeId!, loginSent.devOtp!);
    expect(session.account?.vendorId).toBe(vendor.id);

    const request = useApp.getState().addRequest({
      postId: 'direct',
      direction: 'creator_to_vendor',
      fromId: 'c-external',
      fromName: 'External Creator',
      fromRole: 'creator',
      toId: vendor.id,
      toName: vendor.name,
      toRole: 'vendor',
      collabType: 'Barter',
      message: 'Request tied to the vendor being deleted.',
    });

    // "Yes, delete & exit": removes the account row + linked profile and signs out.
    const result = await useApp.getState().deleteAccount();
    expect(result.ok).toBe(true);
    const after = useApp.getState();
    expect(after.account).toBeNull();
    expect(after.page).toBe(GUEST_PAGE);
    expect(after.exitPromptOpen).toBe(false);
    expect(after.accounts.map((u) => u.phone)).toEqual(['+91 91234 56789']);
    expect(after.vendors.some((v) => v.id === vendor.id)).toBe(false);
    expect(after.requests.some((r) => r.id === request.id)).toBe(false);

    // The deleted number is no longer registered, so it can register again (any role).
    const again = await useApp.getState().requestOtp({
      mode: 'signup',
      phone: '9825012345',
      name: 'Fresh Start',
      role: 'creator',
      area: 'Gotri',
    });
    expect(again.ok).toBe(true);
  });

  it('persists the signed-in session and current page for refresh restore', async () => {
    await completeSignup('consumer', '9825012345', 'Priya Mehta');
    useApp.getState().setPage('pricing');
    expect(useApp.getState().page).toBe('pricing');

    const saved = JSON.parse(localStorage.getItem('collablocal_state_v1') ?? '{}');
    expect(saved.account?.phone).toBe('+91 98250 12345');
    expect(saved.account?.role).toBe('consumer');
    expect(saved.page).toBe('pricing');

    // Logging out clears only the session; the account remains registered.
    useApp.getState().openExitPrompt();
    useApp.getState().logout();
    expect(useApp.getState().account).toBeNull();
    expect(useApp.getState().page).toBe(GUEST_PAGE);
    expect(useApp.getState().exitPromptOpen).toBe(false);
    expect(useApp.getState().accounts).toHaveLength(1);
    const afterLogout = JSON.parse(localStorage.getItem('collablocal_state_v1') ?? '{}');
    expect(afterLogout.account).toBeNull();

    const loginSent = await useApp.getState().requestOtp({ mode: 'login', phone: '9825012345' });
    const session = await useApp.getState().verifyOtp(loginSent.challengeId!, loginSent.devOtp!);
    expect(session.ok).toBe(true);
    expect(window.localStorage.getItem('collablocal_state_v1')).toContain('Priya Mehta');
  });

  it('unlocks vendor contact details only after a collab is accepted, and reviews only after it ends', async () => {
    await completeSignup('creator', '9876501234', 'Test Reviewer Nine');
    const creator = addTestCreator('Test Reviewer Nine');
    useApp.getState().logout();
    await completeSignup('vendor', '9825012345', 'Test Vendor Eight');
    const vendor = addTestVendor('Test Vendor Eight');

    const pending = useApp.getState().addRequest({
      postId: 'direct',
      direction: 'vendor_to_creator',
      fromId: vendor.id,
      fromName: vendor.name,
      fromRole: 'vendor',
      toId: creator.id,
      toName: creator.name,
      toRole: 'creator',
      collabType: 'Paid',
      message: 'Let us collaborate on a festive reel for the cart.',
    });

    // Pending request: contact stays locked and no review/rating is possible.
    expect(hasActiveCollabWith(useApp.getState().requests, 'creator', creator.id, creator.name, 'vendor', vendor.id, vendor.name)).toBe(false);
    expect(hasActiveCollabWith(useApp.getState().requests, 'vendor', vendor.id, vendor.name, 'creator', creator.id, creator.name)).toBe(false);
    const earlyReview = useApp.getState().addReview({
      vendorId: vendor.id,
      targetId: vendor.id,
      targetType: 'vendor',
      author: creator.name,
      authorRole: 'creator',
      rating: 5,
      text: 'Reviewing before acceptance should be rejected.',
      collabId: pending.id,
    });
    expect(earlyReview.ok).toBe(false);
    const directReview = useApp.getState().addReview({
      vendorId: vendor.id,
      targetId: vendor.id,
      targetType: 'vendor',
      author: creator.name,
      authorRole: 'creator',
      rating: 5,
      text: 'Direct profile review attempt without a collab.',
    });
    expect(directReview.ok).toBe(false);
    expect(useApp.getState().reviews.some((r) => r.text.startsWith('Direct profile review attempt'))).toBe(false);

    // Vendor cannot mark their own pending request complete; creator accepts it.
    useApp.getState().updateRequestStatus(pending.id, 'completed');
    expect(useApp.getState().requests.find((r) => r.id === pending.id)?.status).toBe('pending');
    useApp.getState().logout();
    const creatorLogin = await useApp.getState().requestOtp({ mode: 'login', phone: '9876501234' });
    const creatorSession = await useApp.getState().verifyOtp(creatorLogin.challengeId!, creatorLogin.devOtp!);
    expect(creatorSession.ok).toBe(true);
    useApp.getState().updateRequestStatus(pending.id, 'accepted');

    // Accepted: contact unlocks for both sides and the collab is ongoing.
    expect(hasActiveCollabWith(useApp.getState().requests, 'creator', creator.id, creator.name, 'vendor', vendor.id, vendor.name)).toBe(true);
    expect(hasActiveCollabWith(useApp.getState().requests, 'vendor', vendor.id, vendor.name, 'creator', creator.id, creator.name)).toBe(true);
    expect(completedCollabBetween(useApp.getState().requests, { role: 'creator', id: creator.id, name: creator.name }, { role: 'vendor', id: vendor.id, name: vendor.name })).toBeUndefined();
    const acceptedReview = useApp.getState().addReview({
      vendorId: vendor.id,
      targetId: vendor.id,
      targetType: 'vendor',
      author: creator.name,
      authorRole: 'creator',
      rating: 5,
      text: 'Reviewing an ongoing collab should be rejected.',
      collabId: pending.id,
    });
    expect(acceptedReview.ok).toBe(false);

    // Either side can end an ongoing collab, after which reviews unlock.
    useApp.getState().updateRequestStatus(pending.id, 'completed');
    expect(useApp.getState().requests.find((r) => r.id === pending.id)?.status).toBe('completed');
    expect(completedCollabBetween(useApp.getState().requests, { role: 'creator', id: creator.id, name: creator.name }, { role: 'vendor', id: vendor.id, name: vendor.name })?.id).toBe(pending.id);

    const finalReview = useApp.getState().addReview({
      vendorId: vendor.id,
      targetId: vendor.id,
      targetType: 'vendor',
      author: creator.name,
      authorRole: 'creator',
      rating: 5,
      text: 'Wonderful festive reel collaboration.',
      collabId: pending.id,
    });
    expect(finalReview.ok).toBe(true);
    expect(useApp.getState().reviews.some((r) => r.text === 'Wonderful festive reel collaboration.')).toBe(true);

    const duplicateReview = useApp.getState().addReview({
      vendorId: vendor.id,
      targetId: vendor.id,
      targetType: 'vendor',
      author: creator.name,
      authorRole: 'creator',
      rating: 4,
      text: 'Trying to review the same collab twice.',
      collabId: pending.id,
    });
    expect(duplicateReview.ok).toBe(false);
  });

  it('deduplicates identical request ids on the Collabs selector so cards never overlap', () => {
    const { requests } = useApp.getState();
    const accepted = requests.find((r) => r.id === 'req-2');
    expect(accepted).toBeTruthy();
    if (!accepted) return;
    const withDuplicate = [...requests, { ...accepted }];
    const result = acceptedCollabsForProfile(withDuplicate, 'vendor', 'v1', 'Ramesh Flower Cart').filter((r) => r.id === 'req-2');
    expect(result).toHaveLength(1);
  });
});
