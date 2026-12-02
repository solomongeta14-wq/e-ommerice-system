# Multi-Vendor E-Commerce System

Production-oriented multi-vendor online marketplace built with **React**, **TypeScript**, **Tailwind CSS**, **Node.js**, **Express.js**, **MySQL 8.x**, and **Prisma ORM**.

## Repository Structure

```text
├── apps/
│   ├── api/                 # Express + TypeScript REST API (/api/v1)
│   └── web/                 # React + Vite + Tailwind CSS frontend
├── packages/
│   └── shared/              # Shared types, role metadata, error codes, Zod schemas, ETB money helpers
├── prisma/
│   ├── schema.prisma        # MySQL database schema
│   ├── migrations/          # Version-controlled Prisma SQL migrations
│   └── seed.ts              # Safe demo data seed script (no real credentials)
├── docs/                    # Blueprint deliverables: scope, sitemap, wireframes, ERD, API spec
└── .github/                 # CI pipeline, PR template, and issue templates
```

## Prerequisites

- **Node.js** `>= 20.0.0` and **npm** `>= 10.0.0`
- **MySQL 8.x** (local installation or Docker Compose)

## Local Setup

1. **Install dependencies**

```bash
npm install
```

2. **Start MySQL (optional via Docker Compose)**

```bash
docker compose up -d mysql
```

3. **Configure environment files** (never commit `.env`)

```bash
cp .env.example .env
cp apps/api/.env.example apps/api/.env
cp apps/web/.env.example apps/web/.env
```

Update `DATABASE_URL` in `.env` and `apps/api/.env` with your local MySQL credentials.

4. **Generate Prisma client, run migrations, and seed demo data**

```bash
npm run db:generate
npm run db:migrate
npm run db:seed
```

5. **Run API and Web servers**

```bash
npm run dev
```

- Web storefront: `http://localhost:5173`
- API health check: `http://localhost:4000/api/v1/health`
- Interactive OpenAPI docs: `http://localhost:4000/api/v1/docs`

## Quality & Testing Commands

```bash
npm run build       # Build shared package, API, and frontend bundle
npm run typecheck   # Strict TypeScript checking across all workspaces
npm run lint        # ESLint across API, Web, Shared, and Prisma scripts
npm run format:check
npm run test        # Vitest unit & Supertest API integration suites
```

## Documentation

- [01 - Scope & User Stories](docs/01-scope-and-user-stories.md)
- [02 - Sitemap & Navigation](docs/02-sitemap-and-navigation.md)
- [03 - Interface Wireframes](docs/03-wireframes.md)
- [04 - ERD & Data Dictionary](docs/04-erd-and-data-dictionary.md)
- [05 - State Diagrams](docs/05-state-diagrams.md)
- [06 - API Specification](docs/06-api-specification.md)
- [07 - Test Plan & Backlog](docs/07-test-plan-and-backlog.md)
- [08 - Git Workflow & Setup](docs/08-git-workflow-and-setup.md)
