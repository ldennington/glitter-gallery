import { claimNextStage } from "./queue";
import { executeStage } from "./stages";
import { workerPollMs } from "./config";

let running = false;

export async function processNextJob(): Promise<boolean> {
  const job = await claimNextStage();
  if (!job) {
    return false;
  }

  console.log(
    `[sparkle-ops] processing incident=${job.incidentId} stage=${job.stage} attempt=${job.attempt}`
  );

  await executeStage(job.incidentId, job.stageId, job.stage);

  return true;
}

export async function runWorkerLoop(options?: {
  once?: boolean;
}): Promise<void> {
  if (running) {
    return;
  }
  running = true;

  try {
    do {
      const processed = await processNextJob();
      if (!processed && !options?.once) {
        await new Promise((resolve) => setTimeout(resolve, workerPollMs()));
      }
      if (options?.once) {
        break;
      }
    } while (true);
  } finally {
    running = false;
  }
}
