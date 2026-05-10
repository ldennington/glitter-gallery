import { init, type LDClient } from "@launchdarkly/node-server-sdk";

const globalForLD = globalThis as unknown as {
  ldClient: LDClient | undefined;
};

function createLDClient(): LDClient {
  const sdkKey = process.env.LAUNCHDARKLY_SDK_KEY;
  if (!sdkKey) {
    throw new Error(
      "LaunchDarkly: missing SDK key. Set LAUNCHDARKLY_SDK_KEY in your environment."
    );
  }
  return init(sdkKey);
}

export const ldClient = globalForLD.ldClient ?? createLDClient();

if (process.env.NODE_ENV !== "production") globalForLD.ldClient = ldClient;
