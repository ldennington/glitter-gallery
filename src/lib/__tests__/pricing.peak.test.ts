import {
  assertValidOrderTotal,
  calculateOrderTotal,
  PEAK_PROMO_CODE,
} from "@/lib/pricing";

describe("PEAK20 promo pricing regression", () => {
  const typicalCart = [{ price: 10, quantity: 2 }]; // $20 subtotal

  it("applies a single 20% discount instead of stacking to zero", () => {
    const total = calculateOrderTotal(typicalCart, PEAK_PROMO_CODE);

    // PEAK20 should take 20% off once: $20 -> $16
    expect(total).toBe(16);
  });

  it("produces a total checkout can accept", () => {
    const total = calculateOrderTotal(typicalCart, PEAK_PROMO_CODE);

    expect(() => assertValidOrderTotal(total)).not.toThrow();
    expect(total).toBeGreaterThan(0);
  });
});
