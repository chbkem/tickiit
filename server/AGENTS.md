# server

## Overview

The Express 5 API. It owns authentication, the ticket lifecycle, comments, public form intake, and the customer ticket portal. Everything that touches PostgreSQL or Clerk happens here, inside `services/`. The client never talks to the database or to Clerk directly.

## Key files

| File | Owns |
|---|---|
| `src/index.js` | App wiring in order: helmet, CORS, `json({ limit: "16kb" })`, the global `/api` limiter, `clerkMiddleware`, request logger, routers, not found, error handler |
| `src/lib/prisma.js` | The only place a `PrismaClient` is built, via the `PrismaPg` driver adapter |
| `src/lib/clerk.js` | The `clerkClient` singleton, built from `CLERK_SECRET_KEY`. `getAuth` is imported straight from `@clerk/express`, not from here |
| `src/lib/logger.js` | Winston. Colorized text in dev, JSON to `logs/app.log` in production, with sensitive keys redacted |
| `src/middleware/validate.js` | The zod seam. Parses `{ body, query, params }` and writes the result back onto `req` |
| `src/middleware/errorHandler.js` | The single place a status code is chosen for a failure |
| `src/middleware/requireAuth.js` | Clerk auth guard for protected routes |
| `src/middleware/asyncHandler.js` | Wraps async route handlers so errors reach the error handler |
| `src/middleware/rateLimit.js` | The limiter factory used by global, write, and public submission routes |
| `src/utils/ApiError.js` | `new ApiError(statusCode, message, details)`, the only error class callers throw |
| `src/utils/sanitize.js` | `sanitizeText`, which strips every HTML tag. The gate for anything user authored |
| `src/utils/access.js` | `assertCanAccessTicket` and `assertCanRevokeCustomerLinks`, the ticket and link authorization rules |
| `src/utils/accessToken.js` | Customer link token generation, sha256 hashing, expiry checks and rate limit keys |
| `src/utils/tokenLog.js` | Redaction that keeps raw customer link tokens out of request logs |
| `src/utils/ticketNumber.js` | `#0001` style numbers, allocated under a Postgres advisory lock |
| `src/utils/formGuard.js` | Altcha challenge and solution checks for public form submissions |
| `src/config/customerPortal.js` | Builds the customer portal base URL used in emailed ticket links |
| `src/constants/organization.js` | Shared org defaults such as the fallback org name |
| `src/constants/ticket.js` | Shared ticket enums/defaults used by server code |
| `src/services/clerkService.js` | Every Clerk call and the only place role checks live (`ADMIN_ROLES = admin, org:admin`) |
| `src/services/ticketService.js` | Ticket CRUD and the transaction that assigns ticket numbers |
| `src/services/commentService.js` | Comment creation and comment reads |
| `src/services/formService.js` | Ticket form CRUD and public form lookup/submission support |
| `src/services/customerTicketService.js` | Customer token lookup, filtered ticket view, replies, link issue and revocation |
| `src/services/customerLinkMailer.js` | Link issue plus email delivery, with failures logged instead of failing the mutation |
| `src/services/emailService.js` | Nodemailer transport and email sending helpers |
| `src/services/identity.js` | Shared identity helpers for requester and org data |
| `src/controllers/*.js` | Auth checks and orchestration. `tickets.js`, `comments.js`, `forms.js`, `publicForms.js`, and `customerTickets.js` are the main entry points |
| `src/routes/*.js` | Wiring only. No logic, no `prisma`. Public form and public ticket routes carry their own limiters |
| `src/validators/*.js` | Zod schemas for tickets, comments, forms, and customer ticket flows |
| `prisma/schema.prisma` | `Ticket`, `TicketForm`, `Comment`, `TicketAccessToken` plus enums. No `url` in the datasource |
| `prisma/sql/customer-ticket-access.sql` | Hand run SQL for customer link visibility and token support |
| `.env.example` | The most accurate env reference in the repo. More current than the root README |

## Commands

```bash
npm run dev                 # node --watch src/index.js
npm start                   # node src/index.js
npm test                    # node --test "src/**/*.test.js"
node --test src/services/formService.test.js   # one file
npm run token:generate      # print a random token
npm run prisma:generate     # also runs automatically on postinstall
npm run prisma:push
npm run prisma:studio
```

Database setup:

