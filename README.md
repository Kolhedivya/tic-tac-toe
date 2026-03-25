# Tic-Tac-Toe Auth Demo

React + Vite frontend with Vercel Functions and Postgres-backed auth, profile setup, and tic-tac-toe match history.

## Deploy to Vercel

1. Push this project to GitHub.
2. Import the repo into Vercel.
3. Add environment variables in Vercel:
   - `POSTGRES_URL`
   - `JWT_SECRET`
   - `VITE_API_BASE_URL=/api`
4. Connect a Postgres provider from the Vercel Marketplace or use any Postgres database.
5. Deploy.

The frontend uses `/api`, and Vercel serves the backend from the root `api/` folder as Functions.

## Local development

Frontend:

```bash
npm run dev
```

Vercel Functions locally:

```bash
npm run dev:vercel
```

The Vite dev server proxies `/api` requests to `http://127.0.0.1:3000`, which matches `vercel dev --listen 3000`.

## Database schema

The Functions create tables automatically on first request:

- `users`
- `matches`

## Required environment variables

See [.env.example](./.env.example).
