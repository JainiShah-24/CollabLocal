import { describe, expect, it } from 'vitest';
import { rowToAccount, rowToCreator, rowToVendor } from './supabase';

describe('Supabase row mappers', () => {
  it('maps a vendor row including Google address columns', () => {
    const vendor = rowToVendor({
      id: 'v-cloud',
      owner_user_id: 'u-1',
      name: 'Cloud Cart',
      category: 'Florist',
      description: 'Fresh flowers',
      area: 'Old City',
      landmark: 'Near lake',
      google_address: 'Sursagar Lake, Old City, Vadodara',
      google_place_id: 'place-1',
      latitude: 22.31,
      longitude: 73.18,
      google_maps_url: 'https://www.google.com/maps/search/?api=1&query=Sursagar',
      address_source: 'google_places',
      city: 'Vadodara',
      phone: '+91 98250 12345',
      whatsapp: true,
      rating: 4.5,
      reviews: 10,
      price_level: 2,
      image: 'https://example.com/a.jpg',
      verified: true,
      verification_level: 'location_checked',
      plus: false,
      tags: ['Garlands'],
      open_time: '6 AM – 10 AM',
      informal: true,
      vendor_type: 'street_cart',
      offers: [{ id: 'o1', title: 'Offer', detail: 'Detail' }],
    });

    expect(vendor.googleAddress).toBe('Sursagar Lake, Old City, Vadodara');
    expect(vendor.googlePlaceId).toBe('place-1');
    expect(vendor.latitude).toBe(22.31);
    expect(vendor.addressSource).toBe('google_places');
    expect(vendor.ownerUserId).toBe('u-1');
    expect(vendor.offers).toHaveLength(1);
    expect(vendor.verificationLevel).toBe('location_checked');
  });

  it('maps profile rows from RPC responses', () => {
    const account = rowToAccount({
      id: 'u-1',
      name: 'Priya',
      phone: '+91 98250 12345',
      role: 'creator',
      area: 'Gotri',
      verified: true,
      consumerPass: false,
      unlockedVendorIds: ['v1'],
      savedVendorIds: ['v1', 'v2'],
      creatorId: 'c-1',
      profileComplete: true,
      createdAt: '2026-12-15T09:00:00.000Z',
    });

    expect(account.role).toBe('creator');
    expect(account.creatorId).toBe('c-1');
    expect(account.profileComplete).toBe(true);
    expect(account.savedVendorIds).toEqual(['v1', 'v2']);
  });

  it('maps creator rows and defaults unknown roles safely', () => {
    const creator = rowToCreator({
      id: 'c-1',
      name: 'Ishita',
      niche: 'Wedding & Lifestyle Creator',
      followers: '31500',
      engagement: '9.2',
      area: 'Gotri',
      instagram: 'ishita.weddings',
      collab_types: ['Barter', 'Paid'],
      categories: ['Florist'],
      rating: 5,
      review_count: 3,
    });
    expect(creator.followers).toBe(31500);
    expect(creator.engagement).toBe(9.2);
    expect(creator.collabTypes).toEqual(['Barter', 'Paid']);

    const account = rowToAccount({ id: 'u-x', phone: '9825012345', role: 'unknown' });
    expect(account.role).toBe('consumer');
  });
});
