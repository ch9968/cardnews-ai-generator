# Testing

## Strategy

Pragmatic approach — test critical business logic, not every UI detail.

| What | Tool | When |
|------|------|------|
| Server Actions & business logic | Vitest | Features that handle money, auth, or data integrity |
| Full user flows (login → action → result) | Playwright | Before major releases or when auth flow changes |
| DB queries & RLS policies | SQL in Supabase MCP | After every migration |

## Setup (add when first test is needed)

```bash
cd web && npm install -D vitest @testing-library/react
```

## Rules

- **Do not write tests preemptively.** Write tests when:
  - A bug is found (write a test that reproduces it, then fix).
  - A feature handles critical data (payments, auth, user data deletion).
  - A Server Action has complex validation logic.
- Test files: `lib/actions/__tests__/[name].test.ts`
- Do not test shadcn/ui components or simple UI rendering.

## Commands

```bash
cd web && npx vitest run           # Run all tests
cd web && npx vitest run [file]    # Run specific test
```
