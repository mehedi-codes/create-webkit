# Deploy

## Render (free tier)

[Render](https://render.com) free web services sleep after 15 min of inactivity.

### Setup

1. Push your repo to GitHub
2. Go to [Render Dashboard](https://dashboard.render.com) → **New +** → **Web Service**
3. Connect your GitHub repo
4. Fill in:

| Field | Value |
|-------|-------|
| **Runtime** | Node |
| **Build Command** | `npm install && npm run build` |
| **Start Command** | `npm start` |
| **Plan** | Free |

5. Add environment variables (copy from `.env.example`):

| Key | Value |
|-----|-------|
| `NODE_ENV` | `production` |
| `DATABASE_URL` | your Neon PostgreSQL URL |
| `BETTER_AUTH_SECRET` | random 32+ char string |
| `BETTER_AUTH_URL` | `https://your-app.onrender.com` |
| `BETTER_AUTH_TRUSTED_ORIGINS` | `https://your-app.onrender.com` |
| `LOG_LEVEL` | `info` |

6. Click **Deploy Web Service**

### Auto-deploy

Render auto-deploys on every push to the default branch.

### Health check

The app serves `/health` — Render uses this to monitor uptime.

### Database migrations

Run after first deploy:

```bash
DATABASE_URL="your-prod-url" bun run db:push
```