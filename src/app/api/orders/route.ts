import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { parseOrderRequest } from "@/lib/order-request";
import {
  INVALID_PROMO_CODE_MESSAGE,
  evaluatePromo,
  fromCents,
  getPromoUnavailableReason,
  toCents,
} from "@/lib/promo";

class OrderError extends Error {
  constructor(
    message: string,
    readonly status: number = 400,
    readonly promoCodeRejected: boolean = false
  ) {
    super(message);
  }
}

class PromoCodeError extends OrderError {
  constructor(message: string, status: number = 400) {
    super(message, status, true);
  }
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid order request." }, { status: 400 });
  }

  const parsed = parseOrderRequest(body);
  if (!parsed.ok) {
    return NextResponse.json({ error: parsed.error }, { status: 400 });
  }
  const { name, email, address, items, promoCode } = parsed.value;

  try {
    const order = await prisma.$transaction(async (tx) => {
      const products = await tx.product.findMany({
        where: {
          id: { in: items.map((item) => item.productId) },
          inStock: true,
        },
        select: { id: true, price: true },
      });
      const priceById = new Map(products.map((p) => [p.id, p.price]));

      if (items.some((item) => !priceById.has(item.productId))) {
        throw new OrderError(
          "Some items in your cart are no longer available.",
          409
        );
      }

      const lineItems = items.map((item) => ({
        productId: item.productId,
        quantity: item.quantity,
        price: priceById.get(item.productId)!,
      }));
      const subtotalCents = lineItems.reduce(
        (sum, item) => sum + toCents(item.price) * item.quantity,
        0
      );
      const subtotal = fromCents(subtotalCents);

      let discount = 0;
      let total = subtotal;
      let promoCodeId: string | null = null;

      if (promoCode) {
        const promo = await tx.promoCode.findUnique({
          where: { code: promoCode },
        });
        if (!promo) {
          throw new PromoCodeError(INVALID_PROMO_CODE_MESSAGE);
        }

        const unavailableReason = getPromoUnavailableReason(promo);
        if (unavailableReason) {
          throw new PromoCodeError(unavailableReason);
        }

        const evaluation = evaluatePromo(promo, subtotal);
        if (!evaluation.eligible) {
          throw new PromoCodeError(evaluation.reason);
        }

        // Conditional increment so concurrent checkouts can't exceed the limit.
        const claimed = await tx.promoCode.updateMany({
          where: {
            id: promo.id,
            active: true,
            OR: [
              { maxRedemptions: null },
              {
                redemptionCount: {
                  lt: prisma.promoCode.fields.maxRedemptions,
                },
              },
            ],
          },
          data: { redemptionCount: { increment: 1 } },
        });
        if (claimed.count === 0) {
          throw new PromoCodeError(
            "That promo code is no longer available.",
            409
          );
        }

        discount = evaluation.discount;
        total = evaluation.total;
        promoCodeId = promo.id;
      }

      return tx.order.create({
        data: {
          name,
          email,
          address,
          subtotal,
          discount,
          total,
          promoCodeId,
          items: { create: lineItems },
        },
        select: { id: true, subtotal: true, discount: true, total: true },
      });
    });

    return NextResponse.json(order, { status: 201 });
  } catch (error) {
    if (error instanceof OrderError) {
      return NextResponse.json(
        {
          error: error.message,
          ...(error.promoCodeRejected && { promoCodeRejected: true }),
        },
        { status: error.status }
      );
    }
    console.error("Failed to create order", error);
    return NextResponse.json(
      { error: "We couldn't place your order. Please try again." },
      { status: 500 }
    );
  }
}
