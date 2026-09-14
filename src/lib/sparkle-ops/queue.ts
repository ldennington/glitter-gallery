import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { branchNameForIncident } from "./config";
import {
  STAGE_ORDER,
  sortStagesByPipeline,
  type AlertPayload,
  type IncidentStatus,
  type IncidentView,
  type StageName,
  type StageStatus,
  type StageView,
} from "./types";

function toStageView(stage: {
  id: string;
  stage: string;
  status: string;
  attempt: number;
  agentId: string | null;
  runId: string | null;
  artifactJson: unknown;
  error: string | null;
  claimedAt: Date | null;
  completedAt: Date | null;
}): StageView {
  return {
    id: stage.id,
    stage: stage.stage as StageName,
    status: stage.status as StageStatus,
    attempt: stage.attempt,
    agentId: stage.agentId,
    runId: stage.runId,
    artifactJson: stage.artifactJson,
    error: stage.error,
    claimedAt: stage.claimedAt?.toISOString() ?? null,
    completedAt: stage.completedAt?.toISOString() ?? null,
  };
}

function toIncidentView(incident: {
  id: string;
  alertId: string;
  service: string;
  severity: string;
  summary: string;
  labels: unknown;
  status: string;
  branchName: string | null;
  prUrl: string | null;
  createdAt: Date;
  updatedAt: Date;
  stages: Array<Parameters<typeof toStageView>[0]>;
}): IncidentView {
  return {
    id: incident.id,
    alertId: incident.alertId,
    service: incident.service,
    severity: incident.severity,
    summary: incident.summary,
    labels: (incident.labels as Record<string, string> | null) ?? null,
    status: incident.status as IncidentStatus,
    branchName: incident.branchName,
    prUrl: incident.prUrl,
    createdAt: incident.createdAt.toISOString(),
    updatedAt: incident.updatedAt.toISOString(),
    stages: sortStagesByPipeline(incident.stages.map(toStageView)),
  };
}

export async function ingestAlert(
  alert: AlertPayload
): Promise<IncidentView> {
  const existing = await prisma.incident.findUnique({
    where: { alertId: alert.alertId },
    include: { stages: { orderBy: { createdAt: "asc" } } },
  });

  if (existing) {
    return toIncidentView(existing);
  }

  const incident = await prisma.incident.create({
    data: {
      alertId: alert.alertId,
      service: alert.service,
      severity: alert.severity,
      summary: alert.summary,
      labels: alert.labels ?? {},
      branchName: null,
      stages: {
        create: STAGE_ORDER.map((stage) => ({ stage, status: "queued" })),
      },
    },
    include: { stages: { orderBy: { createdAt: "asc" } } },
  });

  return toIncidentView(incident);
}

export async function listIncidents(): Promise<IncidentView[]> {
  const incidents = await prisma.incident.findMany({
    orderBy: { createdAt: "desc" },
    include: { stages: { orderBy: { createdAt: "asc" } } },
  });
  return incidents.map(toIncidentView);
}

export async function getIncident(id: string): Promise<IncidentView | null> {
  const incident = await prisma.incident.findUnique({
    where: { id },
    include: { stages: { orderBy: { createdAt: "asc" } } },
  });
  return incident ? toIncidentView(incident) : null;
}

function priorStagesComplete(
  stages: Array<{ stage: string; status: string }>,
  stageName: StageName
): boolean {
  const index = STAGE_ORDER.indexOf(stageName);
  if (index <= 0) {
    return true;
  }

  return STAGE_ORDER.slice(0, index).every((name) =>
    stages.some((row) => row.stage === name && row.status === "completed")
  );
}

export async function claimNextStage(): Promise<{
  incidentId: string;
  stageId: string;
  stage: StageName;
  attempt: number;
} | null> {
  const openIncidents = await prisma.incident.findMany({
    where: {
      status: { in: ["open", "running", "needs_human"] },
      stages: { some: { status: "queued" } },
    },
    orderBy: { createdAt: "asc" },
    include: { stages: { orderBy: { createdAt: "asc" } } },
  });

  let candidate: (typeof openIncidents)[number]["stages"][number] | null =
    null;

  for (const incident of openIncidents) {
    for (const stageName of STAGE_ORDER) {
      const stage = incident.stages.find(
        (row) => row.stage === stageName && row.status === "queued"
      );
      if (stage && priorStagesComplete(incident.stages, stageName)) {
        candidate = stage;
        break;
      }
    }
    if (candidate) {
      break;
    }
  }

  if (!candidate) {
    return null;
  }

  const claimed = await prisma.incidentStage.updateMany({
    where: { id: candidate.id, status: "queued" },
    data: {
      status: "running",
      claimedAt: new Date(),
    },
  });

  if (claimed.count === 0) {
    return null;
  }

  await prisma.incident.update({
    where: { id: candidate.incidentId },
    data: { status: "running" },
  });

  return {
    incidentId: candidate.incidentId,
    stageId: candidate.id,
    stage: candidate.stage as StageName,
    attempt: candidate.attempt,
  };
}

