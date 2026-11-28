# Working with the user

- Do not start work without the user's clear go-ahead. A question or a review request gets an answer and a proposal, not edits, commits or agent runs.
- Brainstorm before changing things, especially UI and product decisions. Keep the user informed about direction, tradeoffs and what has already changed.
- Use ASCII art often when discussing, planning or reviewing UI.

# Code

- Before building, look for a similar feature already in the codebase and follow its structure, naming, state flow and UI behaviour. Diverge only for a real reason, and say so.
- Type page props as `Pick<PageProps<"/route">, "params" | "searchParams">` with only the props used. Type route handler contexts as `RouteContext<"/api/route">`.
- Prefer plain repetition over an abstraction that adds complexity. Ask before introducing a new shared abstraction.
- Keep it simple and clear, with the least code that fully does the job. Every component, hook, state value and branch needs a clear purpose. No hacks or bolted-on behaviour.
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
