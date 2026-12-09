# Frontend issue 13 tracker baseline verification

- UTC completed: `2026-12-09T10:00:54Z`
- Tracker head: `e79de94d94ad185777870746efbc939557711479` (`feat/issue-13-products-chain`)
- Scope: metadata-only tracker baseline. This is evidence for the per-candidate gate, not a product API/UI implementation or a claim that issue 13 AC is complete.

## Identity and source integrity

Before and after verification, the runtime source was the published tracker base: Git tree `e79de94d94ad185777870746efbc939557711479^{tree}` with no diff in `src`, `public`, or build/config inputs. The final working tree contained only the parent-owned untracked `odd/tasks/frontend-issue-13-products.md` plus this evidence artifact.

- Source-manifest SHA-256: `be81aa68cf96279a2cf3d99ba8b584979889ed731d84652388f83fb064bc25c1`
- Check image: `frontend-dev-onboarding-frontend-check` / `sha256:7c84a061210f546bb9dd045585ed0efa4458727b6822bb4d46f17413f17d0b37`
- Built manifest: `dist/browser/index.html`, `main-H2KM4RME.js`, and `styles-ULATLTRL.css`; the actual build output was `/app/dist/frontend/browser`, not an assumed root.
- Bundle SHA-256: `main-H2KM4RME.js` `4e20a6ba20edcd4a4f6c00002460a9dbb2c410bf17eb4c1bc339ce7bd267bbfa`; `styles-ULATLTRL.css` `4f3a68ea3597c95e965affc5a13be99bd1a539a8ad4101e0bff6f0097ad78721`; `index.html` `c8cf90a2eecde7d25c4370c09447795ad1025cfb7ea9b5a0c3a503cc7556e067`.
- Harness config SHA-256: `85dcbe39dd3e4409b02340d5e08264eb12bb3f1eba4951a8c9de594d677df6ae`; full-check log SHA-256: `460e252608506e94a84c1cf3713dd8e64c7d99662e1e402d1a68455ecd15b2a3`.

## Unit and build gate

An isolated labeled container copied the exact current `package*.json`, Angular/TypeScript/ESLint config, `src`, and `public` inputs before running:

```sh
npm ci && npm run lint && npm run typecheck && npm run test:ci && npm run build
```

Result: exit `0`. Lint and both typechecks passed; Vitest reported `7` files and `31` tests passed; `ng build` passed. `npm ci` installed 577 locked packages and reported the pre-existing audit count (21 vulnerabilities); no lockfile or dependency change was made.

The retained check container is `fe13-01a259bc-tracker-check-fe13-tracker-baseline.satxoi` (`ebf78158f5d2…`), labels `owner=frontend-issue-13`, `project=fe13-01a259bc`, `purpose=tracker-baseline-check`, exit `0`.

## Browser functional baseline

A system Chromium 158 CDP session loaded the newly built bundle through the task-only same-origin proxy on `127.0.0.1:14397`.

- `GET /`, `GET /main-H2KM4RME.js`, and SPA fallback `GET /not-a-route`: HTTP `200`; fetched main bundle hash equaled the built bundle hash.
- Root redirected to `/dashboard` and marked `Dashboard` active.
- Public navigation clicked to `/recommendations`, marked `Recommendations` active, and rendered `Supply recommendations`.
- Fallback rendered heading `Page not found` and link `/dashboard`.
- At 320px, `scrollWidth=320`; Tab focused `Dashboard`; computed focus outline width was `2px`; all three public navigation links were present.

## Real frontend → backend 6e4 → owned PostgreSQL proof

Before infrastructure use, network ID `7ecf989da41af6ebb6cd55414608b6b6e86aaab9f9c473423f0f97621a16811b` was revalidated with labels `owner=frontend-issue-13`, `project=fe13-01a259bc`. Backend container `9a90b4a2029a…` was confirmed as `fe13-01a259bc-backend:6e4e7c0`; PostgreSQL `76de35dff4d5…` was confirmed on that exact network. Central-QA resources and ports were not touched.

The new retained proxy is `fe13-01a259bc-tracker-baseline-satxoi` (`e32ef5ae797c…`), labels `owner=frontend-issue-13`, `project=fe13-01a259bc`, `purpose=tracker-baseline`, own network, host port `14397`. It served only the fresh baseline bundle and forwarded `/api/` to `backend:3000`.

1. Existing public backend POSTs seeded one minimal product and its order: both returned `201` through the same-origin proxy.
2. The actual browser baseline loaded `/distribution`; its initial public distribution GET was `200` with an empty list. Before creating any distribution, a public list check recorded count `0`.
3. A genuine browser POST for absent order `00000000-0000-4000-8000-000000000013` was then forwarded and returned `404`. The page showed `The requested distribution was not found.`, rendered zero items, and showed no success text. The immediately following public list GET was `200` with count `0`; the `0`→`0` assertion belongs to this pre-create rejection only.
4. The browser then created one distribution using the seeded real order; the proxy recorded `201` and the page rendered one `pending` item.
5. The browser clicked `Move to in transit`; proxied backend PATCH returned `200`. Public `GET /api/distributions/:id` returned `200` with `status=in_transit`; browser reload again rendered one `in_transit` item. The reload's public list GET was `200` and contained the persisted record.

Proxy access logs retain browser-originated `POST /api/distributions` `404`, real `POST` `201`, `PATCH` `200`, reload `GET` `200`, and public persistence `GET` `200`. This is a real baseline distribution flow only; it does not substitute a mocked fulfillment.

## Harness notes and retained artifacts

Task scratch is `/tmp/fe13-tracker-baseline.SATXoI`; it contains command logs, HTTP headers/bodies, source and bundle manifests, proxy access logs, and Playwright snapshots. It also retains transparent setup failures: unavailable bundled Chrome, initial proxy readiness connection reset, an invalid UI ref before action, and an accidentally quoted diagnostic GET that received backend `400`. The successful browser actions and successful public persistence check were not replayed after those harness-only corrections.

No production configuration, CORS/auth settings, source, tests, README, product service, product route, or product screen was changed. No frontend product GET exists on this e79 baseline, so no product-screen AC is claimed. Metrics, recommendations, AI, and inference are out of scope.

## Key Learnings

1. Angular 21 writes this baseline build under `/app/dist/frontend/browser`, so serving the parent output directory would not serve the application entrypoint.
2. The e79 tracker baseline has 31 passing existing unit tests across seven test files in the pinned check image.
3. The existing distribution UI can prove a real browser-to-backend-to-owned-PostgreSQL baseline flow without implying any product-screen behavior.
4. The owned fixture network must be identified by exact Docker ID and owner/project labels, not by its `10.254.194.0/28` subnet.
5. A Chromium process exit or successful load alone is insufficient; route, focus, HTTP status, rejection, and persistence assertions were required here.
