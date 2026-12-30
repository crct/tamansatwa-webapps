export interface EscrowCalculationResult {
  deal_amount: number;
  rekber_fee: number;
  unique_code: number;
  total_transfer: number;
  seller_payout: number;
}

/**
 * Pure Rekber fee & transfer calculation (§7.1–§7.3).
 * Tiered platform fee:
 * - Deal < Rp 500.000 -> Rp 5.000
 * - Deal Rp 500.000 – Rp 2.000.000 -> Rp 10.000
 * - Deal > Rp 2.000.000 -> Rp 20.000
 */
export function calculateRekberFee(dealAmount: number): number {
  const safeDeal = Math.max(0, Math.trunc(dealAmount));
  if (safeDeal === 0) return 0;
  if (safeDeal < 500_000) return 5_000;
  if (safeDeal <= 2_000_000) return 10_000;
  return 20_000;
}

export function calculateEscrowAmounts(
  dealAmount: number,
  uniqueCode = 0
): EscrowCalculationResult {
  const safeDeal = Math.max(0, Math.trunc(dealAmount));
  const safeUnique = Math.min(999, Math.max(0, Math.trunc(uniqueCode)));
  const rekberFee = calculateRekberFee(safeDeal);

  return {
    deal_amount: safeDeal,
    rekber_fee: rekberFee,
    unique_code: safeUnique,
    total_transfer: safeDeal + rekberFee + safeUnique,
    seller_payout: safeDeal
  };
}
