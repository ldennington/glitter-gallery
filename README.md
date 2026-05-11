# ✨ Glitter Gallery

[![CI](https://github.com/ldennington/glitter-gallery/actions/workflows/ci.yml/badge.svg)](https://github.com/ldennington/glitter-gallery/actions/workflows/ci.yml)

🔗 [**Live site**](https://glitter-gallery-h6aqh3fbcpexc8hn.centralus-01.azurewebsites.net)

An e-commerce storefront for hand-mixed, ethically sourced glitter. 🦄

Built with 
[Next.js](https://nextjs.org), [Prisma](https://www.prisma.io/), PostgreSQL, and
[LaunchDarkly](https://launchdarkly.com) feature flags.

---

## 🛠️ Local Development Setup

### Prerequisites

- [Node.js](https://nodejs.org/)
- [Docker](https://www.docker.com/)

### 1. Start a local PostgreSQL database

```bash
docker run --name glitter-gallery-db \
  -e POSTGRES_USER=glitter \
  -e POSTGRES_PASSWORD=<any-password-you-choose> \
  -e POSTGRES_DB=glitter-gallery-db \
  -p 5432:5432 \
  -d postgres:16
```

### 2. Configure environment variables

Create a `.env` file in the project root:

```env
# PostgreSQL (must match Docker settings above)
DATABASE_URL="postgresql://glitter:<your-chosen-password>@localhost:5432/glitter-gallery-db"

# LaunchDarkly — get these from your LD project's Settings → Environments → Keys
LAUNCHDARKLY_SDK_KEY=<your-sdk-key>
NEXT_PUBLIC_LAUNCHDARKLY_CLIENT_SIDE_ID=<your-client-side-id>
```

> ⚠️ Never commit secrets. The `.env` file is already in `.gitignore`.

### 3. Install dependencies

```bash
npm install
```

### 4. Set up and seed the database

```bash
npm run prisma:generate   # Generate the Prisma client
npm run db:push           # Push the schema to your database
npm run db:seed           # Seed with sample glitter products
```

### 5. Run the app

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to see the site.

---

## 🧪 Linting & Building

```bash
npm run lint    # ESLint
npm run build   # Production build
```

---

## 🚩 Feature Flags (LaunchDarkly)

This project uses LaunchDarkly for feature flag management with two SDKs:

| SDK | Type | Key Variable | Init File |
|-----|------|-------------|-----------|
| `@launchdarkly/node-server-sdk` | Server-side | `LAUNCHDARKLY_SDK_KEY` | `src/lib/launchdarkly.ts` |
| `launchdarkly-react-client-sdk` | Client-side | `NEXT_PUBLIC_LAUNCHDARKLY_CLIENT_SIDE_ID` | `src/lib/launchdarkly-client-provider.tsx` |

**Server-side** — import `ldClient` and evaluate flags with a context:

```typescript
import { ldClient } from "@/lib/launchdarkly";

const context = { kind: "user" as const, key: "user-123", name: "Jane" };
const showFeature = await ldClient.boolVariation("my-flag-key", context, false);
```

**Client-side** — use the `useFlags()` hook (kebab-case keys are auto-camelCased):

```tsx
"use client";
import { useFlags } from "launchdarkly-react-client-sdk";

export function MyComponent() {
  const { myFlagKey } = useFlags(); // "my-flag-key" → myFlagKey
  return myFlagKey ? <NewFeature /> : <OldFeature />;
}
```

### Flag Keys

Create the following boolean flags in your LaunchDarkly project before running the app:

| Flag key | Description |
|----------|-------------|
| `dark-mode` | Enables the dark mode theme toggle |
| `search` | Enables the product search bar |

### 🤖 LaunchDarkly MCP Server

If you want to manage feature flags from your AI-powered editor or terminal,
install the [LaunchDarkly MCP server](https://mcp.launchdarkly.com/mcp/fm/install).

---

## 🧪 Running the `search` Experiment

The `search` flag is wired up as an experiment that measures whether exposing
the product search bar lifts conversion. The
[`scripts/simulate-purchases.ts`](scripts/simulate-purchases.ts) script
generates synthetic traffic so the experiment has data to evaluate without
waiting for real users.

### 1. Set up the experiment in LaunchDarkly

In your LaunchDarkly project, create a `revenue-per-user` metric and attach it
to an experiment on the `search` flag.

Next, create an experiment that uses `search` as the feature flag and the
`revenue-per-user` metric as the experiment metric. Start the experiment
iteration before running the script so events are attributed correctly.

### 2. Run the simulation

Make sure `LAUNCHDARKLY_SDK_KEY` is set in your `.env` for the experiment
environment (see the setup section above for more details), then:

```bash
# Default: 1,000 simulated users
npm run simulate:purchases

# Or override the user count
npm run simulate:purchases -- --users 5000
```

The script prints a summary of how many users were enrolled in each arm,
how `revenue-per-user` events were sent, and the total simulated revenue.

### 3. View results

Open the experiment in the LaunchDarkly UI. Results typically appear within a
few minutes after the events flush. Re-run the script (optionally with a
larger `--users` value) to accumulate more data and tighten the confidence
intervals.
