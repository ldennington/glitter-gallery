import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

const SEARCH_RESULT_LIMIT = 10;

export async function GET(request: NextRequest) {
  const query = request.nextUrl.searchParams.get("q")?.trim() ?? "";

  if (!query) {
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
    select: {
      id: true,
      name: true,
      description: true,
      price: true,
      image: true,
      category: true,
    },
    take: SEARCH_RESULT_LIMIT,
  });

  return NextResponse.json(products);
}
