import { NextResponse } from "next/server";
import { getIncident } from "@/lib/sparkle-ops/queue";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;

  try {
    const incident = await getIncident(id);
    if (!incident) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }
    return NextResponse.json(incident);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to load incident.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
