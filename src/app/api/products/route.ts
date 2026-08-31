import { NextResponse } from "next/server";
import { getInStockProducts } from "@/lib/products";

export async function GET() {
  const products = await getInStockProducts();
  return NextResponse.json(products);
}
