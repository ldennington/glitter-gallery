This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

# LaunchDarkly Setup

This project uses [LaunchDarkly](https://launchdarkly.com) for feature flag management.

## SDK Details

### Server-side

- **SDK**: Node.js Server SDK (`@launchdarkly/node-server-sdk`)
- **SDK Type**: Server-side
- **Key Type**: SDK Key
- **Installed via**: `npm install @launchdarkly/node-server-sdk`
- **Initialization file**: `src/lib/launchdarkly.ts`

### Client-side

- **SDK**: React Web SDK (`launchdarkly-react-client-sdk`)
- **SDK Type**: Client-side
- **Key Type**: Client-side ID
- **Installed via**: `npm install launchdarkly-react-client-sdk`
- **Initialization file**: `src/lib/launchdarkly-client-provider.tsx`

## Configuration

| Variable | SDK | Notes |
|----------|-----|-------|
| `LAUNCHDARKLY_SDK_KEY` | Server-side (Node.js) | Secret — never expose to the browser |
| `NEXT_PUBLIC_LAUNCHDARKLY_CLIENT_SIDE_ID` | Client-side (React) | Safe for browser bundles (Next.js `NEXT_PUBLIC_` prefix) |

- **Do not hardcode** SDK keys or client-side IDs in source code.
- Add them to your `.env` file locally (already in `.gitignore`).
- These keys are already set in production deployment environment.

## Where to Find Things

| What | Where |
|------|-------|
| Feature flags dashboard | [app.launchdarkly.com/projects](https://app.launchdarkly.com/projects) → select your project → **Flags** |
| SDK keys & client-side IDs | Project **Settings → Environments** → select environment → **Keys** |
| API access tokens | [app.launchdarkly.com/settings/authorization](https://app.launchdarkly.com/settings/authorization) |

## How Feature Flags Work in This Project

### Server-side (API routes, server components)

Import the singleton `ldClient` from `src/lib/launchdarkly.ts` and evaluate flags with a context:

```typescript
import { ldClient } from "@/lib/launchdarkly";

const context = { kind: "user" as const, key: "user-123", name: "Jane" };
const showFeature = await ldClient.boolVariation("my-flag-key", context, false);

if (showFeature) {
  // Feature is enabled
}
```

### Client-side (React components)

Use the `useFlags()` hook from `launchdarkly-react-client-sdk` in any `"use client"` component. Note that kebab-case flag keys are automatically camelCased:

```tsx
"use client";
import { useFlags } from "launchdarkly-react-client-sdk";

export function MyComponent() {
  const { myFlagKey } = useFlags(); // "my-flag-key" → myFlagKey

  return myFlagKey ? <NewFeature /> : <OldFeature />;
}
```

## Next Steps

### Feature Flag Best Practices
- **Use flags for every new feature**: Wrap new features in flags so you can release and roll back independently of deployments.
- **Clean up temporary flags**: Mark flags as temporary during creation and archive them when no longer needed.
- **Use descriptive flag keys**: e.g., `enable-checkout-v2` instead of `flag-1`.

### AI Agent Integration (MCP Server)

Install the [LaunchDarkly MCP server](https://mcp.launchdarkly.com/mcp/fm/install) to let your AI agent manage feature flags directly from your editor.
