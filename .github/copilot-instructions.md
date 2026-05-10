## General
- Cut lines at 80 characters.
- Prevent leading and trailing whitespace.
- Add a newline at the end of files when saving (if it is missing).

## LaunchDarkly Feature Flags

This project uses LaunchDarkly (Node.js Server SDK + React Web SDK) for feature
flag management.

**Server-side initialization:** `src/lib/launchdarkly.ts`. SDK key: environment
variable `LAUNCHDARKLY_SDK_KEY` only—never commit secrets.

**Client-side initialization:** `src/lib/launchdarkly-client-provider.tsx`.
Client-side ID: environment variable `NEXT_PUBLIC_LAUNCHDARKLY_CLIENT_SIDE_ID`.
