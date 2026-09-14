import "dotenv/config";
import { spawn, execFileSync, type ChildProcess } from "node:child_process";
import {
  closeSync,
  existsSync,
  mkdirSync,
  openSync,
  readdirSync,
  readFileSync,
  unlinkSync,
  writeFileSync,
} from "node:fs";
import { join } from "node:path";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { getRepoUrl } from "../src/lib/sparkle-ops/config";

const ROOT = process.env.SPARKLE_OPS_REPO_ROOT ?? process.cwd();
const STATE_DIR = join(ROOT, ".sparkle-ops");
const DEV_PID_FILE = join(STATE_DIR, "dev.pid");
const WORKER_PID_FILE = join(STATE_DIR, "worker.pid");
const DEV_LOG = join(STATE_DIR, "dev.log");
const WORKER_LOG = join(STATE_DIR, "worker.log");
const DEFAULT_BRANCH = "main";
const DEV_PORT = Number(process.env.PORT ?? 3000);
const WORKER_PATTERN = "tsx scripts/ops-worker.ts";
const PEAK_TEST = "src/lib/__tests__/pricing.peak.test.ts";
const PRICING_FILE = "src/lib/pricing.ts";

interface ResetOptions {
  help: boolean;
  skipGit: boolean;
  skipRestart: boolean;
  keepOrders: boolean;
  skipDb: boolean;
  skipPush: boolean;
  dryRun: boolean;
  gitOnly: boolean;
}

function parseArgs(argv: string[]): ResetOptions {
  return {
    help: argv.includes("--help") || argv.includes("-h"),
    skipGit: argv.includes("--skip-git"),
    skipRestart: argv.includes("--skip-restart"),
    keepOrders: argv.includes("--keep-orders"),
    skipDb: argv.includes("--skip-db"),
    skipPush: argv.includes("--skip-push"),
    dryRun: argv.includes("--dry-run"),
    gitOnly: argv.includes("--git-only"),
  };
}

function log(message: string): void {
  console.log(`[sparkle-ops reset] ${message}`);
}

function warn(message: string): void {
  console.warn(`[sparkle-ops reset] ${message}`);
}

function run(
  command: string,
  args: string[],
  options?: { allowFail?: boolean; inherit?: boolean }
): string {
  try {
    const output = execFileSync(command, args, {
      cwd: ROOT,
      encoding: "utf8",
      stdio: options?.inherit ? "inherit" : ["ignore", "pipe", "pipe"],
    });
    if (options?.inherit || output == null) {
      return "";
    }
    return String(output).trim();
  } catch (error) {
    if (options?.allowFail) {
      return "";
    }
    throw error;
  }
}

function postgresReady(): boolean {
  const output = run("pg_isready", ["-h", "127.0.0.1", "-p", "5432"], {
    allowFail: true,
  });
  return output.includes("accepting");
}

function ensurePostgres(): void {
  if (postgresReady()) {
    log("PostgreSQL is accepting connections.");
    return;
  }

  log("PostgreSQL is down; trying to start it…");
  run("docker", ["start", "glitter-gallery-server"], { allowFail: true });
  run("pg_ctlcluster", ["16", "main", "start"], { allowFail: true });
  run("sudo", ["pg_ctlcluster", "16", "main", "start"], { allowFail: true });

  const deadline = Date.now() + 10000;
  while (Date.now() < deadline && !postgresReady()) {
    execFileSync("sleep", ["1"]);
  }

  if (!postgresReady()) {
    warn("PostgreSQL still down. Start Docker Postgres or pg_ctlcluster.");
  }
}

function ensureStateDir(): void {
  mkdirSync(STATE_DIR, { recursive: true });
}

function readPid(file: string): number | null {
  if (!existsSync(file)) {
    return null;
  }
  const raw = readFileSync(file, "utf8").trim();
  const pid = Number(raw);
  return Number.isInteger(pid) && pid > 0 ? pid : null;
}

function writePid(file: string, pid: number): void {
  writeFileSync(file, `${pid}\n`, "utf8");
}

