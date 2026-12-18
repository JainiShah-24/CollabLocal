import { describe, expect, it } from 'vitest';
import {
  formatPhone,
  isValidIndianMobile,
  maskPhone,
  normalizePhone,
  routeForAccount,
} from './phone';

describe('phone helpers', () => {
  it('normalises formatted and +91 numbers to 10 digits', () => {
    expect(normalizePhone('+91 98250 12345')).toBe('9825012345');
    expect(normalizePhone('9825012345')).toBe('9825012345');
    expect(normalizePhone('98250')).toBe('');
  });

  it('validates Indian mobile numbers', () => {
    expect(isValidIndianMobile('9825012345')).toBe(true);
    expect(isValidIndianMobile('+91 91234 56789')).toBe(true);
    expect(isValidIndianMobile('5825012345')).toBe(false);
    expect(isValidIndianMobile('98250')).toBe(false);
  });

  it('formats and masks numbers for display', () => {
    expect(formatPhone('9825012345')).toBe('+91 98250 12345');
    expect(maskPhone('9825012345')).toBe('+91 98••• ••45');
  });

  it('routes verified accounts to the right landing page', () => {
    expect(routeForAccount({ role: 'consumer' })).toBe('discover');
    expect(routeForAccount({ role: 'vendor' })).toBe('onboarding');
    expect(routeForAccount({ role: 'vendor', vendorId: 'v-1' })).toBe('dashboard');
    expect(routeForAccount({ role: 'creator' })).toBe('onboarding');
    expect(routeForAccount({ role: 'creator', creatorId: 'c-1' })).toBe('dashboard');
  });
});
