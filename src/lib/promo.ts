export type DiscountType = "PERCENT" | "FIXED";

/** The public shape of a promo code, safe to send to the browser. */
export interface PromoDetails {
  code: string;
  description: string;
  discountType: DiscountType;
  discountValue: number;
  minSubtotal: number | null;
}

/** A promo code as stored in the database. */
export interface PromoRecord extends PromoDetails {
  active: boolean;
  expiresAt: Date | null;
  maxRedemptions: number | null;
  redemptionCount: number;
}

export type PromoEvaluation =
  | { eligible: true; discount: number; total: number }
  | { eligible: false; reason: string; discount: 0; total: number };

const PROMO_CODE_PATTERN = /^[A-Z0-9_-]{1,32}$/;

export const INVALID_PROMO_CODE_MESSAGE = "That promo code isn't valid.";

export function normalizePromoCode(input: string): string {
  return input.trim().toUpperCase();
}

export function isWellFormedPromoCode(code: string): boolean {
  return PROMO_CODE_PATTERN.test(code);
}

export function toCents(amount: number): number {
  return Math.round(amount * 100);
}

export function fromCents(cents: number): number {
  return cents / 100;
}

export function formatPrice(amount: number): string {
  return `$${amount.toFixed(2)}`;
}

export function toPromoDetails(promo: PromoDetails): PromoDetails {
  return {
    code: promo.code,
    description: promo.description,
    discountType: promo.discountType,
    discountValue: promo.discountValue,
    minSubtotal: promo.minSubtotal,
  };
}

/** Short human-readable label, e.g. "10% off" or "$5.00 off". */
export function describeDiscount(
  promo: Pick<PromoDetails, "discountType" | "discountValue">
): string {
  return promo.discountType === "PERCENT"
    ? `${promo.discountValue}% off`
    : `${formatPrice(promo.discountValue)} off`;
}

/**
 * Returns why a stored promo code can't be redeemed right now, or null if it
 * can. Does not consider the order subtotal; see {@link evaluatePromo}.
 */
export function getPromoUnavailableReason(
  promo: PromoRecord,
  now: Date = new Date()
): string | null {
  if (!promo.active) {
    return INVALID_PROMO_CODE_MESSAGE;
  }
  if (promo.expiresAt && promo.expiresAt.getTime() <= now.getTime()) {
    return "That promo code has expired.";
  }
  if (
    promo.maxRedemptions !== null &&
    promo.redemptionCount >= promo.maxRedemptions
  ) {
    return "That promo code is no longer available.";
  }
  return null;
}

/** Discount in cents, never more than the subtotal. */
export function calculateDiscountCents(
  promo: Pick<PromoDetails, "discountType" | "discountValue">,
  subtotalCents: number
): number {
  if (subtotalCents <= 0 || promo.discountValue <= 0) {
    return 0;
  }

  const discountCents =
    promo.discountType === "PERCENT"
      ? Math.round((subtotalCents * Math.min(promo.discountValue, 100)) / 100)
      : toCents(promo.discountValue);

  return Math.min(discountCents, subtotalCents);
}

/** Applies a promo code to a subtotal (in dollars), enforcing any minimum. */
export function evaluatePromo(
  promo: PromoDetails,
  subtotal: number
): PromoEvaluation {
  const subtotalCents = toCents(subtotal);

  if (promo.minSubtotal !== null) {
    const minCents = toCents(promo.minSubtotal);
    if (subtotalCents < minCents) {
      const shortBy = fromCents(minCents - subtotalCents);
      return {
        eligible: false,
        reason: `Add ${formatPrice(shortBy)} more to use ${promo.code} (minimum order ${formatPrice(promo.minSubtotal)}).`,
        discount: 0,
        total: fromCents(subtotalCents),
      };
    }
  }

  const discountCents = calculateDiscountCents(promo, subtotalCents);
  return {
    eligible: true,
    discount: fromCents(discountCents),
    total: fromCents(subtotalCents - discountCents),
  };
}
