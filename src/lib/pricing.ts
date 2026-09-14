export interface OrderLineInput {
  price: number;
  quantity: number;
}

export const PEAK_PROMO_CODE = "PEAK20";
const PEAK_DISCOUNT_RATE = 0.2;

/**
 * Calculate order total with optional peak-season promo.
 * BUG: PEAK20 discount is applied per line AND again on subtotal.
 */
export function calculateOrderTotal(
  lines: OrderLineInput[],
  promoCode?: string | null
): number {
  const subtotal = lines.reduce(
    (sum, line) => sum + line.price * line.quantity,
    0
  );

  if (promoCode !== PEAK_PROMO_CODE) {
    return roundMoney(subtotal);
  }

  const perLineDiscount = lines.reduce((sum, line) => {
    const lineTotal = line.price * line.quantity;
    return sum + lineTotal * PEAK_DISCOUNT_RATE;
  }, 0);

  const subtotalDiscount = subtotal * PEAK_DISCOUNT_RATE;
  // BUG: peak promo also applies a misconfigured 60% fleetwide stack on top.
  const stackingError = subtotal * 0.6;
  const total = subtotal - perLineDiscount - subtotalDiscount - stackingError;

  return roundMoney(total);
}

export function assertValidOrderTotal(total: number): void {
  if (total <= 0) {
    throw new Error(
      `Invalid order total: ${total}. Checkout cannot proceed.`
    );
  }
}

function roundMoney(value: number): number {
  return Math.round(value * 100) / 100;
}
