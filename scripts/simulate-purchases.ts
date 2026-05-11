/**
 * Simulate purchase traffic against LaunchDarkly so the `search` experiment
 * has data to evaluate.
 *
 * For each simulated user we:
 *   1. Build a user context (real personas + synthetic users for volume).
 *   2. Evaluate the `search` flag — this is what enrolls the user in the
 *      experiment and locks in their variation.
 *   3. Probabilistically emit `add-to-cart` and `revenue-per-user` events with a
 *      realistic basket value. Search-enabled users convert at a higher rate
 *      so the experiment surfaces a measurable lift.
 *
 * Usage:
 *   LAUNCHDARKLY_SDK_KEY=sdk-... npx tsx scripts/simulate-purchases.ts
 *   LAUNCHDARKLY_SDK_KEY=sdk-... npx tsx scripts/simulate-purchases.ts --users 500
 */

import "dotenv/config";
import { init, type LDContext } from "@launchdarkly/node-server-sdk";
import { PERSONAS } from "../src/lib/personas";

const FLAG_KEY = "search";

// Conversion + basket parameters. Tweak to taste.
const BASE_CONVERSION_RATE = 0.12; // control: 12% of users place an order
const SEARCH_LIFT = 0.008;          // treatment: +0.8 percentage points (~6.7% relative lift)
const BASE_ADD_TO_CART_RATE = 0.35;
const SEARCH_ADD_TO_CART_LIFT = 0.05;
const PRICE_RANGE: [number, number] = [7.99, 24.99];
const ITEMS_PER_ORDER_RANGE: [number, number] = [1, 4];

function arg(name: string, fallback: number): number {
  const idx = process.argv.indexOf(`--${name}`);
  if (idx === -1) return fallback;
  const v = Number(process.argv[idx + 1]);
  return Number.isFinite(v) ? v : fallback;
}

const TOTAL_USERS = arg("users", 1000);

function rand(min: number, max: number) {
  return Math.random() * (max - min) + min;
}
function randInt(min: number, max: number) {
  return Math.floor(rand(min, max + 1));
}

function buildContext(i: number): LDContext {
  // Mix in real personas so they show up in the experiment too.
  if (i < PERSONAS.length * 5) {
    const p = PERSONAS[i % PERSONAS.length];
    return {
      kind: "user",
      key: `${p.key}-sim-${i}`,
      name: p.name,
      email: p.email,
      plan: p.plan,
      country: p.country,
    };
  }
  const plans = ["free", "premium", "enterprise"] as const;
  const countries = ["US", "CA", "UK", "AU", "DE"];
  return {
    kind: "user",
    key: `sim-user-${i}`,
    name: `Sim User ${i}`,
    plan: plans[i % plans.length],
    country: countries[i % countries.length],
  };
}

async function main() {
  const sdkKey = process.env.LAUNCHDARKLY_SDK_KEY;
  if (!sdkKey) {
    console.error("Missing LAUNCHDARKLY_SDK_KEY in environment.");
    process.exit(1);
  }

  const client = init(sdkKey, {
    capacity: 100_000,
    flushInterval: 2,
  });
  await client.waitForInitialization({ timeout: 10 });
  console.log(`Connected. Simulating ${TOTAL_USERS} users…`);

  const enrolled = { on: 0, off: 0 };
  let addToCarts = 0;
  let orders = 0;
  let revenue = 0;
  const perArm = {
    on: { users: 0, orders: 0, revenue: 0 },
    off: { users: 0, orders: 0, revenue: 0 },
  };

  for (let i = 0; i < TOTAL_USERS; i++) {
    const ctx = buildContext(i);
    const searchOn = await client.variation(FLAG_KEY, ctx, false);
    if (searchOn) enrolled.on++; else enrolled.off++;
    const arm = searchOn ? perArm.on : perArm.off;
    arm.users++;

    const cartRate = searchOn
      ? BASE_ADD_TO_CART_RATE + SEARCH_ADD_TO_CART_LIFT
      : BASE_ADD_TO_CART_RATE;
    const orderRate = searchOn
      ? BASE_CONVERSION_RATE + SEARCH_LIFT
      : BASE_CONVERSION_RATE;

    if (Math.random() < cartRate) {
      const price = +rand(...PRICE_RANGE).toFixed(2);
      client.track("add-to-cart", ctx, { productId: `sim-${i}` }, price);
      addToCarts++;
    }

    if (Math.random() < orderRate) {
      const itemCount = randInt(...ITEMS_PER_ORDER_RANGE);
      let total = 0;
      for (let j = 0; j < itemCount; j++) {
        total += rand(...PRICE_RANGE);
      }
      total = +total.toFixed(2);
      client.track("revenue-per-user", ctx, { itemCount }, total);
      orders++;
      revenue += total;
      arm.orders++;
      arm.revenue += total;
    }

    // Drain the event buffer periodically so we don't overflow capacity.
    if ((i + 1) % 500 === 0) {
      await client.flush();
    }
  }

  console.log("Flushing events to LaunchDarkly…");
  await client.flush();
  await client.close();

  console.log("\nDone.");
  console.log(`  Enrolled (search on/off): ${enrolled.on} / ${enrolled.off}`);
  console.log(`  add-to-cart events:      ${addToCarts}`);
  console.log(`  revenue-per-user events: ${orders}`);
  console.log(`  Simulated revenue:       $${revenue.toFixed(2)}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
