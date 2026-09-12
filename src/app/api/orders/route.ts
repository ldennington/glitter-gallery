import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  assertValidOrderTotal,
  calculateOrderTotal,
  PEAK_PROMO_CODE,
} from "@/lib/pricing";

interface OrderItemInput {
  productId: string;
  quantity: number;
  price: number;
}

interface CreateOrderBody {
  email: string;
  name: string;
  address: string;
  items: OrderItemInput[];
  promoCode?: string | null;
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as CreateOrderBody;

    if (
      !body.email ||
      !body.name ||
      !body.address ||
      !Array.isArray(body.items) ||
      body.items.length === 0
    ) {
      return NextResponse.json(
        { error: "Missing required order fields." },
        { status: 400 }
      );
    }

    const productIds = body.items.map((item) => item.productId);
    const products = await prisma.product.findMany({
      where: { id: { in: productIds }, inStock: true },
    });

    if (products.length !== new Set(productIds).size) {
      return NextResponse.json(
        { error: "One or more products are unavailable." },
        { status: 400 }
      );
    }

    const promoCode =
      body.promoCode?.trim().toUpperCase() === PEAK_PROMO_CODE
        ? PEAK_PROMO_CODE
        : null;

    const lines = body.items.map((item) => ({
      price: item.price,
      quantity: item.quantity,
    }));

    const total = calculateOrderTotal(lines, promoCode);
    assertValidOrderTotal(total);

    const order = await prisma.order.create({
      data: {
        email: body.email,
        name: body.name,
        address: body.address,
        total,
        status: "pending",
        items: {
          create: body.items.map((item) => ({
            productId: item.productId,
            quantity: item.quantity,
            price: item.price,
          })),
        },
      },
      include: { items: true },
    });

    return NextResponse.json(order, { status: 201 });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to create order.";
    const status = message.includes("Invalid order total") ? 422 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
