# Frontend

This is the Angular frontend for Proyecto Integrador. It renders approved-indicator display states (available, empty, incomplete, and unavailable origin), supply-recommendation states, and distribution tracking backed by approved relative API contracts. It does not calculate business metrics or generate recommendations. Docker Compose supplies both local development and the same containerized checks used by CI.

## Public navigation

The application shell provides public routes `/dashboard`, `/recommendations`, `/distribution`, and `/products`. The root path redirects to `/dashboard`. Unknown or unavailable paths show an explicit page-not-found state with a link back to the dashboard; they do not render another public view.

## Distribution API

Distribution tracking calls the same-origin relative paths under `/api/distributions`:

- `POST /api/distributions` with `{ "orderId": "<UUID>" }`;
- `GET /api/distributions`;
- `PATCH /api/distributions/:id` with `{ "status": "in_transit" | "delivered" }`.

The UI renders only the next forward state and distinguishes loading, empty results, rejected operations, missing distributions, and unavailable or malformed API responses.

## Products

The public `/products` route lists products from the approved same-origin `GET /api/products` contract and allows editing their name and category with `PATCH /api/products/:id`. The UI replaces a product only after a successful response; a rejected update leaves the displayed product unchanged and reports the rejection.

The typed boundary validates response shape, UUID identity, and required trimmed `name` (160 code points) and `category` (80 code points), while preserving HTTP rejection statuses for the UI. Before sending a PATCH, the form presents field-specific validation messages and preserves valid drafts; a rejected API response leaves both the displayed product and entered drafts unchanged. It accepts a PATCH payload with a changed name, changed category, or both. It deliberately adds no product creation, deletion, stock, SKU, pricing, authentication, or proxy behavior.

## Recommendations API

The recommendation view accepts an approved supply request from its parent workflow and sends it to the same-origin relative path `POST /api/recommendations`. It displays loading, valid `REVIEW` recommendations, an empty response, and unavailable or malformed responses. It validates the response before rendering it and never turns an invalid response into a recommendation.

A development proxy or absolute backend origin is deliberately not configured: deployment must provide same-origin routing before live browser-to-backend use.

## Quick start from a fork

You need Git, Docker Engine, and Docker Compose v2. Node, npm, and Python are not host prerequisites for normal development.

1. Fork this repository, then clone **your fork** and add the shared repository as `upstream`:

   ```bash
   git clone https://github.com/<your-account>/frontend.git
   cd frontend
   git remote add upstream https://github.com/statick88/frontend.git
   git fetch upstream
   ```

2. Create a worktree and branch, then enter it:

   ```bash
   git worktree add ../frontend-my-change -b my-change upstream/main
   cd ../frontend-my-change
   ```

3. Disable implicit `.env` loading and start development. This literal command is enough after cloning:

   ```bash
   export COMPOSE_DISABLE_ENV_FILE=1
   docker compose up -d --build
   ```

4. Confirm readiness and open http://127.0.0.1:4200/:

   ```bash
   docker compose ps frontend
   docker compose logs --no-color --tail 80 frontend
   ```

The development container runs `ng serve` with polling. Only `src/` and `public/` are read-only bind mounts, so saved source changes reload without rebuilding the image. Rebuild after changing dependencies or container/configuration files:

```bash
docker compose up -d --build
```

## Worktrees and ports

Compose uses the directory basename as its default project name, so differently named worktrees are isolated. You can also set an explicit project name with `docker compose -p frontend-my-change ...`. To run worktrees at the same time, choose a free loopback port:

```bash
FRONTEND_PORT=14200 docker compose -p frontend-my-change up -d --build
```

The container port remains `4200`; this example is available at http://127.0.0.1:14200/. Stop only the project you started:

```bash
docker compose -p frontend-my-change down --remove-orphans
```

## Products HTTP integration check

This opt-in check creates and retains a synthetic fixture in an isolated backend and PostgreSQL database. It invokes the actual `ProductsApiService.update` with an uppercase UUID, checks its returned product, and verifies persistence through public GET. Normal `*.spec.ts` discovery does not run it.

