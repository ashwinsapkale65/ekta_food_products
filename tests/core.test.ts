import { describe, expect, it } from 'vitest';
import { discountPercent, extractInclusiveTaxPaise, formatINR, rupeesToPaise } from '../src/shared/money';
import {
  hashPassword,
  hmacSha256Hex,
  sanitizeCsvCell,
  slugify,
  timingSafeStringEqual,
  verifyPassword,
} from '../src/worker/lib/security';

describe('Money & GST math (integer paise)', () => {
  it('converts rupees to integer paise cleanly', () => {
    expect(rupeesToPaise(149)).toBe(14900);
    expect(rupeesToPaise('119.50')).toBe(11950);
    expect(rupeesToPaise(-5)).toBe(0);
  });

  it('formats INR properly', () => {
    expect(formatINR(11900)).toBe('₹119');
    expect(formatINR(11950)).toBe('₹119.50');
  });

  it('computes discount percentage', () => {
    expect(discountPercent(15000, 12000)).toBe(20);
    expect(discountPercent(10000, 12000)).toBe(0);
  });

  it('extracts inclusive GST correctly', () => {
    // ₹105 inclusive of 5% GST -> ₹5 tax (500 paise)
    expect(extractInclusiveTaxPaise(10500, 500)).toBe(500);
    // ₹112 inclusive of 12% GST -> ₹12 tax (1200 paise)
    expect(extractInclusiveTaxPaise(11200, 1200)).toBe(1200);
  });
});

describe('Security helpers (Web Crypto)', () => {
  it('hashes and verifies passwords with per-user salt', async () => {
    const hash1 = await hashPassword('EktaPasta!2026');
    const hash2 = await hashPassword('EktaPasta!2026');
    expect(hash1).not.toBe(hash2);
    expect(await verifyPassword('EktaPasta!2026', hash1)).toBe(true);
    expect(await verifyPassword('WrongPass', hash1)).toBe(false);
  });

  it('computes deterministic HMAC-SHA256 signatures and compares in constant time', async () => {
    const sig = await hmacSha256Hex('test_secret', 'order_123|pay_456');
    const same = await hmacSha256Hex('test_secret', 'order_123|pay_456');
    const diff = await hmacSha256Hex('other_secret', 'order_123|pay_456');
    expect(await timingSafeStringEqual(sig, same)).toBe(true);
    expect(await timingSafeStringEqual(sig, diff)).toBe(false);
  });

  it('neutralizes CSV formula injection cells', () => {
    expect(sanitizeCsvCell('=CMD|calc')).toBe(`"'=CMD|calc"`);
    expect(sanitizeCsvCell('Normal "Name"')).toBe(`"Normal ""Name"""`);
  });

  it('slugifies titles safely', () => {
    expect(slugify('Classic Penne Rigate (500g)!')).toBe('classic-penne-rigate-500g');
  });
});
