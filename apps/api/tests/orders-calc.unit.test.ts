import { describe, expect, it } from 'vitest';
import { AppError } from '../src/infra/errors.js';
import { calculateOrderTotals } from '../src/modules/orders/index.js';
import { redactAuditPayload } from '../src/modules/audit/index.js';

describe('calculateOrderTotals (§7.1, §7.2, §7.3)', () => {
  it('computes exact subtotal, qty, shipping, unique code, and grand total', () => {
    const totals = calculateOrderTotals(
      [
        { product_id: 'toko-mk-6', unit_price: 143000, qty: 1 },
        { product_id: 'toko-mk-1', unit_price: 26000, qty: 2 },
        { product_id: 'toko-pk-4', unit_price: 40000, qty: 1 },
        { product_id: 'toko-sh-1', unit_price: 21000, qty: 1 },
        { product_id: 'toko-ma-1', unit_price: 55000, qty: 1 }
      ],
      10000,
      194
    );

    expect(totals).toEqual({
      subtotal: 311000,
      total_qty: 6,
      shipping_fee: 10000,
      unique_code: 194,
      grand_total: 321194
    });
  });

  it('never silently treats missing price/qty as zero (§7.3)', () => {
    expect(() =>
      calculateOrderTotals([{ product_id: 'toko-mk-1', unit_price: null, qty: 2 }], 10000, 0)
    ).toThrowError(AppError);
  });
});

describe('redactAuditPayload (§5.8)', () => {
  it('redacts sensitive keys recursively', () => {
    const cleaned = redactAuditPayload({
      email: 'admin@tamansatwa.id',
      password: 'plain-password',
      nested: { refresh_token: 'secret-token', role: 'super_admin' }
    });
    expect(cleaned).toEqual({
      email: 'admin@tamansatwa.id',
      password: '[REDACTED]',
      nested: { refresh_token: '[REDACTED]', role: 'super_admin' }
    });
  });
});
