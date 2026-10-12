import "dotenv/config";
import { PrismaClient, type DiscountType } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter });

const products = [
  {
    name: "Unicorn Sparkle Dust",
    description:
      "Ultra-fine iridescent glitter that shifts between purple, pink, and silver. Perfect for crafts, nail art, and adding a touch of magic to any project.",
    price: 8.99,
    image: "/products/unicorn-sparkle.svg",
    category: "Fine Glitter",
  },
  {
    name: "Cosmic Galaxy Glitter",
    description:
      "Deep purple and midnight blue metallic glitter with silver flecks. Create out-of-this-world art and decorations with this celestial blend.",
    price: 10.99,
    image: "/products/cosmic-galaxy.svg",
    category: "Metallic Glitter",
  },
  {
    name: "Rose Gold Dream Flakes",
    description:
      "Chunky rose gold glitter flakes that catch the light beautifully. Ideal for resin art, tumbler decorating, and glamorous DIY projects.",
    price: 12.99,
    image: "/products/rose-gold.svg",
    category: "Chunky Glitter",
  },
  {
    name: "Ocean Mist Shimmer",
    description:
      "Teal and aqua fine glitter with a subtle shimmer effect. Reminiscent of tropical waters, perfect for beach-themed crafts and body art.",
    price: 9.99,
    image: "/products/ocean-mist.svg",
    category: "Fine Glitter",
  },
  {
    name: "Cotton Candy Sparkle Mix",
    description:
      "A dreamy blend of pink and lavender glitter in mixed sizes. Sweet as candy and twice as sparkly for all your whimsical creations.",
    price: 11.99,
    image: "/products/cotton-candy.svg",
    category: "Mixed Glitter",
  },
  {
    name: "Silver Moon Dust",
    description:
      "Ultra-fine silver glitter that creates a smooth, luminous finish. The go-to choice for elegant projects and professional-grade sparkle.",
    price: 7.99,
    image: "/products/silver-moon.svg",
    category: "Fine Glitter",
  },
  {
    name: "Holographic Rainbow Storm",
    description:
      "Mind-bending holographic glitter that displays every color of the rainbow. Watch it dance in the light — no two angles look the same!",
    price: 14.99,
    image: "/products/holo-rainbow.svg",
    category: "Holographic Glitter",
  },
  {
    name: "Fairy Wing Flakes",
    description:
      "Large-format iridescent mylar flakes in pastel hues. Layer them for a dimensional, fairy-wing effect in resin, slime, or mixed media art.",
    price: 13.99,
    image: "/products/fairy-wing.svg",
    category: "Chunky Glitter",
  },
];

const promoCodes: {
  code: string;
  description: string;
  discountType: DiscountType;
  discountValue: number;
  minSubtotal: number | null;
  maxRedemptions: number | null;
}[] = [
  {
    code: "SPARKLE10",
    description: "10% off your entire order.",
    discountType: "PERCENT",
    discountValue: 10,
    minSubtotal: null,
    maxRedemptions: null,
  },
  {
    code: "GLITTER5",
    description: "$5 off orders of $25 or more.",
    discountType: "FIXED",
    discountValue: 5,
    minSubtotal: 25,
    maxRedemptions: null,
  },
  {
    code: "SHINEBRIGHT25",
    description: "25% off orders of $50 or more — limited to the first 100 orders.",
    discountType: "PERCENT",
    discountValue: 25,
    minSubtotal: 50,
    maxRedemptions: 100,
  },
];

async function main() {
  console.log("🌟 Seeding Glitter Gallery products...");

  for (const product of products) {
    await prisma.product.upsert({
      where: { id: product.name.toLowerCase().replace(/\s+/g, "-") },
      update: product,
      create: {
        id: product.name.toLowerCase().replace(/\s+/g, "-"),
        ...product,
      },
    });
  }

  console.log("✨ Seeded 8 glitter products!");

  console.log("🎟️ Seeding promo codes...");

  for (const promo of promoCodes) {
    // redemptionCount is intentionally left out so re-seeding preserves usage.
    await prisma.promoCode.upsert({
      where: { code: promo.code },
      update: promo,
      create: promo,
    });
  }

  console.log(`✨ Seeded ${promoCodes.length} promo codes!`);
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
