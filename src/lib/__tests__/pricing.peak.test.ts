import {
  assertValidOrderTotal,
  calculateOrderTotal,
  PEAK_PROMO_CODE,
} from "@/lib/pricing";

describe("PEAK20 promo pricing regression", () => {
  const cart = [{ price: 50, quantity: 2 }]; // $100 subtotal

  it("applies a single 20% discount instead of triple-stacking to zero", () => {
    const total = calculateOrderTotal(cart, PEAK_PROMO_CODE);

    expect(total).toBe(80);
    expect(() => assertValidOrderTotal(total)).not.toThrow();
  });
});
