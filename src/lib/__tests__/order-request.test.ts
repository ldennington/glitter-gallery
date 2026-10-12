import { MAX_ITEM_QUANTITY, parseOrderRequest } from "@/lib/order-request";

const valid = {
  name: " Sparkle Fan ",
  email: "fan@example.com",
  address: "123 Sparkle St\nSan Francisco, CA 94107",
  items: [{ productId: "silver-moon-dust", quantity: 2, price: 0.01 }],
};

describe("parseOrderRequest", () => {
  it("accepts a valid request and ignores client-supplied prices", () => {
    expect(parseOrderRequest(valid)).toEqual({
      ok: true,
      value: {
        name: "Sparkle Fan",
        email: "fan@example.com",
        address: "123 Sparkle St\nSan Francisco, CA 94107",
        items: [{ productId: "silver-moon-dust", quantity: 2 }],
        promoCode: null,
      },
    });
  });

  it("normalizes the promo code", () => {
    const result = parseOrderRequest({ ...valid, promoCode: " sparkle10 " });
    expect(result.ok && result.value.promoCode).toBe("SPARKLE10");
  });

  it("treats a blank promo code as no promo code", () => {
    const result = parseOrderRequest({ ...valid, promoCode: "   " });
    expect(result.ok && result.value.promoCode).toBeNull();
  });

  it("rejects malformed promo codes", () => {
    expect(parseOrderRequest({ ...valid, promoCode: "NOT VALID!" })).toEqual({
      ok: false,
      error: "That promo code isn't valid.",
    });
    expect(parseOrderRequest({ ...valid, promoCode: 42 }).ok).toBe(false);
  });

  it("merges duplicate products", () => {
    const result = parseOrderRequest({
      ...valid,
      items: [
        { productId: "a", quantity: 1 },
        { productId: "b", quantity: 1 },
        { productId: "a", quantity: 2 },
      ],
    });
    expect(result.ok && result.value.items).toEqual([
      { productId: "a", quantity: 3 },
      { productId: "b", quantity: 1 },
    ]);
  });

  it("requires name, a valid email, an address, and items", () => {
    expect(parseOrderRequest({ ...valid, name: " " }).ok).toBe(false);
    expect(parseOrderRequest({ ...valid, email: "nope" }).ok).toBe(false);
    expect(parseOrderRequest({ ...valid, address: "" }).ok).toBe(false);
    expect(parseOrderRequest({ ...valid, items: [] }).ok).toBe(false);
    expect(parseOrderRequest(null).ok).toBe(false);
  });

  it("rejects invalid quantities", () => {
    for (const quantity of [0, -1, 1.5, "2"]) {
      expect(
        parseOrderRequest({
          ...valid,
          items: [{ productId: "a", quantity }],
        }).ok
      ).toBe(false);
    }
    expect(
      parseOrderRequest({
        ...valid,
        items: [{ productId: "a", quantity: MAX_ITEM_QUANTITY + 1 }],
      }).ok
    ).toBe(false);
  });
});
