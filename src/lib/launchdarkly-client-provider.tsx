"use client";

import { type ReactNode } from "react";
import { LDProvider } from "launchdarkly-react-client-sdk";

const clientSideID =
  process.env.NEXT_PUBLIC_LAUNCHDARKLY_CLIENT_SIDE_ID?.trim();

export function LaunchDarklyClientProvider({
  children,
}: {
  children: ReactNode;
}) {
  if (!clientSideID) {
    console.warn(
      "LaunchDarkly: missing client-side ID. Set NEXT_PUBLIC_LAUNCHDARKLY_CLIENT_SIDE_ID in your environment."
    );
    return <>{children}</>;
  }

  return (
    <LDProvider
      clientSideID={clientSideID}
      context={{
        kind: "user",
        key: "anonymous",
      }}
    >
      {children}
    </LDProvider>
  );
}
