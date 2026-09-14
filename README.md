# ✨ Glitter Gallery

[![CI](https://github.com/ldennington/glitter-gallery/actions/workflows/ci.yml/badge.svg)](https://github.com/ldennington/glitter-gallery/actions/workflows/ci.yml)

🔗 [**Live site**](https://glitter-gallery-h6aqh3fbcpexc8hn.centralus-01.azurewebsites.net)

An e-commerce storefront for hand-mixed, ethically sourced glitter. 🦄

Built with
[Next.js](https://nextjs.org), [Prisma](https://www.prisma.io/), and PostgreSQL.

---

## 🛠️ Local Development Setup

### Prerequisites

- [Node.js](https://nodejs.org/) (v22+)
- [Docker](https://www.docker.com/)

### 1. Clone the repo

```bash
git clone https://github.com/ldennington/glitter-gallery.git
```

### 2. Start a local PostgreSQL database

```bash
docker run --name glitter-gallery-server \
  -e POSTGRES_USER=glitter \
  -e POSTGRES_PASSWORD=<any-password-you-choose> \
  -e POSTGRES_DB=glitter-gallery-db \
  -p 5432:5432 \
  -d postgres:16
```

### 2. Configure environment variables

Create a `.env` file in the project root:

```env
# PostgreSQL (must match Docker settings above)
DATABASE_URL="postgresql://glitter:<your-chosen-password>@localhost:5432/glitter-gallery-db"
```

> ⚠️ Never commit secrets. The `.env` file is already in `.gitignore`.

### 3. Install dependencies

```bash
npm install
```

### 4. Set up and seed the database

```bash
npm run prisma:generate   # Generate the Prisma client
npm run db:push           # Push the schema to your database
npm run db:seed           # Seed with sample glitter products
```

### 5. Run the app

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to see the site.

---

## 🧪 Linting, Tests & Building

```bash
npm run lint    # ESLint
npm test        # Jest
npm run build   # Production build
```

## ✨ Sparkle Ops (incident → verified PR)

Sparkle Ops is an async incident pipeline powered by the Cursor SDK:

`alert webhook → triage → reproduce → fix → verify → policy → PR → auto-merge`

Quick start:

```bash
npm run ops:demo:reset   # clean DB/git leftovers and restart processes
# or start them yourself:
npm run dev          # Terminal 1
SPARKLE_OPS_RUNTIME=cloud npm run ops:worker   # Terminal 2 (requires CURSOR_API_KEY)
```

Open [http://localhost:3000/ops](http://localhost:3000/ops) and click
**Simulate page**.
