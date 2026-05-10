"use client";

import { useEffect, type ReactNode } from "react";
import { LDProvider, useLDClient } from "launchdarkly-react-client-sdk";
import { PersonaProvider, usePersona } from "./persona-context";
import type { Persona } from "./personas";

const clientSideID =
  process.env.NEXT_PUBLIC_LAUNCHDARKLY_CLIENT_SIDE_ID?.trim();

function personaToContext(persona: Persona) {
  return {
    kind: "user" as const,
    key: persona.key,
    name: persona.name,
    email: persona.email,
    plan: persona.plan,
    country: persona.country,
  };
}

/**
 * Re-identifies the LaunchDarkly client whenever the active persona changes,
 * so flag evaluations update without a page reload.
 */
function PersonaIdentifier({ children }: { children: ReactNode }) {
  const { persona } = usePersona();
  const ldClient = useLDClient();

  useEffect(() => {
    if (!ldClient) return;
    ldClient.identify(personaToContext(persona));
  }, [ldClient, persona]);

  return <>{children}</>;
}

function InnerProvider({ children }: { children: ReactNode }) {
  const { persona } = usePersona();

  if (!clientSideID) {
    console.warn(
      "LaunchDarkly: missing client-side ID. Set NEXT_PUBLIC_LAUNCHDARKLY_CLIENT_SIDE_ID in your environment."
    );
    return <>{children}</>;
  }

  return (
    <LDProvider clientSideID={clientSideID} context={personaToContext(persona)}>
      <PersonaIdentifier>{children}</PersonaIdentifier>
    </LDProvider>
  );
}

export function LaunchDarklyClientProvider({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <PersonaProvider>
      <InnerProvider>{children}</InnerProvider>
    </PersonaProvider>
  );
}
