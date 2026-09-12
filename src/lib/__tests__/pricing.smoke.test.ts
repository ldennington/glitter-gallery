import { calculateOrderTotal } from "@/lib/pricing";

describe("calculateOrderTotal smoke", () => {
  it("returns subtotal when no promo is applied", () => {
    const total = calculateOrderTotal([{ price: 10, quantity: 2 }]);
    expect(total).toBe(20);
  });
});
