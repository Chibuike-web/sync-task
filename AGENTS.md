# Working with the user

- Do not start work without the user's clear go-ahead. A question or a review request gets an answer and a proposal, not edits, commits or agent runs.
- Brainstorm before changing things, especially UI and product decisions. Keep the user informed about direction, tradeoffs and what has already changed.
- Use ASCII art often when discussing, planning or reviewing UI.
- If you don't understand a requirement or decision, ask a specific question before proceeding. Don't guess.

# Code

- Never define Zod schemas inline where input is validated. Define named schemas in the project's standard schema files, import them directly, and call schema.safeParse(input) for expected validation failures or schema.parse(input) when throwing is intended.
- Make code easy to scan. Use blank lines between logical steps and between functions. Keep related statements together, use descriptive names, and split dense expressions into straightforward steps.
- Run the project's installed formatter with its configuration on all code you change, including new files and tests. After the final edit, verify formatting and reread the diff for spacing and readability. Avoid unrelated formatting changes.
- In Sync Task, use Oxfmt with the root `.oxfmtrc.json`.

- Write simple, explicit code. Avoid clever shortcuts. A reader should be able to follow what happens in order.
- Always check best practices before choosing a pattern. Read the closest working example and the relevant docs for the installed version. Check official docs when the local guide leaves a question open. Follow the existing structure, naming, state flow and UI behaviour. Explain any departure from the local pattern.
- Follow one user action from the control to the saved result before editing. Keep that path easy to trace in the finished code.
- Give different operations their own named handlers. Do not merge them into a dispatcher, an options object or a helper that takes a callback just because they share a few lines.
- Name files and components for the work they own. Import directly from the implementing file. Do not add barrel files.
- Fix the cause of a bug where it starts.
- Use comments only to warn about a non-obvious risk or what would break. Make the code itself clear enough to explain what it does.

- Type page props as `Pick<PageProps<"/route">, "params" | "searchParams">` with only the props used. Type route handler contexts as `RouteContext<"/api/route">`.
- Repeat code when that makes the behaviour clearer. Avoid unnecessary abstractions. Ask before introducing a new shared abstraction.
- Every component, hook, state value and branch needs a clear purpose. No hacks or bolted-on behaviour.
- Changes should read as if they were planned from the start, and reviews should check for that too.
- Write code inline. Extract only when it is used in 4+ places or 4+ files and saves 4+ lines.
- Keep work cohesive and neat.
- Use rem or Tailwind scale values, not raw pixels, unless a spec requires exact pixels.
- Give hook results explicit, descriptive names (e.g. `isRequestingNewAccessCode`). Short names like `isPending` are fine when the component only has one such workflow. Use `prev` in state updater callbacks.
- Put `"use server"` only on action files called from client components. Modules in `src/services` use `import "server-only"` instead.
- One exported service function per file.
- Services, actions and route handlers return `{ status: "success" | "failed" }` typed as a union:
  - failures carry user-facing text in `error`;
  - successes return their data, or a `message` when there is something to tell the user;
  - access checks may add statuses like `unauthorized`, `forbidden` or `invalid`, still with `error`;
  - never send a caught exception's message to the client; log it and return a fixed message;
  - return expected user mistakes directly instead of throwing them.

# Data and mutations

- Load workspace data in a Server Component. Pass it to the smallest client component that needs to coordinate interactions. Use SWR only when there is an actual client-side read. Avoid redundant cache options.
- Put each client-called Server Action in its own file. Give it a typed payload and an explicit endpoint. Validate untrusted input with the existing schema library. Check ownership in Express using the authenticated session.
- For optimistic task changes, use `useOptimistic(initialTasks)`. In each handler, call `setOptimisticTasks((prev) => ...)` inside `startTransition`, then await that operation's Server Action. Refresh the route after a successful write. Let React roll back failed changes.
- Handle a failed result and a thrown request separately. Show the returned user-facing error for a failed result. Log unexpected errors and show a fixed message. Keep errors visible even if a dialog closes.

# Review

- Compare the whole diff with the nearest sibling feature. Remove unnecessary state, callbacks, wrappers and unrelated formatting.
- Check the data read, authorization, pending UI, failure recovery and persisted result. When asked for multiple passes, give each a distinct purpose and report what was actually verified.

# Testing

These rules apply to every test in this project: frontend, backend, API, integration, end-to-end, and future modules.

- Test the intent and the user-visible contract, not the implementation: who can act, what triggers it, what the user sees, what is returned, and what must not happen.
- Prefer black-box assertions: roles, accessible names, visible text, form values, focus, navigation, responses and saved results.
- Prove a subject exists before asserting that something about it is absent.
- Test both sides: allowed and denied, success and failure, present and missing.
- Tie each validation message to its own field through its accessible description or invalid state. Scope list assertions to the specific row.
- Mock as little as possible: only external boundaries like the database, network, clock or auth.
- Treat accessibility as behaviour: role and name queries, keyboard and focus.
- If a better test exposes a bug, fix the bug or record it. Never weaken the test.
- Use representative test data, and make sure each test would fail if the behaviour were removed.
- Do not accept a success message as proof that an operation succeeded. After registration, sign in. After a write, perform a fresh read. After an update or delete, verify the changed or removed record.
- Do not use fixed users, ports, timestamps, or the development database when tests can affect shared state. Use unique data and isolated test infrastructure.
- Pin exact text only when that text is part of the product contract; otherwise assert stable meaning or a stable message pattern.
- Clean up rendered components after each test, reset mocks before each test, and keep test data independent so tests can run in any order.
- When reviewing existing tests, classify each one as user behaviour, API contract, security boundary, persistence, or infrastructure. Record confirmed bugs separately from coverage gaps and unverified risks.

# Next.js

This Next.js version differs from older ones, so read the guide in `node_modules/next/dist/docs/` before writing code and follow deprecation notices.

## Results and verification

- Show actual results with relevant data, before and after values, or screenshots. Distinguish measured outcomes from simulations and unverified claims.
- When asked to test in Codex's in-app browser, use the bundled Browser plugin to click through the visible main app. Check for the installed browser runtime before declaring it unavailable. Do not switch browsers or substitute a separate test page.
- Prefer explicit try/catch. Declare const response inside try, handle !response.ok first, preserve user-facing API messages and leave success last. Avoid chained catches, predeclared response variables and speculative checks.
