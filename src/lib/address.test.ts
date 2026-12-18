import { describe, expect, it } from 'vitest';
import { buildGoogleMapsEmbedUrl, buildGoogleMapsUrl, getVendorAddress, hasVerifiedGoogleAddress } from './address';
import type { Vendor } from './types';

const baseVendor: Vendor = {
  id: 'v-test',
  name: 'Test Cart',
  category: 'Street Food',
  description: 'Test description for a local cart.',
  area: 'Akota',
  landmark: 'Near Akota Stadium Gate',
  city: 'Vadodara',
  phone: '+91 98250 12345',
  rating: 0,
  reviews: 0,
  priceLevel: 1,
  image: '',
  verified: true,
  plus: false,
  tags: [],
  openTime: '9 AM – 8 PM',
  informal: true,
};

describe('Google address helpers', () => {
  it('builds a Google Maps search URL from a plain address', () => {
    expect(buildGoogleMapsUrl('Akota Stadium, Vadodara')).toBe(
      'https://www.google.com/maps/search/?api=1&query=Akota%20Stadium%2C%20Vadodara',
    );
  });

  it('prefers place id and falls back to coordinates', () => {
    const withPlace = buildGoogleMapsUrl('Some address', 'place-123');
    expect(withPlace).toContain('query_place_id=place-123');

    const withCoords = buildGoogleMapsUrl('Some address', undefined, 22.293, 73.17);
    expect(withCoords).toContain('query=22.293,73.17');
  });

  it('builds a keyless Google Maps embed URL', () => {
    expect(buildGoogleMapsEmbedUrl('Akota, Vadodara')).toContain('output=embed');
    expect(buildGoogleMapsEmbedUrl('Akota, Vadodara', 22.29, 73.17)).toContain('q=22.29%2C73.17');
  });

  it('derives a fallback address for seed vendors without stored Google data', () => {
    const address = getVendorAddress(baseVendor);
    expect(address.address).toBe('Near Akota Stadium Gate, Akota, Vadodara, Gujarat, India');
    expect(address.mapsUrl).toContain('https://www.google.com/maps/search/?api=1');
    expect(hasVerifiedGoogleAddress(baseVendor)).toBe(false);
  });

  it('uses stored Google Places data when available', () => {
    const vendor: Vendor = {
      ...baseVendor,
      googleAddress: 'Akota Stadium, Akota, Vadodara, Gujarat 390020',
      googlePlaceId: 'ChIJ-test',
      latitude: 22.29,
      longitude: 73.17,
      addressSource: 'google_places',
    };
    const address = getVendorAddress(vendor);
    expect(address.address).toBe('Akota Stadium, Akota, Vadodara, Gujarat 390020');
    expect(address.source).toBe('google_places');
    expect(address.mapsUrl).toContain('query_place_id=ChIJ-test');
    expect(hasVerifiedGoogleAddress(vendor)).toBe(true);
  });
});