function clearPid(file: string): void {
  if (existsSync(file)) {
    unlinkSync(file);
  }
}

function pidAlive(pid: number): boolean {
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
}

function sendSignal(pid: number, signal: NodeJS.Signals): void {
  try {
    process.kill(-pid, signal);
  } catch {
    try {
      process.kill(pid, signal);
    } catch {
      /* already gone */
    }
  }
}

async function killPid(pid: number): Promise<void> {
  if (!pidAlive(pid) || pid === process.pid) {
    return;
  }

  log(`Stopping pid ${pid}`);
  sendSignal(pid, "SIGTERM");

  const deadline = Date.now() + 4000;
  while (Date.now() < deadline && pidAlive(pid)) {
    await new Promise((resolve) => setTimeout(resolve, 100));
  }

  if (pidAlive(pid)) {
    sendSignal(pid, "SIGKILL");
  }
}

function linuxArgvContains(needle: string): number[] {
  const pids: number[] = [];
  for (const entry of readdirSync("/proc")) {
    if (!/^\d+$/.test(entry)) {
      continue;
    }
    const pid = Number(entry);
    if (pid === process.pid) {
      continue;
    }
    try {
      const args = readFileSync(`/proc/${pid}/cmdline`, "utf8")
        .split("\0")
        .filter(Boolean);
      if (
        args.some(
          (arg) => arg === needle || arg.endsWith(`/${needle}`)
        )
      ) {
        pids.push(pid);
      }
    } catch {
      /* process exited or cmdline unreadable */
    }
  }
  return pids;
}

function pidsMatching(pattern: string): number[] {
  const output = run("pgrep", ["-f", pattern], { allowFail: true });
  if (!output) {
    return [];
  }
  return output
    .split(/\s+/)
    .map((value) => Number(value))
    .filter((pid) => Number.isInteger(pid) && pid > 0 && pid !== process.pid);
}

function workerPids(): number[] {
  if (existsSync("/proc/1/cmdline")) {
    return linuxArgvContains("scripts/ops-worker.ts");
  }
  return pidsMatching(WORKER_PATTERN);
}

function pidsOnPort(port: number): number[] {
  const output = run("lsof", ["-t", `-iTCP:${port}`, "-sTCP:LISTEN"], {
    allowFail: true,
  });
  if (!output) {
    return [];
  }
  return output
    .split(/\s+/)
    .map((value) => Number(value))
    .filter((pid) => Number.isInteger(pid) && pid > 0);
}

function uniquePids(pids: Array<number | null>): number[] {
  return [...new Set(pids.filter((pid): pid is number => pid != null))];
}

async function stopDemoProcesses(): Promise<void> {
  log("Stopping previous demo processes…");
  const pids = uniquePids([
    readPid(DEV_PID_FILE),
    readPid(WORKER_PID_FILE),
    ...pidsOnPort(DEV_PORT),
    ...workerPids(),
  ]);

  for (const pid of pids) {
    await killPid(pid);
  }

  clearPid(DEV_PID_FILE);
  clearPid(WORKER_PID_FILE);
}

function git(args: string[], allowFail = false): string {
  return run("git", args, { allowFail });
}

function restoreGitForDemo(options: ResetOptions): void {
  log("Restoring git state for a clean demo…");
  let branch = git(["rev-parse", "--abbrev-ref", "HEAD"]);
  if (branch.startsWith("sparkle-ops/")) {
    log(`Leaving ${branch} for ${DEFAULT_BRANCH}`);
    git(["checkout", "-f", DEFAULT_BRANCH]);
    branch = git(["rev-parse", "--abbrev-ref", "HEAD"]);
  }

  const localOpsBranches = git(["branch", "--list", "sparkle-ops/*"])
    .split("\n")
    .map((line) => line.replace(/^\*?\s+/, "").trim())
    .filter(Boolean);

  for (const name of localOpsBranches) {
    log(`Deleting local branch ${name}`);
    git(["branch", "-D", name], true);
  }

  if (branch === DEFAULT_BRANCH) {
    dropPeak20FixCommits(options);
  } else {
    log(
      `On ${branch}; skip dropping PEAK20 commits (only on ${DEFAULT_BRANCH}).`
    );
  }

  if (existsSync(join(ROOT, PEAK_TEST))) {
    const onHead = git(["ls-files", PEAK_TEST]);
    if (!onHead) {
      unlinkSync(join(ROOT, PEAK_TEST));
      log(`Removed leftover ${PEAK_TEST}`);
    }
  }
}

