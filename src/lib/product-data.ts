import { unstable_cache } from "next/cache";
import { prisma } from "@/lib/prisma";

const productCardSelect = {
  id: true,
  name: true,
  description: true,
  price: true,
  image: true,
  category: true,
} as const;

const productDetailSelect = {
  ...productCardSelect,
  inStock: true,
} as const;

const PRODUCT_REVALIDATE_SECONDS = 300;

export const getInStockProducts = unstable_cache(
  async () =>
    prisma.product.findMany({
      where: { inStock: true },
      orderBy: { createdAt: "desc" },
      select: productCardSelect,
    }),
  ["products", "in-stock"],
  { revalidate: PRODUCT_REVALIDATE_SECONDS },
);

export const getProductById = unstable_cache(
  async (id: string) =>
    prisma.product.findUnique({
      where: { id },
      select: productDetailSelect,
    }),
  ["products", "by-id"],
  { revalidate: PRODUCT_REVALIDATE_SECONDS },
);
