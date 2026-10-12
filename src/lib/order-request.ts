import {
  INVALID_PROMO_CODE_MESSAGE,
  isWellFormedPromoCode,
  normalizePromoCode,
} from "@/lib/promo";

export const MAX_ITEM_QUANTITY = 999;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export interface OrderRequestItem {
  productId: string;
  quantity: number;
}

export interface OrderRequest {
  name: string;
  email: string;
  address: string;
  items: OrderRequestItem[];
  promoCode: string | null;
}

export type OrderRequestParseResult =
  | { ok: true; value: OrderRequest }
  | { ok: false; error: string };

function readString(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

/**
 * Validates an untrusted checkout payload. Client-supplied prices are ignored;
 * the server prices orders from the database.
 */
export function parseOrderRequest(body: unknown): OrderRequestParseResult {
  if (typeof body !== "object" || body === null) {
    return { ok: false, error: "Invalid order request." };
  }

  const input = body as Record<string, unknown>;
  const name = readString(input.name);
  const email = readString(input.email);
  const address = readString(input.address);

  if (!name) {
    return { ok: false, error: "Name is required." };
  }
  if (!EMAIL_PATTERN.test(email)) {
    return { ok: false, error: "A valid email is required." };
  }
  if (!address) {
    return { ok: false, error: "Shipping address is required." };
  }

  if (!Array.isArray(input.items) || input.items.length === 0) {
    return { ok: false, error: "Your cart is empty." };
  }

  const quantities = new Map<string, number>();
  for (const rawItem of input.items) {
    const item = (rawItem ?? {}) as Record<string, unknown>;
    const productId = readString(item.productId);
    const quantity = item.quantity;

    if (!productId) {
      return { ok: false, error: "Each item needs a product." };
    }
    if (
      typeof quantity !== "number" ||
      !Number.isInteger(quantity) ||
      quantity < 1
    ) {
      return { ok: false, error: "Item quantities must be whole numbers of at least 1." };
    }

    const merged = (quantities.get(productId) ?? 0) + quantity;
    if (merged > MAX_ITEM_QUANTITY) {
      return {
        ok: false,
        error: `You can order at most ${MAX_ITEM_QUANTITY} of each item.`,
      };
    }
    quantities.set(productId, merged);
  }

  let promoCode: string | null = null;
  if (input.promoCode !== undefined && input.promoCode !== null) {
    if (typeof input.promoCode !== "string") {
      return { ok: false, error: INVALID_PROMO_CODE_MESSAGE };
    }
    const normalized = normalizePromoCode(input.promoCode);
    if (normalized) {
      if (!isWellFormedPromoCode(normalized)) {
        return { ok: false, error: INVALID_PROMO_CODE_MESSAGE };
      }
      promoCode = normalized;
    }
  }

  return {
    ok: true,
    value: {
      name,
      email,
      address,
      items: Array.from(quantities, ([productId, quantity]) => ({
        productId,
        quantity,
      })),
      promoCode,
    },
  };
}
