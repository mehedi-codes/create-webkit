# Typescript API Kit

[![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Node.js](https://img.shields.io/badge/Node.js-20.x-3c873a?style=for-the-badge&logo=node.js&logoColor=white)](https://nodejs.org)
[![Bun](https://img.shields.io/badge/Bun-000?style=for-the-badge&logo=bun&logoColor=white)](https://bun.sh)
[![Hono](https://img.shields.io/badge/Hono-E36002?style=for-the-badge&logo=hono&logoColor=white)](https://hono.dev)
[![Drizzle ORM](https://img.shields.io/badge/Drizzle_ORM-C5F74F?style=for-the-badge&logo=drizzle&logoColor=black)](https://orm.drizzle.team)
[![Better Auth](https://img.shields.io/badge/Better_Auth-6B46C1?style=for-the-badge&logo=auth0&logoColor=white)](https://www.better-auth.com)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?style=for-the-badge&logo=postgresql&logoColor=white)](https://neon.tech)
[![Zod](https://img.shields.io/badge/Zod_4-2E4D9A?style=for-the-badge&logo=zod&logoColor=white)](https://zod.dev)
[![Biome](https://img.shields.io/badge/Biome-60A5FA?style=for-the-badge&logo=biome&logoColor=white)](https://biomejs.dev)

A production-ready Hono backend boilerplate with batteries included. Clone it to start building your next API — authentication, database, email, logging, and OpenAPI docs are all pre-wired.

## What's included

| Layer | What you get |
|-------|-------------|
| **Web framework** | Hono + `@hono/zod-openapi` — fast, typed, with auto-generated OpenAPI 3.1 specs |
| **Database** | Drizzle ORM + Neon (PostgreSQL) — type-safe queries, migrations, and a seed script |
| **Authentication** | Better Auth — session-based auth with email/password, email verification, password reset, and 2FA |
| **Email** | React Email templates + Nodemailer (Gmail SMTP) — verification, password reset, welcome, OTP emails |
| **Logging** | Pino + `hono-pino` — structured logging with pretty-print in development |
| **Validation** | Zod v4 — runtime validation shared with OpenAPI schema |
| **Linting** | Biome — configured for TypeScript strictness and consistency |
| **API docs** | Scalar UI — interactive API reference at `/api/v1/docs` |
| **Password hashing** | Argon2id — memory-hard hashing with configurable cost parameters |

## Project structure

```
src/
├── index.ts                 Entry point, server bootstrap, graceful shutdown
├── config/
│   ├── env.ts               Zod-validated environment variables
│   ├── db.ts                Drizzle + Neon client singleton
│   └── auth.ts              Better Auth configuration
├── types/
│   └── index.ts             App-wide type definitions
├── routes/
│   └── index.ts             Route registration
├── middlewares/
│   ├── pino-logger.ts       Structured request logging
│   ├── set-db.ts            Injects Drizzle client into context
│   ├── verify-auth.ts       Session check via Better Auth
│   ├── on-error.ts          Global error handler
│   ├── not-found.ts         404 JSON response
│   └── favicon.ts           Emoji-based favicon
├── modules/
│   ├── auth/                Better Auth table definitions (auto-generated)
│   └── example/             Example module — replace with your domain
├── emails/                  React Email templates
├── views/
│   └── landing-page.ts      Landing page HTML
└── utils/
    ├── app-error.ts         AppError class
    ├── response.ts          HTTP status constants + response helpers
    ├── validation.ts        Zod utilities (env validation, string-to-int)
    ├── factory.ts           Typed Hono middleware factory
    ├── create-hono.ts       Typed OpenAPIHono factory
    ├── create-app.ts        App assembly (middleware stack)
    ├── openapi-responses.ts Reusable OpenAPI response schemas
    ├── verify-request.ts    zValidator wrapper with error throwing
    ├── transporter.ts       Nodemailer SMTP transport
    ├── seed-db.ts           Database seeder
    └── better-auth/
        ├── email.ts         Email send functions
        ├── hooks.ts         Auth lifecycle hooks
        ├── password.ts      Argon2id hashing
        ├── plugins.ts       OpenAPI, HIBP, 2FA plugins
        └── sessions.ts      Session configuration
```

## Module convention

Each domain follows a consistent four-file pattern:

```
module/
├── module.schema.ts       Drizzle table definition
├── module.validator.ts    Zod schemas (insert, select, update) + types
├── module.service.ts      Business logic (scoped to userId)
└── module.api.ts          OpenAPI route definitions + handlers
```

See `src/modules/example/` for a working reference implementation.

## Quick start

### Prerequisites

- [Node.js](https://nodejs.org) 18+
- [Bun](https://bun.sh) (development toolchain)
- A [Neon](https://neon.tech) PostgreSQL database (or any PostgreSQL instance)

### Setup

```bash
# 1. Install dependencies
bun install

# 2. Configure environment
cp .env.example .env.development
# Edit .env.development with your database URL and auth secret

# 3. Push schema to database
bun run db:push

# 4. (Optional) Seed sample data — 2 users
bun run db:seed

# 5. Start development server with hot reload
bun run dev
```

## API endpoints

### Example — `GET /api/v1/example`

Requires a valid session. All operations are scoped to the authenticated user.

| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/api/v1/example` | List all posts for the authenticated user |
| `POST` | `/api/v1/example` | Create a new post |
| `PATCH` | `/api/v1/example/{id}` | Update a post |
| `DELETE` | `/api/v1/example/{id}` | Delete a post |

### Auth — `POST / GET /api/v1/auth/*`

| Endpoint | Description |
|----------|-------------|
| `POST /sign-up/email` | Register with email and password |
| `POST /sign-in/email` | Sign in with email and password |
| `POST /sign-out` | Sign out and destroy session |
| `GET /session` | Get current session info |
| `POST /email-verification/send-email` | Send verification email |
| `POST /email-verification/verify-email` | Verify email with token |
| `POST /forget-password` | Request password reset email |
| `POST /reset-password` | Reset password with token |
| `POST /two-factor/enable` | Enable TOTP 2FA |
| `POST /two-factor/disable` | Disable TOTP 2FA |
| `POST /two-factor/verify-otp` | Verify TOTP or email OTP |

### Other

| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/` | Landing page |
| `GET` | `/health` | Health check |
| `GET` | `/api/v1/openapi.json` | OpenAPI 3.1 specification |
| `GET` | `/api/v1/docs` | Interactive API reference (Scalar) |

## Environment variables

| Variable | Type | Default | Description |
|----------|------|---------|-------------|
| `DATABASE_URL` | `url` | — | PostgreSQL connection string |
| `BETTER_AUTH_SECRET` | `string` | — | Auth secret (min 32 characters) |
| `BETTER_AUTH_URL` | `string` | `http://localhost:3000` | Base URL for the auth server |
| `BETTER_AUTH_TRUSTED_ORIGINS` | `string` | `""` | Comma-separated trusted CORS origins |
| `NODE_ENV` | `enum` | `development` | `development`, `production`, or `test` |
| `PORT` | `integer` | `3000` | Server port |
| `LOG_LEVEL` | `enum` | `info` | Pino log level |
| `GOOGLE_APP_USER` | `string` | `""` | Gmail address for SMTP |
| `GOOGLE_APP_PASS` | `string` | `""` | Gmail app password |

## Scripts

| Command | Description |
|---------|-------------|
| `bun run dev` | Start development server with watch mode |
| `bun run build` | Compile TypeScript to `dist/` |
| `bun run start` | Run compiled production server |
| `bun run lint` | Lint with Biome |
| `bun run fix` | Lint and format with Biome |
| `bun run format` | Format with Biome |
| `bun run type-check` | Run TypeScript compiler check |
| `bun run db:push` | Push Drizzle schema to database |
| `bun run db:generate` | Generate Drizzle migration files |
| `bun run db:seed` | Seed database with sample data |
| `bun run db:studio` | Open Drizzle Studio UI |
| `bun run db:auth` | Generate Better Auth schema types |
| `bun run email:dev` | Preview React Email templates |
| `bun run email:build` | Build email templates |
| `bun run email:export` | Export emails to static HTML |

## License

MIT