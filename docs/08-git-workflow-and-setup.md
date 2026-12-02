# Git Workflow, Branch Protection & Developer Setup

## 1. Branching Strategy

- `main`: Protected integration branch; always buildable, lint-clean, and test-passing.
- `feat/module-XX-<name>`: Feature branches created from `main` for each module or issue.
- All changes merge into `main` via reviewed Pull Requests with passing CI checks.

## 2. Recommended GitHub Branch Protection Rules (`main`)

1. Require a pull request before merging (minimum 1 approval when working in a team).
2. Require status checks to pass before merging (`CI / Lint, Typecheck, Test & Build`).
3. Require conversation resolution before merging.
4. Restrict force pushes and branch deletion on `main`.

## 3. Local Setup Quickstart

```bash
# 1. Install dependencies across workspaces
npm install

# 2. Configure environment files (never commit .env)
cp .env.example .env
cp apps/api/.env.example apps/api/.env
cp apps/web/.env.example apps/web/.env

# 3. Generate Prisma client, apply migrations, and seed demo data
npm run db:generate
npm run db:migrate
npm run db:seed

# 4. Run API and Web in development mode
npm run dev
```

## 4. Environment Separation

- `.env.example` / `apps/*/.env.example`: Placeholders only.
- `NODE_ENV=development | test | production` controls CORS origins, logging verbosity, and error stack suppression.
