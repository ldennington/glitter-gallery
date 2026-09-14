# Sparkle Ops demo scripts

## Prerequisites

```bash
cp .env.example .env
npm install
npm run prisma:generate
npm run db:push
npm run db:seed
```

Set `CURSOR_API_KEY` for agent stages. For local PR creation, run `gh auth login`
(or set `GH_TOKEN` with full repo GraphQL access). If both are configured, Sparkle
Ops prefers `gh auth login` because partial env tokens can break `gh pr create`.

## Reset between demos

```bash
npm run ops:demo:reset
```

This stops leftover `next dev` / `ops:worker` processes, starts Postgres if
it is down, drops Sparkle Ops PEAK20 fix commit(s) from the tip of `main`
(then force-pushes), deletes Prisma incidents (and demo orders), re-seeds
products, then restarts:

```bash
npm run dev
SPARKLE_OPS_RUNTIME=cloud SPARKLE_OPS_REPO_URL=… npm run ops:worker
```

The reset script injects `SPARKLE_OPS_RUNTIME=cloud` (and the GitHub repo URL)
so the worker uses cloud agents, not local ones.

Logs and pid files live in `.sparkle-ops/`. Useful flags:

```bash
npm run ops:demo:reset -- --skip-restart   # clean only
npm run ops:demo:reset -- --skip-git       # keep current branch/files
npm run ops:demo:reset -- --keep-orders    # keep checkout orders
npm run ops:demo:reset -- --skip-push      # drop locally, do not push
npm run ops:demo:reset -- --dry-run        # show commits that would drop
```

## Live demo (~20 min session)

Terminal 1:

```bash
npm run dev
```

Terminal 2:

```bash
export SPARKLE_OPS_RUNTIME=cloud
export SPARKLE_OPS_REPO_URL="https://github.com/ldennington/glitter-gallery"
npm run ops:worker
```

Browser: open [http://localhost:3000/ops](http://localhost:3000/ops) and click
**Simulate page**.

Or curl the webhook:

```bash
curl -X POST http://localhost:3000/api/ops/alerts \
  -H "Content-Type: application/json" \
  -H "X-Ops-Secret: sparkle-ops-dev-secret" \
  -d '{"alertId":"pd-peak-001","service":"checkout","severity":"critical","summary":"Checkout error rate 12%","labels":{"route":"/api/orders","promo":"PEAK20"}}'
```

Cloud PR stage uses `autoCreatePR: true` and `skipReviewerRequest: true`.
After the PR exists, Sparkle Ops enables rebase auto-merge. Policy is the
review gate; GitHub human review is not required for these PRs.

If branch protection still blocks merge, the worker retries with
`gh pr merge --admin` unless `SPARKLE_OPS_ADMIN_MERGE=false`. Disable
auto-merge entirely with `SPARKLE_OPS_AUTO_MERGE=false`.

The repo must allow auto-merge (`Settings → General → Allow auto-merge`).

## Checkout bug reproduction (manual)

1. Add items to cart
2. Go to `/checkout` (PEAK20 pre-filled)
3. Submit — expect 422 invalid order total

After the fix stage completes, checkout should succeed.
