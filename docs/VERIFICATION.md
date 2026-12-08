# Local UI verification

The primary user surface is the Next.js web app. The repository provides Playwright in `tests/e2e.spec.ts`, `tests/assistant.e2e.spec.ts`, and `tests/public-accessibility.spec.ts`; see [TESTING.md](TESTING.md) for the full unit, database and authenticated test setup. Public UI checks can run with synthetic configuration. Authentication, database writes and role journeys require disposable local Supabase and synthetic accounts.

## Public baseline

Install dependencies with `npm ci` and install the matching Chromium browser with `npx playwright install chromium` if absent. Start a task-owned server on `http://127.0.0.1:3000` using `npm run dev -- --hostname 127.0.0.1`, with the public placeholders in [.env.example](../.env.example). Use a clean child environment, explicitly blank optional service secrets, and never copy production credentials into a verification run. The local environment file may contain unrelated values; the existence of placeholders in the example does not sanitize a running process.

Before driving, require `GET /api/ready` to return HTTP 200 with `ready: true` and service `rural-healthcare-platform`, then require a rendered `/health-info` heading. The readiness version is a hardcoded service version, not a checkout revision. Record `git rev-parse HEAD` separately. `/api/health` probes external dependencies and is not needed for the static public baseline.

Use a fresh anonymous Playwright browser context; do not reuse a user's signed-in profile. Run exactly one Next server per checkout because instances share `.next`. The existing Playwright configuration uses port 3000 and reuses an existing listener outside CI, so establish ownership before running it.

```powershell
npx playwright test tests/e2e.spec.ts --project=chromium --grep 'Login fields remain editable|Public Pages Load Successfully|Security: Unauthenticated Access Prevented'
npx playwright test tests/public-accessibility.spec.ts --project=chromium
```

The initial public feature map covers health information, government schemes, emergency helplines, symptom input and authentication boundaries. The local agent skill, when generated, is `.agents/skills/verify-rural-healthcare/SKILL.md`; it and its helper/maps remain intentionally ignored local tooling. It must not be force-added to publish the app.

The accessibility file contains four focused journeys for home keyboard navigation, phone-menu state/scrolling/login, desktop language-menu state/focus, and assistant focus/Escape behavior. It uses explicit speech/voice/translation substitutes, so it does not verify real-device speech or provider access. Report executed pass/fail/skip counts from each current run; test-file inventory and dated counts in other documents are not proof of a new run.

Playwright writes runner artifacts only to `test-results/playwright/`. Skill-owned process records, logs, screenshots and traces live in the sibling `test-results/verification/` directory so a new Playwright invocation cannot clear their lifecycle/evidence files. The 8 December run used `quality-20261208` and preserved its evidence after stopping its owned server.

## Action and result evidence

For a concrete information journey, open `/health-info`, assert `Health Information Hub` and `Cuts & Wounds`, type `Burns` into the exact `Search...` placeholder, require the Burns heading and absence of Cuts & Wounds, clear search, click `Vaccination`, require the BCG table cell, then click `View Government Health Schemes` and require `/health-info/schemes` with `Government Health Schemes Directory`. Use roles, exact visible names and the real user controls; do not inject internal state or use test-only endpoints.

Save proof under ignored `test-results/verification/<run-id>/`: screenshots and ARIA snapshots before/after each action, a Playwright trace, command/exit status, revision, route/viewport/language, browser errors and network side effects. For this anonymous read-only journey, require zero mutating API requests and zero uncaught browser errors. External browser requests can be blocked and logged for isolation, but that is a verification constraint, not proof of server-wide egress isolation.

Capture explicit unmet prerequisites and skipped entry points. Direct route coverage does not prove landing cards, mobile navigation, keyboard behavior, all languages, all filter categories or every mapped feature. Dev mode disables the production service worker, so public dev-server proof does not establish installed PWA/offline caching. UI content display does not establish clinical accuracy, real-device speech, live helpline availability or external integration behavior.

## Cleanup

Close the browser context and stop only the exact server process/session started for the run. Prefer Ctrl-C on the recorded terminal session, or a recorded PID plus creation-time/executable identity before stopping that PID tree; never kill by process name. Keep logs, screenshots, snapshots, traces and results after teardown and confirm the named evidence files still exist. Do not remove evidence to produce a clean Git status.
