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

3. Disable implicit `.env` loading and start development. Wait for the frontend service before treating it as ready:

   ```bash
   export COMPOSE_DISABLE_ENV_FILE=1
   docker compose up -d --build --wait --wait-timeout 180 frontend
   ```

4. Confirm the ready service and open http://127.0.0.1:4200/:

   ```bash
   docker compose ps frontend
   docker compose logs --no-color --tail 80 frontend
   ```

The health check only proves that Angular serves its app shell. This repository has no development proxy or configured backend origin, so it does not prove a browser-to-backend request or a frontend-to-AI flow.

The development container runs `ng serve` with polling. Only `src/` and `public/` are read-only bind mounts, so saved source changes reload without rebuilding the image. Rebuild after changing dependencies or container/configuration files:

```bash
docker compose up -d --build
```

## Worktrees and ports

Compose uses the directory basename as its default project name, so differently named worktrees are isolated. You can also set an explicit project name with `docker compose -p frontend-my-change ...`. To run worktrees at the same time, choose a free loopback port:

```bash
COMPOSE_DISABLE_ENV_FILE=1 FRONTEND_PORT=14200 docker compose -p frontend-my-change up -d --build --wait --wait-timeout 180 frontend
```

The container port remains `4200`; this example is available at http://127.0.0.1:14200/. Stop only the project you started:

```bash
COMPOSE_DISABLE_ENV_FILE=1 docker compose -p frontend-my-change down --remove-orphans
```

Do not add `-v` or run Docker-wide prune commands. A project name and loopback port must be unique among concurrent worktrees.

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

## Distribution HTTP integration check

This opt-in check is also outside default `*.spec.ts` discovery. It needs a separately owned backend and PostgreSQL environment that exposes the documented distribution, order, and product endpoints on a free loopback port. With that environment running, use the existing check image:

```bash
docker build --target check --tag frontend-distribution-http-check .
docker run --rm --network host \
  -e DISTRIBUTION_INTEGRATION_ORIGIN=http://127.0.0.1:14413 \
  frontend-distribution-http-check \
  npm run test:ci -- --include=src/app/distribution-api.http.integration.ts
```

With locked host dependencies, the equivalent command is `DISTRIBUTION_INTEGRATION_ORIGIN=http://127.0.0.1:14413 npm run test:ci -- --include=src/app/distribution-api.http.integration.ts`. The origin must be an explicit loopback HTTP origin without credentials, path, query, or fragment.

The runner uses Angular's real `HttpClient` fetch transport and public HTTP endpoints. It creates retained synthetic product, order, and distribution fixtures; verifies create, the `pending` to `in_transit` transition, persisted GET, public collection snapshots, and absent-ID GET/PATCH `404` rejection without a success emission or collection change. It prints fixture IDs, response statuses, snapshots, counts, and UTC. It neither starts nor stops Docker resources and never deletes data. Use only a synthetic, task-owned backend database, not a shared or production environment.

This check does not prove browser or UI routing, proxy behavior, frontend-to-AI flow, inventory movement, indicators, or business acceptance.

## Checks

Run the complete, immutable check container before opening a PR:

```bash
COMPOSE_DISABLE_ENV_FILE=1 docker compose -f compose.yaml run --build --rm --no-deps frontend-check
```

`frontend-check` runs linting, TypeScript checks, Angular unit tests, and a production build. It has no source mounts. The image uses `node:22.23.5-bookworm-slim`, npm `11.19.1`, and the committed lockfile. These unit/build checks, the standalone app-shell health check, and each opt-in real HTTP check are distinct evidence; none supplies missing browser or full three-service integration coverage.

## Optional multi-repository local QA

For an optional three-repository stack, use the backend-owned canonical guide at <https://github.com/statick88/backend/blob/dev/docs/local-qa.md>. It requires that the documented `dev` branch and guide have been published; until then, use this README's standalone workflow and do not replace it with an unrelated feature branch. The backend owner owns PostgreSQL and backend integration setup; this frontend README intentionally adds no command that starts that environment.

## Pull requests and CI

Push your branch to your fork, open a PR against upstream `main`, and link its issue in [Proyecto Integrador project 9](https://github.com/users/statick88/projects/9). Fork contributors need permission to open PRs; private-fork access is governed by the upstream repository's settings.

The workflow is defined for pull requests, pushes to `main`, and manual dispatch. It validates Compose, runs the complete check container, boots the frontend with a bounded wait, checks the HTTP Angular app-shell marker, captures bounded logs on runtime failure, and always stops its own Compose project. CI is not active remotely until this workflow is published. Required merge checks and branch rules remain separate repository settings. As the sole maintainer, you do not need to obtain independent review to use this local workflow.
