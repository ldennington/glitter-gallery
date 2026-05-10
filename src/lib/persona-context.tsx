"use client";

import {
  createContext,
  useCallback,
  useContext,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import {
  DEFAULT_PERSONA_KEY,
  getPersonaByKey,
  PERSONAS,
  type Persona,
} from "./personas";

const STORAGE_KEY = "ld-persona-key";

type PersonaContextValue = {
  persona: Persona;
  setPersonaKey: (key: string) => void;
  personas: Persona[];
};

const PersonaContext = createContext<PersonaContextValue | null>(null);

function subscribe(callback: () => void) {
  if (typeof window === "undefined") return () => {};
  window.addEventListener("storage", callback);
  return () => window.removeEventListener("storage", callback);
}

function getSnapshot(): string {
  try {
    return window.localStorage.getItem(STORAGE_KEY) ?? DEFAULT_PERSONA_KEY;
  } catch {
    return DEFAULT_PERSONA_KEY;
  }
}

function getServerSnapshot(): string {
  return DEFAULT_PERSONA_KEY;
}

export function PersonaProvider({ children }: { children: ReactNode }) {
  const personaKey = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot,
  );

  const setPersonaKey = useCallback((key: string) => {
    try {
      window.localStorage.setItem(STORAGE_KEY, key);
      // Notify subscribers in the same tab (storage event only fires cross-tab).
      window.dispatchEvent(new StorageEvent("storage", { key: STORAGE_KEY }));
    } catch {
      // ignore
    }
  }, []);

  const value: PersonaContextValue = {
    persona: getPersonaByKey(personaKey),
    setPersonaKey,
    personas: PERSONAS,
  };

  return (
    <PersonaContext.Provider value={value}>{children}</PersonaContext.Provider>
  );
}

export function usePersona(): PersonaContextValue {
  const ctx = useContext(PersonaContext);
  if (!ctx) {
    throw new Error("usePersona must be used within a PersonaProvider");
  }
  return ctx;
}