function commitSubject(hash: string): string {
  return git(["log", "-1", "--format=%s", hash]);
}

function commitFiles(hash: string): string[] {
  return git(["diff-tree", "--no-commit-id", "--name-only", "-r", hash])
    .split("\n")
    .filter(Boolean);
}

function isPeak20FixCommit(hash: string): boolean {
  const subject = commitSubject(hash);
  if (/^ops:/i.test(subject)) {
    return true;
  }

  const files = commitFiles(hash);
  if (files.includes(PEAK_TEST)) {
    return true;
  }

  return /peak20/i.test(subject) && files.includes(PRICING_FILE);
}

function tipPeak20FixCommits(): string[] {
  const hashes = git(["rev-list", "--first-parent", "HEAD"])
    .split("\n")
    .filter(Boolean);
  const drop: string[] = [];
  for (const hash of hashes) {
    if (!isPeak20FixCommit(hash)) {
      break;
    }
    drop.push(hash);
  }
  return drop;
}

function dropPeak20FixCommits(options: ResetOptions): void {
  git(["fetch", "origin", DEFAULT_BRANCH], true);
  git(["merge", "--ff-only", `origin/${DEFAULT_BRANCH}`], true);

  const drop = tipPeak20FixCommits();
  if (drop.length === 0) {
    log("No PEAK20 fix commits to drop.");
    return;
  }

  for (const hash of drop) {
    log(`Tip fix ${hash.slice(0, 7)} ${commitSubject(hash)}`);
  }

  if (options.dryRun) {
    log("Dry run: leaving commits in place.");
    return;
  }

  const dirty = git(["status", "--porcelain"]);
  if (dirty) {
    warn("Working tree is dirty; not dropping PEAK20 commits.");
    return;
  }

  const oldest = drop[drop.length - 1];
  const parent = git(["rev-parse", `${oldest}^`]);
  log(
    `Dropping ${drop.length} Sparkle Ops commit(s); resetting to ${parent.slice(0, 7)}.`
  );
  git(["reset", "--hard", parent]);

  if (options.skipPush) {
    log("Skip push requested; origin still has the dropped commit(s).");
    return;
  }

  log(`Force-pushing ${DEFAULT_BRANCH} with --force-with-lease…`);
  try {
    execFileSync(
      "git",
      ["push", "--force-with-lease", "origin", DEFAULT_BRANCH],
      { cwd: ROOT, stdio: "inherit" }
    );
  } catch {
    warn(
      `Could not push ${DEFAULT_BRANCH}. Run: git push --force-with-lease origin ${DEFAULT_BRANCH}`
    );
  }
}

function createPrisma(): PrismaClient {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error("DATABASE_URL is required to reset Sparkle Ops.");
  }
  const adapter = new PrismaPg({ connectionString: url });
  return new PrismaClient({ adapter });
}

async function resetDatabase(keepOrders: boolean): Promise<void> {
  log("Clearing Prisma incidents…");
  const prisma = createPrisma();
  try {
    const stages = await prisma.incidentStage.deleteMany();
    const incidents = await prisma.incident.deleteMany();
    log(
      `Deleted ${incidents.count} incident(s) and ${stages.count} stage(s).`
    );

    if (!keepOrders) {
      const items = await prisma.orderItem.deleteMany();
      const orders = await prisma.order.deleteMany();
      log(
        `Deleted ${orders.count} order(s) and ${items.count} order item(s).`
      );
    }
  } finally {
    await prisma.$disconnect();
  }

  log("Re-seeding products…");
  run("npm", ["run", "db:seed"], { inherit: true });
}

