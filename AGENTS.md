# Development Rules

## Scope and workflow

- Work from a clean branch based on `origin/main`; preserve unrelated local changes.
- Follow the tracked ODD task document before changing behavior. Keep implementation, tests, and documentation in the same reviewable slice.
- Use test-first development for behavior changes: observe a failing test, implement the smallest change, then run focused and full checks.
- Do not invent business metrics, formulas, source data, API responses, or success claims. Model unavailable and incomplete data explicitly.

## Frontend boundaries

- Keep Angular components standalone, typed, and accessible. Preserve visible keyboard focus and semantic HTML.
- The dashboard renders backend-provided approved indicators; it must not calculate or replace analytical metrics.
- Treat API contracts as untrusted at the boundary and keep error, empty, and incomplete states distinct.

## Verification

Run before requesting review:

```sh
npm run lint
npm run typecheck
npm run test:ci
npm run build
```

Use `npm run ci` for the complete local gate. Do not disable checks or loosen assertions to obtain a pass.

## Git and delivery

- Use Conventional Commit messages for reviewable work units.
- Never force-push, reset, clean, publish, deploy, change repository visibility, or alter branch protection without explicit authorization.
- Pushes and pull requests remain a human decision. Record verified work and remaining blockers in the relevant GitHub Project item.
