export interface OrderLineInput {
  price: number;
  quantity: number;
}

export const PEAK_PROMO_CODE = "PEAK20";
const PEAK_DISCOUNT_RATE = 0.2;

/**
 * Calculate order total with optional peak-season promo.
 * PEAK20 applies a single 20% discount on the cart subtotal.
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

  const total = subtotal * (1 - PEAK_DISCOUNT_RATE);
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