function printEnvHints(): void {
  if (process.env.CURSOR_API_KEY?.trim()) {
    log("CURSOR_API_KEY is set.");
  } else {
    warn("CURSOR_API_KEY is missing; agent stages will fail.");
  }

  log(
    "Demo worker uses SPARKLE_OPS_RUNTIME=cloud (local agents are not used)."
  );
}

function startDetached(
  npmScript: string,
  logFile: string,
  pidFile: string,
  extraEnv?: Record<string, string>
): ChildProcess {
  ensureStateDir();
  const fd = openSync(logFile, "w");
  const child = spawn("npm", ["run", npmScript], {
    cwd: ROOT,
    detached: true,
    env: { ...process.env, ...extraEnv },
    stdio: ["ignore", fd, fd],
  });
  closeSync(fd);

  if (!child.pid) {
    throw new Error(`Failed to start npm run ${npmScript}`);
  }

  writePid(pidFile, child.pid);
  child.unref();
  log(`Started npm run ${npmScript} (pid ${child.pid}, log ${logFile})`);
  return child;
}

async function waitForApp(timeoutMs = 30000): Promise<void> {
  const url = `http://127.0.0.1:${DEV_PORT}/ops`;
  const deadline = Date.now() + timeoutMs;
  log(`Waiting for ${url}…`);

  while (Date.now() < deadline) {
    try {
      const response = await fetch(url);
      if (response.ok) {
        log("Next.js is ready.");
        return;
      }
    } catch {
      /* still booting */
    }
    await new Promise((resolve) => setTimeout(resolve, 500));
  }

  warn(`Timed out waiting for ${url}. Check ${DEV_LOG}.`);
}

function printHelp(): void {
  console.log(`Reset Sparkle Ops for a fresh cloud-agent demo.

Usage:
  npm run ops:demo:reset -- [options]

Options:
  --skip-git       Leave the current git branch and files alone
  --skip-restart   Clean data only; do not start dev or worker
  --skip-db        Skip Prisma incident/order cleanup and seed
  --skip-push      Drop local commits but do not force-push main
  --dry-run        Print PEAK20 commits that would be dropped
  --git-only       Only restore git (no process/DB/restart)
  --keep-orders    Keep existing checkout orders
  -h, --help       Show this help

The script:
  1. Stops leftover next dev / ops worker processes
  2. Starts Postgres if it is down (Docker or pg_ctlcluster)
  3. Checks out main if you are on a sparkle-ops/* branch
  4. Drops tip-of-main Sparkle Ops PEAK20 fix commit(s)
     (ops: … / peak test) and force-pushes main
  5. Deletes incidents (and stages) from Prisma
  6. Deletes demo orders, then re-seeds products
  7. Restarts npm run dev and npm run ops:worker
     (worker gets SPARKLE_OPS_RUNTIME=cloud)
`);
}

async function main(): Promise<void> {
  const options = parseArgs(process.argv.slice(2));
  if (options.help) {
    printHelp();
    return;
  }

  if (options.gitOnly) {
    restoreGitForDemo(options);
    return;
  }

  ensureStateDir();
  await stopDemoProcesses();
  ensurePostgres();

  if (!options.skipGit) {
    restoreGitForDemo(options);
  }

  if (!options.skipDb) {
    await resetDatabase(options.keepOrders);
  }
  printEnvHints();

  if (options.skipRestart) {
    log("Skip restart requested. Demo data is clean.");
    return;
  }

  startDetached("dev", DEV_LOG, DEV_PID_FILE);
  await waitForApp();
  startDetached("ops:worker", WORKER_LOG, WORKER_PID_FILE, {
    SPARKLE_OPS_RUNTIME: "cloud",
    SPARKLE_OPS_REPO_URL: getRepoUrl(),
  });

  log("Demo is ready.");
  log(`Ops console: http://localhost:${DEV_PORT}/ops`);
  log("Click Simulate page once both processes are healthy.");
}

main().catch((error) => {
  console.error("[sparkle-ops reset] failed:", error);
  process.exit(1);
});
