import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

const MIN_SEARCH_LENGTH = 2;
const MAX_SEARCH_RESULTS = 8;

export async function GET(request: NextRequest) {
  const query = request.nextUrl.searchParams.get("q")?.trim() ?? "";

  if (query.length < MIN_SEARCH_LENGTH) {
    return NextResponse.json([]);
  }

  const products = await prisma.product.findMany({
    where: {
      inStock: true,
      OR: [
        { name: { contains: query, mode: "insensitive" } },
        { description: { contains: query, mode: "insensitive" } },
        { category: { contains: query, mode: "insensitive" } },
      ],
    },
    orderBy: { createdAt: "desc" },
    take: MAX_SEARCH_RESULTS,
    select: {
      id: true,
      name: true,
      description: true,
      price: true,
      image: true,
      category: true,
    },
  });

  return NextResponse.json(products);
}
