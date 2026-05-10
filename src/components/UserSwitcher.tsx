"use client";

import { usePersona } from "@/lib/persona-context";

export default function UserSwitcher() {
  const { persona, personas, setPersonaKey } = usePersona();

  return (
    <label className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300">
      <span className="hidden sm:inline">Persona</span>
      <select
        value={persona.key}
        onChange={(e) => setPersonaKey(e.target.value)}
        className="rounded-md border border-slate-200 bg-white px-2 py-1 text-sm text-slate-700 shadow-sm focus:outline-none focus:ring-2 focus:ring-purple-400 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
        aria-label="Select demo persona"
      >
        {personas.map((p) => (
          <option key={p.key} value={p.key}>
            {p.name} ({p.plan}, {p.country})
          </option>
        ))}
      </select>
    </label>
  );
}
