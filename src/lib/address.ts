import type { AddressValue, Vendor } from './types';

/** Builds a canonical Google Maps deep link for any address string. */
export function buildGoogleMapsUrl(address: string, placeId?: string, latitude?: number, longitude?: number): string {
  const query = address.trim();
  if (placeId) {
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}&query_place_id=${encodeURIComponent(placeId)}`;
  }
  if (typeof latitude === 'number' && typeof longitude === 'number') {
    return `https://www.google.com/maps/search/?api=1&query=${latitude},${longitude}`;
  }
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}

/** Keyless Google Maps embed URL for a visual preview of the address. */
export function buildGoogleMapsEmbedUrl(address: string, latitude?: number, longitude?: number): string {
  const query =
    typeof latitude === 'number' && typeof longitude === 'number'
      ? `${latitude},${longitude}`
      : address.trim();
  return `https://maps.google.com/maps?q=${encodeURIComponent(query)}&z=15&hl=en&output=embed`;
}

/** Uses the vendor's stored Google address, or composes one from the seed data. */
export function getVendorAddress(vendor: Vendor): AddressValue {
  const seeded =
    vendor.googleAddress?.trim() ||
    [vendor.landmark, vendor.area, vendor.city, 'Gujarat, India'].filter(Boolean).join(', ');

  return {
    address: seeded,
    placeId: vendor.googlePlaceId,
    latitude: vendor.latitude,
    longitude: vendor.longitude,
    mapsUrl:
      vendor.googleMapsUrl ||
      buildGoogleMapsUrl(seeded, vendor.googlePlaceId, vendor.latitude, vendor.longitude),
    source: vendor.addressSource ?? 'seed',
  };
}

export function hasVerifiedGoogleAddress(vendor: Vendor): boolean {
  return Boolean(
    vendor.googleAddress ||
      vendor.googlePlaceId ||
      (typeof vendor.latitude === 'number' && typeof vendor.longitude === 'number'),
  );
}
