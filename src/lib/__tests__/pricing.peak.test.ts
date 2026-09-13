import {
  assertValidOrderTotal,
  calculateOrderTotal,
  PEAK_PROMO_CODE,
} from "@/lib/pricing";

describe("PEAK20 promo pricing", () => {
  it("applies a single 20% discount instead of triple-stacking", () => {
    const lines = [{ price: 50, quantity: 2 }]; // subtotal $100
    const total = calculateOrderTotal(lines, PEAK_PROMO_CODE);

    // Correct behavior: one 20% discount → $80.00
    expect(total).toBe(80);
  });

  it("produces a valid checkout total so orders API does not reject PEAK20 carts", () => {
    const lines = [{ price: 10, quantity: 2 }]; // subtotal $20
    const total = calculateOrderTotal(lines, PEAK_PROMO_CODE);

    expect(total).toBe(16);
    expect(() => assertValidOrderTotal(total)).not.toThrow();
  });
});
