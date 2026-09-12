import { NextResponse } from "next/server";
import { listIncidents } from "@/lib/sparkle-ops/queue";

export async function GET() {
  try {
    const incidents = await listIncidents();
    return NextResponse.json(incidents);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to list incidents.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
