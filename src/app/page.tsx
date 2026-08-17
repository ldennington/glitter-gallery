import { prisma } from "@/lib/prisma";
import ProductCard from "@/components/ProductCard";
import { unstable_cache } from "next/cache";

export const dynamic = "force-dynamic";

const getInStockProducts = unstable_cache(
  () =>
    prisma.product.findMany({
      where: { inStock: true },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        name: true,
        description: true,
        price: true,
        image: true,
        category: true,
      },
    }),
  ["in-stock-products"],
  { revalidate: 60 }
);

export default async function Home() {
  const products = await getInStockProducts();

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20">
      <section className="text-center mb-14 sm:mb-20 max-w-3xl mx-auto">
        <h1 className="text-4xl sm:text-6xl font-semibold tracking-tight bg-gradient-to-r from-purple-400 via-pink-300 to-white bg-clip-text text-transparent mb-5">
          Sparkle up your world
        </h1>
        <p className="text-lg sm:text-xl text-slate-700/80 leading-relaxed dark:text-slate-300">
          Hand-mixed, ethically sourced glitter for every project, mood, and
          mischief.
        </p>
      </section>

      {products.length === 0 ? (
        <p className="text-center text-slate-600 dark:text-slate-400">
          No products yet — run the seed script to add some sparkle.
        </p>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {products.map((product) => (
            <ProductCard
              key={product.id}
              id={product.id}
              name={product.name}
              description={product.description}
              price={product.price}
              image={product.image}
              category={product.category}
            />
          ))}
        </div>
      )}
    </div>
  );
}