export async function markStageRunningMeta(
  stageId: string,
  agentId: string,
  runId: string
): Promise<void> {
  await prisma.incidentStage.update({
    where: { id: stageId },
    data: { agentId, runId },
  });
}

export async function completeStage(
  stageId: string,
  artifact: unknown
): Promise<void> {
  await prisma.incidentStage.update({
    where: { id: stageId },
    data: {
      status: "completed",
      artifactJson: artifact as object,
      completedAt: new Date(),
      error: null,
    },
  });
}

export async function requeueStage(stageId: string): Promise<void> {
  await prisma.incidentStage.update({
    where: { id: stageId },
    data: {
      status: "queued",
      claimedAt: null,
      completedAt: null,
      agentId: null,
      runId: null,
    },
  });
}

export async function failStage(
  stageId: string,
  error: string
): Promise<void> {
  await prisma.incidentStage.update({
    where: { id: stageId },
    data: {
      status: "failed",
      error,
      completedAt: new Date(),
    },
  });
}

export async function requeueFixStage(
  incidentId: string,
  error: string,
  logs: string
): Promise<boolean> {
  const fixStage = await prisma.incidentStage.findFirst({
    where: { incidentId, stage: "fix" },
    orderBy: { createdAt: "desc" },
  });

  if (!fixStage) {
    return false;
  }

  const nextAttempt = fixStage.attempt + 1;
  await prisma.incidentStage.update({
    where: { id: fixStage.id },
    data: {
      status: "queued",
      attempt: nextAttempt,
      error: `${error}\n\n${logs}`,
      claimedAt: null,
      completedAt: null,
      agentId: null,
      runId: null,
    },
  });

  const verifyStage = await prisma.incidentStage.findFirst({
    where: { incidentId, stage: "verify" },
  });

  if (verifyStage) {
    await prisma.incidentStage.update({
      where: { id: verifyStage.id },
      data: {
        status: "queued",
        error: null,
        claimedAt: null,
        completedAt: null,
        artifactJson: Prisma.JsonNull,
        agentId: null,
        runId: null,
      },
    });
  }

  await prisma.incidentStage.updateMany({
    where: {
      incidentId,
      stage: { in: ["policy", "pr"] },
      status: { in: ["running", "completed", "failed"] },
    },
    data: {
      status: "queued",
      error: null,
      claimedAt: null,
      completedAt: null,
      artifactJson: Prisma.JsonNull,
      agentId: null,
      runId: null,
    },
  });

  return true;
}

export async function setIncidentBranch(
  incidentId: string,
  branchName: string
): Promise<void> {
  await prisma.incident.update({
    where: { id: incidentId },
    data: { branchName },
  });
}

export async function setIncidentPrUrl(
  incidentId: string,
  prUrl: string
): Promise<void> {
  await prisma.incident.update({
    where: { id: incidentId },
    data: { prUrl, status: "resolved" },
  });
}

export async function setIncidentStatus(
  incidentId: string,
  status: IncidentStatus
): Promise<void> {
  await prisma.incident.update({
    where: { id: incidentId },
    data: { status },
  });
}

export async function ensureIncidentBranch(
  incidentId: string
): Promise<string> {
  const incident = await prisma.incident.findUnique({
    where: { id: incidentId },
  });

  if (!incident) {
    throw new Error(`Incident ${incidentId} not found.`);
  }

  if (incident.branchName) {
    return incident.branchName;
  }

  const branchName = branchNameForIncident(incidentId);
  await setIncidentBranch(incidentId, branchName);
  return branchName;
}

export async function getStageArtifact<T>(
  incidentId: string,
  stage: StageName
): Promise<T | null> {
  const row = await prisma.incidentStage.findFirst({
    where: { incidentId, stage, status: "completed" },
    orderBy: { completedAt: "desc" },
  });

  if (!row?.artifactJson) {
    return null;
  }

  return row.artifactJson as T;
}