```bash
npm run prisma:push
npx prisma db execute --file prisma/sql/customer-ticket-access.sql
```

## Conventions

- Four layers, always: `routes/` wires, `middleware/validate.js` validates, `controllers/` authorize and orchestrate, `services/` hold every Prisma and Clerk call.
- Zod schemas are shaped `{ body, query, params }` and live in `src/validators/`, one file per domain. Bodies are `.strict()`. Update schemas add a `.refine` that rejects an empty update.
- Every string that reaches the database is `sanitizeText`ed inside a `z.preprocess`. Helper functions for this are local to each schema file, not shared.
- Controllers never call `res.status()` for a failure. They throw `ApiError` and let `errorHandler` map it: `P2002` to 409, `P2025` to 404, `P2023` to 400, anything with a numeric `.status` (Clerk) to 502, everything else to 500.
- Org identity comes from the Clerk session only. `getAuth(req)` gives `userId`, `orgId`, `orgRole`. If an org is active, all org tickets are visible and admins may set requester and assignee; without an org, a ticket is visible only when the caller is requester or assignee.
- Public form submission is a separate unauthenticated flow. It is rate limited and guarded by Altcha before a ticket is created.
- The rate limiter factory in `src/middleware/rateLimit.js` is the only place limits are defined, and every caller goes through it (100 per 15 minutes global in `src/index.js`, 30 for writes, 8 for public form submits).
- Tests are `node:test` plus `node:assert/strict`, colocated as `<sibling>.test.js`, no mocking library. Dependencies are injected as optional parameters (`db`, `env`, `clerkClient`, `ticketService`, and similar) defaulting to the real module.

## Gotchas

- **Prisma 7 with a driver adapter.** `schema.prisma` has no `url`, so the CLI reads `DIRECT_URL` from `prisma7.config.ts` while the runtime client reads `DATABASE_URL`. They are different connections: the CLI wants a direct one, the runtime is happy on the pooler. Importing `PrismaClient` anywhere other than `src/lib/prisma.js`, or adding a `url` to the datasource, breaks it.
- **`postinstall` runs `prisma generate`,** so a broken schema fails `npm install` itself.
- **Rate limits live in process memory.** Each replica counts on its own, and the factory warns once in production.
- **CORS defaults to localhost only and the failure is quiet.** `configureCors()` falls back to the two localhost origins and only warns when `NODE_ENV` is exactly `production`.
- **`GET /api/tickets` returns an object grouped by priority,** not an array: `{ urgent: [...], high: [...] }`.
- **Ticket numbers are safe only inside the transaction.** `pg_advisory_xact_lock` plus a `MAX` scan must run in the same `$transaction` as the insert in `ticketService.createTicket`.
- **`sanitizeText` strips all HTML,** so authored markup is silently dropped.
- **Customer link tokens are sensitive path data.** The request logger redacts them via `tokenLog`, and the API uses `no-referrer` so tokens do not leak in a Referer header.
- **Public form submission depends on Altcha and mail config.** Form submission is guarded by `formGuard`; customer link email delivery depends on the mail settings behind `emailService` and `customerLinkMailer`.
- **Some AI related packages are still in `server/package.json`, but the AI, knowledge base, and channel code was reverted.** Do not document or assume those flows exist unless the code returns.

## Agent skills

- [prisma-upgrade-v7](.agents/skills/prisma-upgrade-v7/): `prisma/skills`, what changed in Prisma 7, including the driver adapter requirement
- [prisma-driver-adapter-implementation](.agents/skills/prisma-driver-adapter-implementation/): `prisma/skills`, transaction lifecycle and error mapping for the pg adapter
- [prisma-client-api](.agents/skills/prisma-client-api/): `prisma/skills`, query and filter syntax for every `prisma.*` call here
- [prisma-cli](.agents/skills/prisma-cli/): `prisma/skills`, the CLI behind the `prisma:*` scripts, `db execute`, and `studio`
- [prisma-database-setup](.agents/skills/prisma-database-setup/): `prisma/skills`, connecting a new PostgreSQL database
- [prisma-postgres](.agents/skills/prisma-postgres/): `prisma/skills`, provisioning and managing a managed PostgreSQL database

## Related specs

No spec or scope docs are present in the repo right now.

_Drafted by /audit from the repo, worth a quick human pass. Edit freely: once a line stops matching this draft, later runs treat it as curated and will flag rather than overwrite it._
