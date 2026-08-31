import { unstable_cache } from "next/cache";
import { prisma } from "@/lib/prisma";

export const getInStockProducts = unstable_cache(
  () =>
    prisma.product.findMany({
      where: { inStock: true },
      orderBy: { createdAt: "desc" },
    }),
  ["in-stock-products"],
  { revalidate: 60 }
);
