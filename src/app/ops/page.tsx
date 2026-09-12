"use client";

import { useCallback, useEffect, useState } from "react";
import type { IncidentView } from "@/lib/sparkle-ops/types";

const DEMO_ALERT = {
  alertId: `pd-peak-${Date.now()}`,
  service: "checkout",
  severity: "critical",
  summary: "Checkout error rate 12% during peak promo",
  labels: { route: "/api/orders", promo: "PEAK20" },
};

export default function OpsPage() {
  const [incidents, setIncidents] = useState<IncidentView[]>([]);
  const [loading, setLoading] = useState(true);
  const [simulating, setSimulating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    const response = await fetch("/api/ops/incidents");
    if (!response.ok) {
      throw new Error("Failed to load incidents.");
    }
    const data = (await response.json()) as IncidentView[];
    setIncidents(data);
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function loadIncidents(showLoading: boolean) {
      if (showLoading) {
        setLoading(true);
      }
      try {
        const response = await fetch("/api/ops/incidents");
        if (!response.ok) {
          throw new Error("Failed to load incidents.");
        }
        const data = (await response.json()) as IncidentView[];
        if (!cancelled) {
          setIncidents(data);
          setError(null);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Load failed.");
        }
      } finally {
        if (!cancelled && showLoading) {
          setLoading(false);
        }
      }
    }

    void loadIncidents(true);

    const timer = setInterval(() => {
      void loadIncidents(false);
    }, 4000);

    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, []);

  async function simulatePage() {
    setSimulating(true);
    setError(null);
    try {
      const response = await fetch("/api/ops/alerts", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Ops-Secret": "sparkle-ops-dev-secret",
        },
        body: JSON.stringify(DEMO_ALERT),
      });

      if (!response.ok) {
        const body = await response.json();
        throw new Error(body.error ?? "Webhook failed.");
      }

      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Simulation failed.");
    } finally {
      setSimulating(false);
    }
  }

  return (
    <div className="max-w-5xl mx-auto px-4 py-10 space-y-8">
      <header className="space-y-2">
        <h1 className="text-3xl font-bold text-purple-900 dark:text-purple-100">
          Sparkle Ops
        </h1>
        <p className="text-purple-700 dark:text-purple-300">
          Async incident pipeline: alert → triage → reproduce → fix → verify →
          policy → PR
        </p>
      </header>

      <div className="flex flex-wrap gap-3 items-center">
        <button
          type="button"
          onClick={simulatePage}
          disabled={simulating}
          className="rounded-full bg-gradient-to-r from-purple-500 to-pink-500 text-white px-5 py-2 font-medium disabled:opacity-60"
        >
          {simulating ? "Paging on-call…" : "Simulate page"}
        </button>
        <code className="text-xs bg-purple-50 dark:bg-slate-800 px-3 py-2 rounded-lg">
          npm run ops:worker
        </code>
      </div>

      {error && (
        <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
      )}

      {loading ? (
        <p className="text-purple-600 dark:text-purple-300">Loading…</p>
      ) : incidents.length === 0 ? (
        <p className="text-purple-600 dark:text-purple-300">
          No incidents yet. Click Simulate page to enqueue one.
        </p>
      ) : (
        <div className="space-y-6">
          {incidents.map((incident) => (
            <article
              key={incident.id}
              className="rounded-2xl border border-purple-100 dark:border-slate-700 bg-white dark:bg-slate-900 p-6 shadow-sm"
            >
              <div className="flex flex-wrap justify-between gap-2">
                <div>
                  <h2 className="text-xl font-semibold text-purple-900 dark:text-purple-100">
                    {incident.summary}
                  </h2>
                  <p className="text-sm text-purple-600 dark:text-purple-400">
                    {incident.alertId} · {incident.service} ·{" "}
                    {incident.severity}
                  </p>
                </div>
                <span className="text-sm font-mono uppercase tracking-wide text-pink-600">
                  {incident.status}
                </span>
              </div>

              {incident.branchName && (
                <p className="text-sm mt-2 text-purple-700 dark:text-purple-300">
                  Branch:{" "}
                  <span className="font-mono">{incident.branchName}</span>
                </p>
              )}

              {incident.prUrl && (
                <a
                  href={incident.prUrl}
                  className="inline-block mt-2 text-sm text-teal-600 hover:underline"
                  target="_blank"
                  rel="noreferrer"
                >
                  View PR
                </a>
              )}

              <ol className="mt-4 space-y-3">
                {incident.stages.map((stage) => (
                  <li
                    key={stage.id}
                    className="rounded-xl border border-purple-50 dark:border-slate-800 px-4 py-3"
                  >
                    <div className="flex flex-wrap justify-between gap-2">
                      <span className="font-medium capitalize text-purple-900 dark:text-purple-100">
                        {stage.stage}
                      </span>
                      <span className="text-xs uppercase tracking-wide text-purple-500">
                        {stage.status}
                        {stage.attempt > 1 ? ` · attempt ${stage.attempt}` : ""}
                      </span>
                    </div>
                    {(stage.agentId || stage.runId) && (
                      <p className="text-xs font-mono text-purple-600 dark:text-purple-400 mt-1">
                        {stage.agentId && `agent ${stage.agentId}`}
                        {stage.runId && ` · run ${stage.runId}`}
                      </p>
                    )}
                    {stage.error && (
                      <pre className="text-xs mt-2 whitespace-pre-wrap text-red-600 dark:text-red-400">
                        {stage.error.slice(0, 400)}
                      </pre>
                    )}
                    {stage.artifactJson != null && (
                      <pre className="text-xs mt-2 whitespace-pre-wrap bg-purple-50 dark:bg-slate-800 p-2 rounded-lg overflow-x-auto">
                        {JSON.stringify(stage.artifactJson, null, 2)}
                      </pre>
                    )}
                  </li>
                ))}
              </ol>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
