import { NextResponse } from "next/server";
import { getWebhookSecret } from "@/lib/sparkle-ops/config";
import { ingestAlert } from "@/lib/sparkle-ops/queue";
import type { AlertPayload } from "@/lib/sparkle-ops/types";

export async function POST(request: Request) {
  const secret = request.headers.get("x-ops-secret");
  if (secret !== getWebhookSecret()) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await request.json()) as AlertPayload;

    if (!body.alertId || !body.service || !body.severity || !body.summary) {
      return NextResponse.json(
        { error: "Missing required alert fields." },
        { status: 400 }
      );
    }

    const incident = await ingestAlert(body);
    return NextResponse.json(incident, { status: 202 });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to ingest alert.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
