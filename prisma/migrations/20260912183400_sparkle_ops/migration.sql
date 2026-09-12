-- CreateTable
CREATE TABLE "Incident" (
    "id" TEXT NOT NULL,
    "alertId" TEXT NOT NULL,
    "service" TEXT NOT NULL,
    "severity" TEXT NOT NULL,
    "summary" TEXT NOT NULL,
    "labels" JSONB,
    "status" TEXT NOT NULL DEFAULT 'open',
    "branchName" TEXT,
    "prUrl" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Incident_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "IncidentStage" (
    "id" TEXT NOT NULL,
    "incidentId" TEXT NOT NULL,
    "stage" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'queued',
    "attempt" INTEGER NOT NULL DEFAULT 1,
    "agentId" TEXT,
    "runId" TEXT,
    "artifactJson" JSONB,
    "error" TEXT,
    "claimedAt" TIMESTAMP(3),
    "completedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "IncidentStage_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Incident_alertId_key" ON "Incident"("alertId");

-- CreateIndex
CREATE INDEX "IncidentStage_incidentId_stage_idx" ON "IncidentStage"("incidentId", "stage");

-- CreateIndex
CREATE INDEX "IncidentStage_status_stage_idx" ON "IncidentStage"("status", "stage");

-- AddForeignKey
ALTER TABLE "IncidentStage" ADD CONSTRAINT "IncidentStage_incidentId_fkey" FOREIGN KEY ("incidentId") REFERENCES "Incident"("id") ON DELETE CASCADE ON UPDATE CASCADE;
