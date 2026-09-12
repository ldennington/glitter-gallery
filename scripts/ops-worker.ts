import "dotenv/config";
import { runWorkerLoop } from "../src/lib/sparkle-ops/worker";

const once = process.argv.includes("--once");

runWorkerLoop({ once }).catch((error) => {
  console.error("[sparkle-ops] worker crashed:", error);
  process.exit(1);
});
