# SyncTask test and bug audit

Updated 2026-09-23 after the frontend was reduced to the authentication screens and every remaining test was reviewed against `AGENTS.md`. Rechecked 2026-10-03 after the task list screens were added and Next.js was upgraded to 16.3.8.

## Confirmed bugs found and fixed

### Profiles showed "null null" for users without names

`GET /user` built the display name as `${firstName} ${lastName}`. A user who registered without the optional names received the name `"null null"`, which the workspace page would show as "Welcome, null null".

Fixed in `backend/src/routes/tasks/tasks.ts` by joining only the name parts that exist. Covered by "a user who skips the optional names gets a profile without placeholder text".

### Auth error banners were not accessible

The sign-in and sign-up error banner was not announced to assistive technology, and its dismiss button had no accessible name.

Fixed in both auth clients with `role="alert"` on the banner, `aria-label="Dismiss error"` on the button, and a hidden icon. The tests now find both by role and name. Removing either fix fails three tests per form.

### The urgent priority icon was exposed to assistive technology without a name

`UrgentIcon` in `frontend/tasks/task-meta.tsx` rendered an untitled SVG. The task list passes `aria-hidden`, but the icon itself did not default to it, unlike the Lucide icons beside it, so lint failed.

Fixed by making the icon `aria-hidden="true"` by default.

## Lint configuration

The `jsx-a11y/label-has-associated-control` lint rule flagged the shared `Label` primitive because its `htmlFor` and text arrive through props. Every caller passes both, so the rule is turned off for `components/ui/label.tsx` only, in the root `.oxlintrc.json`.

The Dot Matrix loader files installed from the `@dotmatrix` shadcn registry (`components/ui/dotm-*.tsx`, `lib/dotmatrix-core.tsx`, `lib/dotmatrix-hooks.ts`, `components/dotmatrix-loader.css`) are vendored, so Biome skips them.

## Test infrastructure

The loader imports its own stylesheet and reads `prefers-reduced-motion` through `window.matchMedia`. Both broke every frontend test without changing any behavior under test:

- Vite tried to load the Next.js PostCSS config for that stylesheet and failed, so no test file loaded. `vitest.config.ts` now gives Vite an empty inline PostCSS config.
- jsdom has no `matchMedia`. `__tests__/setup.ts` now provides one that reports no media matches, which is the default state of every real browser.

## Tests reworked

| Test | Kind | Was | Now proves |
| --- | --- | --- | --- |
| Sign-up rejects an existing email | Security boundary | Status 409 only | The original password still works and the attempted replacement password is rejected |
| Sign-up succeeds | Persistence | Profile id and email | Names entered at registration appear in the profile |
| Sign-in succeeds | Security boundary | Body has an `id`, some cookie was set | The session cookie is `HttpOnly` and `SameSite=Lax` and identifies the signed-in user |
| Wrong password and unknown email | Security boundary | Status only | No session cookie is issued |
| Expired session | Security boundary | Expired token rejected | The same token is accepted before expiry and rejected after, so the rejection is caused by expiry |
| Task without a start date | API contract and persistence | Status 400 only | A fresh read shows nothing was stored |
| "Does not return another user's task" | Security boundary | Assertions that also passed for an empty list | Removed; the ownership test proves each user receives exactly their own task |
| Unauthenticated writes | Security boundary | Delete rejected | Update is also rejected, and a fresh read shows the task unchanged |
| Auth form rejection and retry | User behavior | Error text disappears on retry | The error is announced as an alert, and a successful retry navigates |

## New coverage

- `POST /log-out` tells the browser to discard the session cookie.
- Auth forms explain an unreachable server, keep the user's input, and do not navigate.
- Auth errors can be dismissed without losing input.
- Sign-up sends an existing account holder to sign in after explaining why.
- Sign-up shows invalid optional names on the name field and sends nothing; valid names are included in the registration.
- The Google button requests a sign-in link once while pending, and explains failures and an unreachable server while staying usable.

## Unverified risks

- Sign-in returns 404 for an unknown email and 401 for a wrong password, which reveals whether an email is registered. The tests pin the current statuses because the frontend relies on the server's error message; changing this is a product decision.
- Sessions are stateless JWTs valid for one hour. Log-out clears the browser cookie, but a copied token keeps working until it expires. The frontend also caches `fetchUser` with `cacheLife("max")` and has no `updateTag` call on sign-out yet.
- `POST /log-out` trusts the `id` in the request body to choose which cookie to clear.

## Remaining coverage gaps

- The redirect after a successful Google sign-in assigns `window.location.href`, which jsdom cannot observe. It needs a browser-level test.
- `app/[userId]/page.tsx`, `getSession`, and `fetchUser` are server components and cache functions, so they need a browser-level test with a running backend.
- The Google OAuth callback route has no integration test.
- The task screens (`tasks/overview.tsx`, `tasks/task-list.tsx`, `tasks/create-task-dialog.tsx`, `tasks/option-picker.tsx`) and the account menu (`components/account-menu.tsx`) have no tests. They are UI only for now: the list renders `sampleTasks`, and Create task and Sign out are not connected to the backend. Tests are deferred until they are.

## Current verification

Run 2026-10-03 on Next.js 16.3.8.

- Backend: 25 tests passed, 127 assertions.
- Frontend: 18 tests passed across 2 files.
- Frontend typecheck, lint, and production build passed.