Start your own backend using its versioned Compose file (verified API baseline: backend commit `6e4e7c01060505a3d393434cc95fd79351350fe2`). Use a free loopback port; `14403` below is an example, not a shared QA endpoint. On Linux, build the existing check image and let its test process reach that loopback port:

```bash
docker build --target check --tag frontend-products-http-check .
docker run --rm --network host \
  -e PRODUCTS_API_INTEGRATION_ORIGIN=http://127.0.0.1:14403 \
  frontend-products-http-check \
  npm run test:ci -- --include=src/app/products-api.http.integration.ts
```

With the locked host dependencies installed, the equivalent command is `PRODUCTS_API_INTEGRATION_ORIGIN=http://127.0.0.1:14403 npm run test:ci -- --include=src/app/products-api.http.integration.ts`.

The test rejects unset, non-loopback, credentialed or path-qualified origins. It uses real `fetch` and Angular `HttpClient`, reports POST/PATCH/GET statuses and the retained fixture UUID, and never deletes data. Use only a synthetic, task-owned database, not a shared or production backend. This API check does not validate browser UI flows.

## Checks

Run the complete, immutable check container before opening a PR:

```bash
COMPOSE_DISABLE_ENV_FILE=1 docker compose -f compose.yaml run --build --rm --no-deps frontend-check
```

`frontend-check` runs linting, TypeScript checks, Angular unit tests, and a production build. It has no source mounts. The image uses `node:22.23.5-bookworm-slim`, npm `11.19.1`, and the committed lockfile.

## Pull requests and CI

Push your branch to your fork, open a PR against upstream `main`, and link its issue in [Proyecto Integrador project 9](https://github.com/users/statick88/projects/9). Fork contributors need permission to open PRs; private-fork access is governed by the upstream repository's settings.

The workflow is defined for pull requests, pushes to `main`, and manual dispatch. It validates Compose, runs the complete check container, boots the frontend with a bounded wait, checks the HTTP Angular app-shell marker, captures bounded logs on runtime failure, and always stops its own Compose project. CI is not active remotely until this workflow is published. Required merge checks and branch rules remain separate repository settings. As the sole maintainer, you do not need to obtain independent review to use this local workflow.

## Render CD activation

After this workflow is published and merged, a successful push to `main` in `statick88/frontend` requests the scoped Render service deploy using the exact pushed commit SHA. [Render deploy hooks](https://render.com/docs/deploy-hooks) support the `ref` query parameter only when that commit exists in the linked repository. A `404` can therefore mean an availability, key, or resource problem as well as an unavailable commit, and is not retried. A `200` means started and a `202` means queued; neither proves the deployment is live.

Main-push workflows serialize without cancelling an in-flight request. Pull-request workflows remain cancelable, and manual runs have their own concurrency group. GitHub's default pending-run coalescing means an intermediate SHA might not receive a request or become live; [workflow concurrency](https://docs.github.com/en/actions/how-tos/write-workflows/choose-what-workflows-do/control-workflow-concurrency) does not guarantee dispatch order. Immediately before the Render POST, the workflow reads the current `main` SHA through its read-only job token. If `main` advanced, it explicitly skips the request; metadata failure or malformed metadata fails safely without a Render request. This narrows, but cannot eliminate, the check-to-POST race: there is no distributed atomicity or no-stale guarantee.

Before activation, a human must copy the Render service deploy hook directly into the GitHub repository secret named `RENDER_DEPLOY_HOOK_URL`; never paste that URL to an agent. In Render, turn auto-deploy **Off** when activating this Actions-based trigger, but do not change the remote setting before the workflow is published and ready. The hook is intentionally scoped to this visual demo service, not an account-wide API key. No merge or activation occurs as part of this change. The workflow uses [GitHub Actions syntax](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax) with the repository's read-only `contents` permission.

Run the local CD contract checks without credentials or network access:

```bash
python3 tests/test_render_cd.py
bash -n scripts/deploy-render.sh
```
