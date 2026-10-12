import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  INVALID_PROMO_CODE_MESSAGE,
  getPromoUnavailableReason,
  isWellFormedPromoCode,
  normalizePromoCode,
  toPromoDetails,
} from "@/lib/promo";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const rawCode = (body as { code?: unknown } | null)?.code;
  const code = typeof rawCode === "string" ? normalizePromoCode(rawCode) : "";
  if (!code) {
    return NextResponse.json({ error: "Enter a promo code." }, { status: 400 });
  }
  if (!isWellFormedPromoCode(code)) {
    return NextResponse.json(
      { error: INVALID_PROMO_CODE_MESSAGE },
      { status: 400 }
    );
  }

  const promo = await prisma.promoCode.findUnique({ where: { code } });
  if (!promo || !promo.active) {
    return NextResponse.json(
      { error: INVALID_PROMO_CODE_MESSAGE },
      { status: 404 }
    );
  }

  const unavailableReason = getPromoUnavailableReason(promo);
  if (unavailableReason) {
    return NextResponse.json({ error: unavailableReason }, { status: 422 });
  }

  return NextResponse.json(toPromoDetails(promo));
}
